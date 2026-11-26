/* Talkの女神 AI（サーバー側）
 * - AIの鍵（ANTHROPIC_API_KEY）は Google Cloud の Secret Manager にだけ置く。ブラウザやGitHubには置かない。
 * - 使えるのは、キタエルでトレーナー登録された人だけ（roles/{uid}.role === "trainer"）。
 * - 1人1日の回数に上限。ボタンを押したときだけ呼ばれる。
 */
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { setGlobalOptions } = require("firebase-functions/v2");
const admin = require("firebase-admin");
const Anthropic = require("@anthropic-ai/sdk");

admin.initializeApp();
setGlobalOptions({ region: "asia-northeast1", maxInstances: 3 });
const KEY = defineSecret("ANTHROPIC_API_KEY");

/* AIの種類。MITSUさんが「⚙️ AIの設定」で、機能ごとに選ぶ（off = 使わない） */
const MODELS = { smart: "claude-opus-5-5", mid: "claude-sonnet-5-5", cheap: "claude-haiku-5-5" };
/* はじめの設定（MITSUさんが画面で変えると、そちらが優先） */
const DEFAULTS = {
  bunseki: { m: "smart", d: 3 },  // 本番トークの赤ペン分析
  rp:      { m: "mid",   d: 40 }, // ロープレ（1往復で1回）
  prep:    { m: "mid",   d: 5 },  // 準備プラン
  report:  { m: "mid",   d: 3 },  // 練習レポート
  kyougou: { m: "mid",   d: 2 },  // 競合分析
  coach:   { m: "cheap", d: 20 }, // コーチに相談
  drill:   { m: "cheap", d: 20 }, // 1分トレーニング
  jibun:   { m: "smart", d: 10 }, // 自分の強み100問（代表者の指定でかしこいAI）
  flyer:   { m: "cheap", d: 20 }, // チラシ配り練習
  team:    { m: "cheap", d: 5 },  // 上司の声かけ
  staff:   { m: "cheap", d: 5 },  // 社員紹介
  quest:   { m: "cheap", d: 5 },  // ゴールクエスト
  yell:    { m: "cheap", d: 10 }, // エール
};
/* 1回の入力の上限（文字数）：長すぎる貼り付けで料金がふくらまないように */
const MAX_INPUT_CHARS = 60000;
let setCache = { at: 0, v: null };
async function settings(db) {
  if (Date.now() - setCache.at < 60e3 && setCache.v) return setCache.v;
  let v = {};
  try { const d = await db.doc("tk/root/aiset/main").get(); if (d.exists) v = d.data().f || {}; } catch {}
  setCache = { at: Date.now(), v };
  return v;
}

const EFFORT = { quick: "low", default: "medium", complex: "high" };
const MAXTOK = { quick: 4000, default: 16000, complex: 24000 };

function jstDay() {
  const d = new Date(Date.now() + 9 * 3600e3);
  return d.toISOString().slice(0, 10);
}

function toMessages(input) {
  if (typeof input === "string") return [{ role: "user", content: input }];
  if (!Array.isArray(input) || !input.length) throw new HttpsError("invalid-argument", "入力が空です");
  const msgs = input.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content ?? "") }));
  if (msgs[msgs.length - 1].role !== "user") throw new HttpsError("invalid-argument", "最後はユーザーの発言にしてください");
  return msgs;
}

exports.talkAI = onCall({ secrets: [KEY], timeoutSeconds: 300, memory: "256MiB", enforceAppCheck: false }, async req => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "ログインしてください");
  const db = admin.firestore();
  const role = await db.doc("roles/" + uid).get();
  if (!role.exists || role.data().role !== "trainer") throw new HttpsError("permission-denied", "トレーナーとして承認された人だけが使えます");

  const { input, tier: t0, json, feature: f0 } = req.data || {};
  const tier = EFFORT[t0] ? t0 : "default";
  const feature = DEFAULTS[f0] ? f0 : "coach";
  const conf = { ...DEFAULTS[feature], ...((await settings(db))[feature] || {}) };
  if (conf.m === "off" || !MODELS[conf.m]) throw new HttpsError("failed-precondition", "この機能のAIは、いまお休み中です（代表者の設定）");
  const MODEL = MODELS[conf.m];
  const limit = Math.max(0, Math.min(200, Number(conf.d) || 0));
  const messages = toMessages(input);
  const chars = messages.reduce((n, m) => n + m.content.length, 0);
  if (chars > MAX_INPUT_CHARS) throw new HttpsError("invalid-argument", "文章が長すぎます。短くしてもう一度ためしてください");

  /* 1日の回数を数える（数えるのはサーバーだけ。ブラウザからは書けない） */
  const kind = "f_" + feature;
  const ref = db.doc(`talkUsage/${uid}_${jstDay()}`);
  await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    const n = (s.exists && s.data()[kind]) || 0;
    if (n >= limit) throw new HttpsError("resource-exhausted", `この機能の今日のAIの回数（${limit}回）を使い切りました。また明日どうぞ`);
    tx.set(ref, { [kind]: n + 1, uid, day: jstDay(), at: Date.now() }, { merge: true });
  });

  const client = new Anthropic({ apiKey: KEY.value() });
  const params = {
    model: MODEL,
    max_tokens: MAXTOK[tier],
    output_config: { effort: EFFORT[tier] },
    system: json
      ? "Reply with a single JSON value only. No code fences, no text before or after it."
      : undefined,
    messages,
  };
  if (MODEL !== MODELS.cheap) {
    params.betas = ["server-side-fallback-2026-07-01"];
    params.fallbacks = "default";
  }
  let msg;
  try {
    msg = await client.beta.messages.stream(params).finalMessage();
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new HttpsError("resource-exhausted", "AIが混み合っています。少し待ってからもう一度押してください");
    if (e instanceof Anthropic.AuthenticationError) throw new HttpsError("failed-precondition", "AIの鍵の設定を確認してください（管理者向け）");
    if (e instanceof Anthropic.BadRequestError) throw new HttpsError("invalid-argument", "AIに送れない内容でした");
    if (e instanceof Anthropic.APIError) throw new HttpsError("unavailable", "AIにつながりませんでした。もう一度押してください");
    throw new HttpsError("internal", "うまくいきませんでした");
  }
  if (msg.stop_reason === "refusal") throw new HttpsError("failed-precondition", "この内容はAIが答えられませんでした。言い方を変えてください");
  const text = msg.content.filter(b => b.type === "text").map(b => b.text).join("");
  await ref.set({ ["m_" + conf.m]: admin.firestore.FieldValue.increment(1), inTok: admin.firestore.FieldValue.increment(msg.usage?.input_tokens || 0), outTok: admin.firestore.FieldValue.increment(msg.usage?.output_tokens || 0) }, { merge: true });
  return { text, truncated: msg.stop_reason === "max_tokens" };
});

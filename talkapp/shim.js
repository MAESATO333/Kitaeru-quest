/* Talkの女神（独立版）：claude.ai の機能を、キタエル・クエストの Firebase で置きかえる小さな橋。
 * - ログインはキタエルと共通（同じドメインなので、キタエルでログインしていればそのまま入れる）
 * - 入れるのは、MITSUさんがトレーナー登録した人だけ（roles/{uid}.role === "trainer"）
 * - AIはサーバー（Cloud Functions の talkAI）だけが呼ぶ。AIの鍵はブラウザに来ない
 */
(() => {
  "use strict";
  window.TALK_SA = true;
  const V = "10.12.2";
  const OWNER_HASH = "74933ede2c82fa570047fbcc8a1dd24b985c979d4b98455984ae35a15bf16936";
  const ROOT = "tk/root/";
  const load = src => new Promise((ok, ng) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ng(new Error("load " + src)); document.head.appendChild(s); });

  /* ---------- ログイン画面（明るい色・トレーナー専用） ---------- */
  function lock(msg, showLogin) {
    let el = document.getElementById("tsaLock");
    if (!el) {
      el = document.createElement("div"); el.id = "tsaLock";
      el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
      el.style.cssText = "position:fixed;inset:0;z-index:100;background:#f0f8e1;display:grid;place-items:center;padding:16px;font-family:system-ui,sans-serif;color:#33501a";
      (document.body || document.documentElement).appendChild(el);
    }
    el.innerHTML = `<div style="background:#fff;border:3px solid #4f7d2a;border-radius:22px;box-shadow:0 5px 0 #b9d66b;padding:22px 18px;max-width:420px;width:100%;text-align:center">
      <div style="font-size:40px" aria-hidden="true">🗽🔒</div><h2 style="margin:6px 0;font-size:20px">Talkの女神（トレーナー専用）</h2>
      <p style="margin:8px 0;line-height:1.7"></p>
      ${showLogin ? `<a href="/admin" style="display:inline-block;margin-top:8px;background:#4f7d2a;color:#fff;text-decoration:none;font-weight:800;border-radius:999px;padding:10px 18px">🏰 キタエル・クエストでログイン</a><p style="font-size:13px;margin:10px 0 0">ログインしたら、管理ページの「Talkの女神」ボタンからもどってきてください。</p>` : ""}
    </div>`;
    el.querySelector("p").textContent = msg;
  }
  function unlock() { document.getElementById("tsaLock")?.remove(); }

  /* ---------- Firebase の起動とログイン確認 ---------- */
  const boot = load(`/__/firebase/${V}/firebase-app-compat.js`)
    .then(() => Promise.all(["auth", "firestore", "functions"].map(m => load(`/__/firebase/${V}/firebase-${m}-compat.js`))))
    .then(() => fetch("/__/firebase/init.json")).then(r => r.json())
    .then(c => { c.authDomain = location.hostname; firebase.initializeApp(c); });

  const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");

  const who = boot.then(() => new Promise(res => {
    const un = firebase.auth().onAuthStateChanged(async u => {
      un();
      if (!u) { lock("キタエル・クエストでログインしている人だけが使えます。", true); return res(null); }
      try {
        const r = await firebase.firestore().doc("roles/" + u.uid).get();
        const x = r.exists ? r.data() : {};
        if (x.role !== "trainer") { lock("MITSUさん（代表者）がトレーナーとして承認した人だけが使えます。キタエルの管理ページで承認をお願いしてください。", false); return res(null); }
        const em = (u.email || "").toLowerCase();
        const gl = (u.providerData || []).some(p => p && p.providerId === "google.com");
        const owner = !!em && (u.emailVerified || gl) && (await sha(em)) === OWNER_HASH;
        const name = owner ? "前里光秀" : String(x.name || "");
        try { await firebase.firestore().doc(ROOT + "names/" + u.uid).set({ name, at: Date.now() }, { merge: true }); } catch {}
        unlock(); res({ uid: u.uid, name, owner });
      } catch (e) { console.warn(e); lock("ログインを確認できませんでした。時間をおいて開き直してください。", true); res(null); }
    });
  }));
  window.TALK_WHO = who;

  /* ---------- db：claude.ai の db と同じ形で、Firestore（tk/root/…）を使う ---------- */
  function mkDb() {
    const fs = firebase.firestore();
    const p = s => ROOT + String(s).replace(/^\/+/, "");
    const wrapQ = q => ({
      where: (...a) => wrapQ(q.where(...a)),
      orderBy: (...a) => wrapQ(q.orderBy(...a)),
      limit: n => wrapQ(q.limit(n)),
      get: () => q.get(),
      onSnapshot: (f, e) => q.onSnapshot(f, e),
    });
    return Object.freeze({
      doc: s => fs.doc(p(s)),
      collection: s => Object.assign(wrapQ(fs.collection(p(s))), { doc: id => fs.collection(p(s)).doc(id) }),
    });
  }

  /* ---------- user ---------- */
  function mkUser(w) {
    return Object.freeze({
      id: async () => w.uid,
      me: async () => ({ id: w.uid, name: w.name }),
      isOwner: async () => w.owner,
      canEdit: async () => w.owner,
      can: async () => true,
      profiles: async ids => {
        const out = {}, fs = firebase.firestore();
        await Promise.all((ids || []).slice(0, 50).map(async id => { try { const d = await fs.doc(ROOT + "names/" + id).get(); out[id] = { id, name: d.exists ? d.data().name || "" : "" }; } catch { out[id] = { id, name: "" }; } }));
        return out;
      },
      search: async () => [],
    });
  }

  /* ---------- sample：AI はサーバーの talkAI だけが呼ぶ ---------- */
  function mkSample() {
    const call = firebase.app().functions("asia-northeast1").httpsCallable("talkAI", { timeout: 300000 });
    const run = async (input, opts = {}, json) => {
      if (opts.signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
      try {
        const r = await call({ input, tier: opts.modelTier || "default", json: !!json, feature: opts.feature || "" });
        if (opts.signal?.aborted) throw Object.assign(new Error("aborted"), { code: "aborted" });
        return r.data;
      } catch (e) {
        const m = e?.message || "AIにつながりませんでした";
        throw Object.assign(new Error(m), { code: e?.code === "functions/resource-exhausted" ? "rate_limited" : (e?.code || "error"), message: m });
      }
    };
    const sample = async (input, opts = {}) => {
      const d = await run(input, opts, false);
      try { opts.onText?.({ text: d.text, delta: d.text }); } catch {}
      return { text: d.text, truncated: !!d.truncated };
    };
    sample.json = async (input, opts = {}) => {
      const d = await run(input, opts, true);
      const t = String(d.text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
      try { return JSON.parse(t); } catch {}
      const a = t.indexOf("{"), b = t.lastIndexOf("}"), c = t.indexOf("["), e = t.lastIndexOf("]");
      const s = c >= 0 && (a < 0 || c < a) ? t.slice(c, e + 1) : t.slice(a, b + 1);
      return JSON.parse(s);
    };
    sample.limits = async () => ({ images: false });
    return sample;
  }

  /* ---------- tts：端末の読み上げ ---------- */
  function mkTts() {
    if (!("speechSynthesis" in window)) return null;
    let cb = () => {};
    const st = (state, reason) => { try { cb({ state, reason }); } catch {} };
    const pick = () => speechSynthesis.getVoices().find(v => /^ja/i.test(v.lang)) || null;
    const say = (text, o = {}) => new Promise((ok, ng) => {
      const u = new SpeechSynthesisUtterance(String(text).slice(0, 2000));
      u.lang = "ja-JP"; u.rate = Math.min(1.5, Math.max(0.7, o.rate || 1)); const v = pick(); if (v) u.voice = v;
      u.onend = () => { st("idle", "completed"); ok(); }; u.onerror = () => { st("idle", "viewer_stopped"); ng({ code: "viewer_stopped" }); };
      st("speaking"); speechSynthesis.speak(u);
    });
    return Object.freeze({
      speak: (t, o) => { speechSynthesis.cancel(); return Array.isArray(t) ? t.reduce((p, l) => p.then(() => say(l.text, { ...o, ...l })), Promise.resolve()) : say(t, o); },
      add: t => (Array.isArray(t) ? t : [t]).reduce((p, l) => p.then(() => say(l.text ?? l, l)), Promise.resolve()),
      stop: () => { speechSynthesis.cancel(); st("idle", "viewer_stopped"); },
      pause: () => speechSynthesis.pause(), resume: () => speechSynthesis.resume(),
      setRate: () => {}, onState: f => { cb = f || (() => {}); }, onLine: () => {}, onPosition: () => {},
    });
  }

  /* ---------- dictation：端末の音声入力（Chrome・Safari） ---------- */
  function mkDictation() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return null;
    let rec = null, onP = () => {}, onF = () => {}, onS = () => {}, done = null;
    return Object.freeze({
      start: () => new Promise((ok, ng) => {
        rec = new R(); rec.lang = "ja-JP"; rec.interimResults = true; rec.continuous = true;
        rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; (e.results[i].isFinal ? onF : onP)({ text: t }); } };
        rec.onerror = e => { onS({ state: "idle", reason: e.error === "not-allowed" ? "not_granted" : "error" }); if (e.error === "not-allowed") ng({ code: "not_granted" }); };
        rec.onend = () => { onS({ state: "idle", reason: "stopped" }); done?.(); done = null; };
        rec.onstart = () => { onS({ state: "listening" }); ok(); };
        try { rec.start(); } catch (e) { ng({ code: "error" }); }
      }),
      stop: () => new Promise(ok => { if (!rec) return ok(); done = ok; try { rec.stop(); } catch { ok(); } }),
      onPartial: f => { onP = f || (() => {}); }, onFinal: f => { onF = f || (() => {}); }, onState: f => { onS = f || (() => {}); },
    });
  }

  /* ---------- downloads ---------- */
  const downloads = Object.freeze({
    save: async ({ filename, data }) => {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename || "download";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
  });


  /* ---------- ⚙️ AIの設定（代表者だけ）：機能ごとに AIの種類と1人1日の回数 ---------- */
  const FEAT = [
    ["bunseki", "📝 本番トークの赤ペン分析", "smart", 3], ["rp", "🎭 ロープレ（1往復で1回）", "mid", 40], ["prep", "📋 準備プラン", "mid", 5],
    ["report", "📈 練習レポート", "mid", 3], ["kyougou", "🏙️ 競合分析", "smart", 2], ["coach", "💬 コーチに相談", "cheap", 20],
    ["drill", "⏱️ 1分トレーニング", "cheap", 20], ["jibun", "💪 自分の強み100問", "cheap", 30], ["flyer", "📄 チラシ配り練習", "cheap", 20],
    ["team", "🤝 上司の声かけ", "cheap", 5], ["staff", "👤 社員紹介", "cheap", 5], ["quest", "🎯 ゴールクエスト", "cheap", 5], ["yell", "📣 エール", "cheap", 10],
  ];
  const MLAB = { smart: "かしこいAI（1回 約10〜30円）", mid: "中くらい（1回 約2〜15円）", cheap: "安いAI（1回 約1円以下）", off: "使わない" };
  const YEN = { smart: 25, mid: 6, cheap: 0.5 };
  const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.talkAiSettings = async box => {
    const w = await who; if (!w || !w.owner || !box) return;
    const fs = firebase.firestore();
    let cur = {}; try { const d = await fs.doc(ROOT + "aiset/main").get(); if (d.exists) cur = d.data().f || {}; } catch {}
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const used = {}, yen = { v: 0 }; let names = {};
    try {
      const q = await fs.collection("talkUsage").where("day", "==", day).get();
      q.forEach(d => { const x = d.data(); for (const [k, v] of Object.entries(x)) { if (k.startsWith("f_")) used[k.slice(2)] = (used[k.slice(2)] || 0) + v; if (k.startsWith("m_")) yen.v += (YEN[k.slice(2)] || 0) * v; } });
    } catch {}
    box.hidden = false;
    box.innerHTML = `<h3>⚙️ AIの設定（代表者だけが変えられます）</h3>
      <p class="small">機能ごとに、使うAIと「1人1日の回数」を決められます。「使わない」にすると、その機能のAIは止まります。</p>
      <p class="small"><b>今日のAI：</b>みんなで約${Math.round(yen.v)}円（目安）</p>
      <ul>${FEAT.map(([k, lab, m0, d0]) => { const c = { m: m0, d: d0, ...(cur[k] || {}) }; return `<li><b>${esc(lab)}</b>
        <select data-aim="${k}" aria-label="${esc(lab)}のAI">${Object.entries(MLAB).map(([v, l]) => `<option value="${v}"${v === c.m ? " selected" : ""}>${l}</option>`).join("")}</select>
        <label class="small">1日 <input data-aid="${k}" type="number" min="0" max="200" value="${Number(c.d) || 0}" style="width:4.2em;font-size:15px"> 回</label>
        <span class="small">今日 ${used[k] || 0}回</span></li>`; }).join("")}</ul>
      <button class="mini ok" id="aiSetSave" type="button">保存する</button> <span class="small" id="aiSetSt"></span>`;
    box.querySelector("#aiSetSave").onclick = async () => {
      const f = {};
      FEAT.forEach(([k]) => { const m = box.querySelector(`[data-aim="${k}"]`).value; const d = Math.max(0, Math.min(200, parseInt(box.querySelector(`[data-aid="${k}"]`).value, 10) || 0)); if (MLAB[m]) f[k] = { m, d }; });
      try { await fs.doc(ROOT + "aiset/main").set({ f, at: Date.now() }); box.querySelector("#aiSetSt").textContent = "保存しました（1分ほどで反映）"; }
      catch { box.querySelector("#aiSetSt").textContent = "保存できませんでした"; }
    };
  };


  /* ---------- 📥 claude.ai版からのデータ引っ越し（代表者だけ・1回だけ） ---------- */
  const MIG_OK = /^(netaBank|staff|config|competitors|library|meetings|practice|cheers|preport|netaUser)\/[A-Za-z0-9_\-.~:@+]{1,200}$/;
  window.talkMigrate = async box => {
    const w = await who; if (!w || !w.owner || !box) return;
    box.hidden = false;
    box.innerHTML = `<h3>📥 claude.ai版のデータを引っ越す</h3><p class="small">お送りした「talk-hikkoshi.json」を選ぶと、ネタ帳・スタッフ・競合分析をこちらに移します。何回やっても同じ内容で上書きされるだけです。</p>
      <input type="file" id="migFile" accept="application/json,.json"> <span class="small" id="migSt"></span>`;
    box.querySelector("#migFile").onchange = async e => {
      const st = box.querySelector("#migSt"), f = e.target.files[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text()); const ent = Object.entries(j.docs || {}).filter(([k, v]) => MIG_OK.test(k) && v && typeof v === "object");
        const fs = firebase.firestore(); let n = 0;
        for (let i = 0; i < ent.length; i += 20) { const b = fs.batch(); ent.slice(i, i + 20).forEach(([k, v]) => b.set(fs.doc(ROOT + k), v)); await b.commit(); n += Math.min(20, ent.length - i); st.textContent = `${n}/${ent.length} 件…`; }
        st.textContent = `✅ ${n}件を引っ越しました。ページを開き直してください。`;
      } catch (err) { console.warn(err); st.textContent = "引っ越しできませんでした。ファイルを確かめてください。"; }
    };
  };

  const cache = {};
  const make = async name => {
    const w = await who; if (!w) return null;
    if (name === "db") return mkDb();
    if (name === "user") return mkUser(w);
    if (name === "sample") return mkSample();
    if (name === "tts") return mkTts();
    if (name === "dictation") return mkDictation();
    if (name === "downloads") return downloads;
    return null;
  };
  window.claude = Object.freeze({ use: name => (cache[name] ||= make(name).catch(e => { console.warn(e); return null; })) });
})();

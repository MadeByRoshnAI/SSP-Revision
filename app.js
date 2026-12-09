{
  const root = document.documentElement;
  const DATA = window.SSP_DATA || { exams: [] };
  // Chapter titles, page numbers and summaries come from content/<book>.js (written from the textbooks).
  Object.entries(window.SSP_CONTENT || {}).forEach(([id, c]) => DATA.exams.forEach((e) => (e.books || []).forEach((b) => {
    if (b.id !== id) return;
    if (Array.isArray(c.chapters) && c.chapters.length) b.chapters = c.chapters;
    if (c.onlineUrl) b.onlineUrl = c.onlineUrl;
  })));
  const $ = (id) => document.getElementById(id);
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; } })();
  const GOAL_MIN = 1, GOAL_MAX = 20;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clampGoal = (n) => Math.min(GOAL_MAX, Math.max(GOAL_MIN, Math.round(Number(n) || 1)));

  /* ---------- State ---------- */
  const DEFAULT = {
    name: "", examId: null, started: null,
    finishedBookIds: [], readingBookIds: [],
    currentBookId: null,
    dailyGoal: 1,
    chapterProgress: {},          // { bookId: { chapterId: "YYYY-MM-DD" date it was marked read } }
    reminder: { enabled: false, time: "19:00", timeZone: tz, answered: false },
    setupComplete: false
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function loadState() {
    try {
      const s = JSON.parse(store.get("ssp.plan") || "null");
      if (s) {
        const st = { ...clone(DEFAULT), ...s, reminder: { ...DEFAULT.reminder, ...(s.reminder || {}) } };
        delete st.betweenBooks; delete st.finishedAnswered;
        const ex = DATA.exams.find((e) => e.id === st.examId);
        if (!ex || ex.comingSoon) { st.examId = null; st.finishedBookIds = []; st.readingBookIds = []; st.currentBookId = null; st.setupComplete = false; }
        return st;
      }
    } catch (e) {}
    return clone(DEFAULT);
  }
  let state = loadState();
  let step = Number(store.get("ssp.setupStep")) || 0;
  let view = "setup";

  let deviceId = store.get("ssp.deviceId");
  if (!deviceId) {
    deviceId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
    store.set("ssp.deviceId", deviceId);
  }
  const devicePush = () => store.get("ssp.devicePush") === "on";

  const exam = () => DATA.exams.find((e) => e.id === state.examId) || null;
  const books = () => (exam() ? exam().books : []);
  const book = (id) => books().find((b) => b.id === id) || null;
  const firstBook = () => books()[0] || null;
  const activeBook = () => book(state.currentBookId);
  /* Chapter summary. Books whose chapters hold several prasangs (e.g. Sahajanand Charitra) give
     c.sections = [{ t: prasang title, from: first point index }]; the points stay one flat list,
     so marking and games are unchanged, and each prasang gets a small heading. */
  function sumHtml(c) {
    const pts = c.summary || [], secs = (c.sections || []).filter((x) => x.from < pts.length);
    if (!secs.length) return `<ol class="sum" id="sumList">${pts.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`;
    return `<div id="sumList" class="sumsecs">${secs.map((x, i) => {
      const end = i + 1 < secs.length ? secs[i + 1].from : pts.length;
      return `<h3 class="sumh">${esc(x.t)}</h3><ol class="sum" start="${x.from + 1}">${pts.slice(x.from, end).map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`;
    }).join("")}</div>`;
  }
  /* Book statuses are kept for every exam, so switching exams and back keeps them.
     otherIds = ids from other exams' books; inExam = only this exam's ids. */
  const otherIds = (list) => list.filter((id) => !book(id));
  const inExam = (list) => list.filter((id) => !!book(id));

  /* ---------- Chapters and reading progress ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const placeholderChapters = (DATA.placeholderChapterCount || 10);
  function chaptersOf(b) {
    if (!b) return [];
    if (Array.isArray(b.chapters) && b.chapters.length) return b.chapters;
    return Array.from({ length: placeholderChapters }, (_, i) => ({ id: "c" + (i + 1), title: "Chapter " + (i + 1), placeholder: true }));
  }
  const hasRealChapters = (b) => !!(b && Array.isArray(b.chapters) && b.chapters.length);
  const readMap = (b) => (b && state.chapterProgress[b.id]) || {};
  const readCount = (b) => chaptersOf(b).filter((c) => readMap(b)[c.id]).length;
  const nextChapter = (b) => chaptersOf(b).find((c) => !readMap(b)[c.id]) || null;
  function todayCount() {
    const t = today();
    let n = 0;
    Object.values(state.chapterProgress || {}).forEach((m) => Object.values(m || {}).forEach((d) => { if (d === t) n++; }));
    return n;
  }
  const statusOf = (b) => state.finishedBookIds.includes(b.id) ? "finished" : state.readingBookIds.includes(b.id) ? "reading" : "not";
  const STATUS_TEXT = { finished: "Finished", reading: "Still reading", not: "Not started" };
  /* The book to continue: their focus book, otherwise the first unfinished book in reading order. */
  const continueBook = () => activeBook() || books().find((b) => !state.finishedBookIds.includes(b.id)) || null;

  function toggleChapter(bookId, chapterId) {
    const b = book(bookId);
    if (!b) return;
    const m = { ...(state.chapterProgress[bookId] || {}) };
    if (m[chapterId]) delete m[chapterId]; else m[chapterId] = today();
    state.chapterProgress = { ...state.chapterProgress, [bookId]: m };
    const done = readCount(b), total = chaptersOf(b).length;
    if (done > 0) state.started = true;
    if (done === total && total > 0 && statusOf(b) !== "finished") {
      // Whole book read: mark it Finished and move on to the next book in the reading order.
      state.readingBookIds = state.readingBookIds.filter((x) => x !== b.id);
      state.finishedBookIds = otherIds(state.finishedBookIds).concat(books().map((x) => x.id).filter((id) => id === b.id || state.finishedBookIds.includes(id)));
      if (state.currentBookId === b.id || !state.currentBookId) {
        const nextBook = books().find((x) => !state.finishedBookIds.includes(x.id));
        state.currentBookId = nextBook ? nextBook.id : null;
        toast("You finished " + b.title + "!" + (nextBook ? " Next up: " + nextBook.title + "." : ""));
      } else toast("You finished " + b.title + "!");
    } else if (done > 0 && statusOf(b) === "not") {
      state.readingBookIds = otherIds(state.readingBookIds).concat(books().map((x) => x.id).filter((id) => id === b.id || state.readingBookIds.includes(id)));
      if (!state.currentBookId) state.currentBookId = b.id;
    } else if (done < total && statusOf(b) === "finished") {
      state.finishedBookIds = state.finishedBookIds.filter((x) => x !== b.id);
      state.readingBookIds = otherIds(state.readingBookIds).concat(books().map((x) => x.id).filter((id) => id === b.id || state.readingBookIds.includes(id)));
    }
    save();
    applyBook();
  }

  /* ---------- Cloud (Firebase), only when configured ---------- */
  const cfg = self.SSP_FIREBASE_CONFIG || {};
  const cloudConfigured = !!cfg.apiKey && !/^PASTE/.test(cfg.apiKey);
  let cloud = null;
  let account = null;

  function profileForCloud() {
    const b = activeBook();
    return {
      name: state.name.trim(),
      examId: state.examId,
      examName: exam() ? exam().name : null,
      started: state.started,
      finishedBookIds: state.finishedBookIds,
      readingBookIds: state.readingBookIds,
      currentBookId: state.currentBookId,
      currentBookTitle: b ? b.title : null,
      dailyGoal: state.dailyGoal,
      chapterProgress: state.chapterProgress,
      reminder: { enabled: !!state.reminder.enabled, time: state.reminder.time, timeZone: tz },
      setupComplete: state.setupComplete
    };
  }
  let saveTimer = null;
  function save() {
    state.reminder.timeZone = tz;
    store.set("ssp.plan", JSON.stringify(state));
    store.set("ssp.setupStep", String(step));
    if (cloud && account) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => cloud.saveProfile(profileForCloud()).catch((e) => console.warn("Save failed", e)), 500);
    }
  }
  function adoptRemote(p) {
    if (!p) return;
    state = {
      ...state,
      name: p.name || state.name,
      examId: p.examId || null,
      started: p.started == null ? null : !!p.started,
      finishedBookIds: Array.isArray(p.finishedBookIds) ? p.finishedBookIds : [],
      readingBookIds: Array.isArray(p.readingBookIds) ? p.readingBookIds : [],
      currentBookId: p.currentBookId || null,
      dailyGoal: clampGoal(p.dailyGoal),
      chapterProgress: p.chapterProgress && typeof p.chapterProgress === "object" ? p.chapterProgress : {},
      reminder: { ...state.reminder, ...(p.reminder || {}), answered: true },
      setupComplete: !!p.setupComplete
    };
    store.set("ssp.plan", JSON.stringify(state));
  }

  const syncs = {};
  const syncFor = (uid) => (syncs[uid] = syncs[uid] || syncAfterSignIn());

  if (cloudConfigured) {
    window.addEventListener("ssp-cloud-ready", () => attachCloud(window.SSPCloud), { once: true });
    window.addEventListener("ssp-cloud-failed", () => {
      // Review previews can't reach Firebase: use a stand-in so the sign-in screens can still be tried.
      if (!/github\.io$/.test(location.hostname)) { previewMode = true; attachCloud(previewCloud()); return; }
      $("previewNote").hidden = false; if (view === "setup" && opened) renderStep();
    }, { once: true });
    const s = document.createElement("script");
    s.type = "module"; s.src = "cloud.js";
    s.onerror = () => window.dispatchEvent(new Event("ssp-cloud-failed"));
    document.head.appendChild(s);
  } else {
    $("previewNote").hidden = false;
  }

  function attachCloud(c) {
      cloud = c;
      cloud.on("auth", async (u) => {
        account = u;
        if (u) await syncFor(u.uid);
        renderChrome();
        if (view === "settings") renderSettings();
        if (view === "home") renderHome();
        if (view === "chapter") showLatest();
        if (view === "setup" && opened) renderStep();
      });
      cloud.on("profile", (p) => {
        if (!p || !p.setupComplete) return;
        const typing = document.activeElement && document.activeElement.matches("input");
        if (typing) return;
        adoptRemote(p);
        if (view === "home") renderHome();
        if (view === "book") renderBook();
        if (view === "settings") renderSettings();
        if (view === "games") refreshGameSetup();
        applyBook();
      });
      if (view === "setup" && opened) renderStep();
      if (view === "home") renderHome();
  }

  /* Preview stand-in for Firebase: behaves like sign-in but stores nothing online. */
  let previewMode = false;
  function previewCloud() {
    const L = { auth: [], profile: [] };
    let u = null, plan = null;
    const emit = (t, v) => L[t].forEach((f) => f(v));
    const signIn = async (email, name) => {
      u = { uid: "preview", name: name || "", email: email || "preview@example.com", verified: true };
      setTimeout(() => toast("Preview only: no real account was created."), 1200);
      emit("auth", u);
    };
    setTimeout(() => emit("auth", null), 0);
    return {
      on: (t, f) => L[t].push(f), get user() { return u; },
      signInGoogle: () => signIn("", ""),
      signUpEmail: async (e, p, n) => { if (!/.+@.+\..+/.test(e)) throw { code: "auth/invalid-email" }; if (p.length < 6) throw { code: "auth/weak-password" }; return signIn(e, n); },
      signInEmail: async (e, p) => { if (!/.+@.+\..+/.test(e)) throw { code: "auth/invalid-email" }; if (!p) throw { code: "auth/missing-password" }; return signIn(e, ""); },
      resetPassword: async () => {}, signOut: async () => { u = null; emit("auth", null); },
      loadProfile: async () => plan, saveProfile: async (p) => { plan = p; },
      getDevice: async () => null, enablePush: async () => ({ ok: false, reason: "unsupported" }), disablePush: async () => ({ ok: true })
    };
  }

  /* After any sign-in: use the account's saved plan if it has one, otherwise upload this device's. */
  async function syncAfterSignIn() {
    try {
      const remote = await cloud.loadProfile();
      if (remote && remote.setupComplete) {
        adoptRemote(remote);
      } else {
        await cloud.saveProfile(profileForCloud());
      }
      await uploadLocalAttempts().catch((e) => console.warn("Attempts upload", e));
      await uploadLocalMocks().catch((e) => console.warn("Mocks upload", e));
      await fmSync().catch((e) => console.warn("Mistakes sync", e));
      if (false && devicePush() && state.reminder.enabled && "Notification" in window && Notification.permission === "granted") {   // reminders are off (free plan)
        await cloud.enablePush(deviceId).catch(() => {});
      }
    } catch (e) { console.warn("Sync failed", e); }
  }

  /* ---------- Sign in / create account ---------- */
  let authMode = "signup";
  let authReturn = "setup";
  const AUTH_ERRORS = {
    "auth/email-already-in-use": "There\u2019s already an account with this email. Tap Sign in instead.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/missing-email": "Please enter your email address.",
    "auth/weak-password": "Please use a password with at least 6 characters.",
    "auth/missing-password": "Please enter your password.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/user-not-found": "The email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
    "auth/network-request-failed": "You seem to be offline. Please check your connection.",
    "auth/unauthorized-domain": "This web address isn\u2019t allowed to sign in yet. Add it under Authentication, Settings, Authorized domains.",
    "auth/popup-blocked": "The Google window was blocked. Please allow pop-ups and try again.",
    "auth/operation-not-allowed": "This sign-in method isn\u2019t switched on yet in Firebase."
  };
  function authFormHTML() {
    const up = authMode === "signup";
    return `<div class="authbox">
      <div class="seg tabs" role="group" aria-label="Choose">
        <button type="button" data-auth-mode="signup" aria-pressed="${up}">Create account</button>
        <button type="button" data-auth-mode="signin" aria-pressed="${!up}">Sign in</button>
      </div>
      <label class="lbl" for="aEmail">Email</label>
      <input id="aEmail" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="you@example.com">
      <label class="lbl" for="aPass">Password</label>
      <input id="aPass" type="password" autocomplete="${up ? "new-password" : "current-password"}" placeholder="${up ? "At least 6 characters" : "Your password"}">
      <p class="aerr" role="alert" id="aErr"></p>
      <button type="button" class="go" data-auth="email">${up ? "Create account" : "Sign in"}</button>
      ${up ? "" : `<button type="button" class="link center-block" data-auth="reset">Forgot password?</button>`}
      <div class="or"><i></i><span>or</span><i></i></div>
      <button type="button" class="ghost google" data-auth="google">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14Z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1Z"/></svg>
        Continue with Google</button>
    </div>`;
  }
  function openAuth(mode, from) {
    authMode = mode; authReturn = from;
    show("auth");
  }
  function renderAuth() {
    $("authTitle").textContent = authMode === "signup" ? "Create your account" : "Sign in";
    $("authBody").innerHTML = authFormHTML();
  }
  async function afterAuth(context) {
    if (!cloud.user) return;
    account = cloud.user;
    await syncFor(account.uid);
    if (!state.name && account.name) { state.name = account.name.split(" ")[0]; save(); }
    if (context === "setup-end") return finish();
    if (context === "settings") { toast("Signed in. Your plan now syncs across your devices."); return show("settings"); }
    if (context === "home") { toast("Signed in. Your progress is now saved to your account."); return show("home"); }
    // From the start of setup: someone who already has a plan goes straight in.
    if (state.setupComplete) { toast("Welcome back, " + (state.name || "") + "."); return show("home"); }
    toast("Signed in. Let\u2019s finish setting up your plan.");
    step = Math.min(step + 1, 1); save();
    show("setup");
  }
  async function handleAuthClick(btn, context) {
    const box = btn.closest(".authbox");
    const err = box.querySelector(".aerr");
    const email = (box.querySelector("#aEmail").value || "").trim();
    const pass = box.querySelector("#aPass").value || "";
    if (btn.dataset.authMode) {
      authMode = btn.dataset.authMode;
      const wrap = box.parentElement;
      wrap.innerHTML = authFormHTML();
      wrap.querySelector("#aEmail").value = email;
      if (view === "auth") $("authTitle").textContent = authMode === "signup" ? "Create your account" : "Sign in";
      return;
    }
    if (!cloud) { err.textContent = "Sign-in isn\u2019t available right now. Please check your connection."; return; }
    err.textContent = "";
    btn.disabled = true;
    try {
      if (btn.dataset.auth === "reset") {
        if (!email) { err.textContent = "Enter your email above, then tap Forgot password again."; return; }
        await cloud.resetPassword(email);
        err.textContent = "";
        toast("If there\u2019s an account for " + email + ", a password reset link is on its way.");
        return;
      }
      if (btn.dataset.auth === "google") await cloud.signInGoogle();
      else if (authMode === "signup") {
        await cloud.signUpEmail(email, pass, state.name.trim());
        toast("Account created. We\u2019ve sent you an email to verify your address.");
      } else await cloud.signInEmail(email, pass);
      await afterAuth(context);
    } catch (e) {
      const code = e && e.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
      err.textContent = AUTH_ERRORS[code] || "Something went wrong. Please try again.";
    } finally {
      btn.disabled = false;
    }
  }

  /* ---------- Reminders on this device ---------- */
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;

  async function turnOnDevicePush() {
    if (isIOS && !standalone) {
      toast("On iPhone and iPad, add SSP Revision to your Home Screen first, then turn on reminders from there.");
      return false;
    }
    if (!cloud) {
      store.set("ssp.devicePush", "on");
      toast("Reminder saved. Notifications start once the app is connected to Firebase.");
      return true;
    }
    try {
      const r = await cloud.enablePush(deviceId);
      if (r.ok) { store.set("ssp.devicePush", "on"); toast("Reminders are on for this device."); return true; }
      toast(r.reason === "denied"
        ? "Notifications are blocked. You can allow them in your browser or phone settings."
        : "This browser can't receive reminders.");
    } catch (e) { toast("Couldn't turn on notifications. Please try again."); }
    return false;
  }
  async function turnOffDevicePush() {
    store.set("ssp.devicePush", "off");
    if (cloud) await cloud.disablePush(deviceId).catch(() => {});
  }

  /* ---------- Theme ---------- */
  const theme = () => (root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  function setTheme(t, keep) {
    root.setAttribute("data-theme", t);
    if (keep) store.set("ssp.theme", t);
    const next = t === "dark" ? "light" : "dark";
    $("themeToggle").setAttribute("aria-label", "Switch to " + next + " mode");
    $("themeToggle").querySelector(".theme-label").textContent = next === "dark" ? "Dark" : "Light";
    applyBook();
  }
  $("themeToggle").addEventListener("click", () => setTheme(theme() === "dark" ? "light" : "dark", true));
  if (window.matchMedia) {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => { if (!store.get("ssp.theme")) setTheme(e.matches ? "dark" : "light", false); };
    mq.addEventListener ? mq.addEventListener("change", onChange) : mq.addListener && mq.addListener(onChange);
  }

  /* Neutral Stone + orange until a book is chosen, then that book's colours. */
  function applyBook() {
    const b = activeBook(), ex = exam();
    const set = (b && b.colours) || (ex && ex.colours);   // the book's own colours, else its exam's
    const c = set && set[theme()];
    ["primary", "on-primary", "tint", "mark", "mark-ink", "focus", "pat-c", "accent", "accent-ink", "on-accent"].forEach((k) => root.style.removeProperty("--" + k));
    if (c) {
      root.style.setProperty("--primary", c.primary);
      root.style.setProperty("--on-primary", c.onPrimary);
      if (c.tint) root.style.setProperty("--tint", c.tint);
      if (c.accent) root.style.setProperty("--accent", c.accent);
      if (c.accentInk) root.style.setProperty("--accent-ink", c.accentInk);
      if (c.onAccent) root.style.setProperty("--on-accent", c.onAccent);
      root.style.setProperty("--mark", c.primary);
      root.style.setProperty("--mark-ink", c.onPrimary);
      root.style.setProperty("--focus", c.primary);
      root.style.setProperty("--pat-c", c.primary);
    }
    if (themeMeta) themeMeta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || "#ffffff");
  }

  /* ---------- Small UI helpers ---------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 4200);
  }
  /* Motion: skipped entirely when the device asks for reduced motion. */
  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Replay a view's fade when its content changes without switching views (e.g. next chapter).
  function replayView(el) { if (!el || reduceMotion()) return; el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; }
  /* After an answer is checked: a short ring pulse on what was right (green) and what needs another look (amber).
     Uses the Web Animations API, so it never blocks taps or typing and doesn't replace the elements' own animations.
     The written feedback and colours stay on screen; only the pulse is skipped with Reduce Motion. */
  const FB_GOOD = ".ws-fb.ok, .qr-verdict.ok, .od-correct li.ok, .od-card.ok, .mk-fbi.ok, .res.correct li, .mp-ok, .mp-fix, .sf-w.is-fixed, .mp-stat.good, .fm-impnote";
  const FB_LOOK = ".ws-fb.no, .qr-verdict.no, .qr-verdict.part, .qr-verdict.skip, .od-correct li.no, .od-card.no, .mk-fbi.part, .mk-fbi.no, .res.partly li, .res.missed li, .mp-wrong, .mp-clue, .sf-w.is-wrong, .sf-extra, .mp-stat.bad, .mp-stat.warn";
  function flashFeedback(root) {
    if (!root || reduceMotion() || !root.animate) return;
    const els = [...root.querySelectorAll(FB_GOOD + "," + FB_LOOK)].slice(0, 24);
    els.forEach((el, k) => {
      const good = el.matches(FB_GOOD), c = good ? "22,163,74" : "217,119,6";
      el.animate([
        { boxShadow: `0 0 0 0 rgba(${c},.55)` },
        { boxShadow: `0 0 0 5px rgba(${c},.28)`, offset: .35 },
        { boxShadow: `0 0 0 9px rgba(${c},0)` }
      ], { duration: 750, delay: 120 + Math.min(k, 10) * 45, easing: "ease-out" });
    });
  }
  const tag = (o) => (o && o.placeholder ? '<span class="tag">Placeholder</span>' : "");
  const option = (type, name, value, checked, title, sub) =>
    `<label class="opt"><input type="${type}" name="${name}" value="${esc(value)}"${checked ? " checked" : ""}>` +
    `<span class="${type === "checkbox" ? "box" : "dot"}" aria-hidden="true"></span>` +
    `<span class="opt-text"><span class="title">${esc(title)}</span>${sub || ""}</span></label>`;
  const goalText = () => `<b>${state.dailyGoal}</b><span>${state.dailyGoal === 1 ? "chapter" : "chapters"} a day</span>`;
  const stepper = (id) =>
    `<div class="stepper" role="group" aria-label="Chapters per day">
      <button type="button" class="stepbtn" data-goal="-1" aria-label="Fewer chapters">&minus;</button>
      <output id="${id}" aria-live="polite">${goalText()}</output>
      <button type="button" class="stepbtn" data-goal="1" aria-label="More chapters">+</button>
    </div>`;
  const sw = (id, on, label, sub) =>
    `<div class="row"><span><span class="row-title">${esc(label)}</span>${sub ? `<span class="row-sub">${sub}</span>` : ""}</span>
     <button type="button" id="${id}" class="switch" role="switch" aria-checked="${on ? "true" : "false"}" aria-label="${esc(label)}"><span></span></button></div>`;
  const chapters = (n) => n + (n === 1 ? " chapter" : " chapters");
  const fmtTime = (t) => {
    const [h, m] = String(t || "19:00").split(":").map(Number);
    try { return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } catch (e) { return t; }
  };

  /* ---------- Views ---------- */
  function show(v) {
    view = v;
    ["setup", "home", "settings", "auth", "book", "chapter", "games", "focus"].forEach((id) => { $(id).hidden = id !== v; });
    if (v === "book") renderBook();
    if (v === "chapter") renderChapter();
    if (v !== "setup") $("stepBody").innerHTML = "";    // avoid duplicate form fields across views
    if (v !== "auth") $("authBody").innerHTML = "";
    if (v === "auth") renderAuth();
    if (v === "setup") renderStep();
    if (v === "home") renderHome();
    if (v === "settings") renderSettings();
    if (v === "focus") renderFocus();
    renderChrome();
    window.scrollTo(0, 0);
  }
  /* Main sections: Dashboard (with books and chapters), Games and Settings, reached from the navigation bar. */
  const TAB_OF = { home: "home", book: "home", chapter: "home", games: "games", focus: "focus", settings: "settings" };
  function renderChrome() {
    const fromChapter = view === "games" && (mp.from === "chapter" || mp.screen !== "hub");
    $("backBtn").hidden = !((view === "setup" && step > 0) || view === "auth" || view === "book" || view === "chapter" || fromChapter);
    $("settingsBtn").hidden = true;   // Settings is in the navigation bar
    $("mark").hidden = !$("backBtn").hidden;
    const tab = state.setupComplete ? TAB_OF[view] : null;
    $("tabbar").hidden = !tab;
    document.body.classList.toggle("has-tabbar", !!tab);
    document.querySelectorAll("#tabbar .tab").forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
  }
  $("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b) return;
    if (b.dataset.tab === "games") return openGames();
    if (b.dataset.tab === "focus") return openFocus();
    show(b.dataset.tab);
  });
  $("backBtn").addEventListener("click", () => {
    if (view === "chapter") return show("book");
    if (view === "games") {
      if (mp.from === "chapter") { reopenBd = !!latest; return show("chapter"); }
      if (mp.from === "focus") return show("focus");
      return openGames();
    }
    if (view === "book") return show("home");
    if (view === "auth") return show(authReturn);
    if (step > 0) { step--; save(); renderStep(); renderChrome(); }
  });
  $("settingsBtn").addEventListener("click", () => show("settings"));
  $("nudgeBtn").addEventListener("click", () => openAuth("signup", "home"));

  /* ---------- Setup steps ---------- */
  function sequence() {
    const s = ["name", "exam", "started"];
    if (state.started === true) {
      s.push("progress");
      if (inExam(state.readingBookIds).length > 1) s.push("focus");
    }
    if (state.started === false) s.push("start");
    s.push("goal");   // no reminder step: the free Firebase plan can't send notifications
    if (cloud && !account) s.push("account");
    return s;
  }
  const NUMBERED = { name: 1, exam: 2, started: 3, progress: 3, focus: 3, start: 3, goal: 4, account: 5 };

  /* One book with Finished / Still reading toggles (tap again to unmark). */
  const statusRow = (b, compact) => {
    const st = state.finishedBookIds.includes(b.id) ? "finished" : state.readingBookIds.includes(b.id) ? "reading" : "";
    return `<div class="bk${compact ? " compact" : ""}${st ? " on" : ""}"><span class="title">${esc(b.title)}</span>
      <div class="seg" role="group" aria-label="${esc(b.title)}">
        <button type="button" data-book="${esc(b.id)}" data-st="finished" aria-pressed="${st === "finished"}">Finished</button>
        <button type="button" data-book="${esc(b.id)}" data-st="reading" aria-pressed="${st === "reading"}">Still reading</button>
      </div></div>`;
  };
  function setStatus(id, st) {
    const cur = state.finishedBookIds.includes(id) ? "finished" : state.readingBookIds.includes(id) ? "reading" : "";
    const next = cur === st ? "" : st;        // tapping the selected status again unmarks the book
    state.finishedBookIds = state.finishedBookIds.filter((x) => x !== id);
    state.readingBookIds = state.readingBookIds.filter((x) => x !== id);
    if (next === "finished") state.finishedBookIds.push(id);
    if (next === "reading") state.readingBookIds.push(id);
    const order = books().map((b) => b.id);
    const byOrder = (x, y) => order.indexOf(x) - order.indexOf(y);
    state.finishedBookIds.sort(byOrder); state.readingBookIds.sort(byOrder);
    fixFocus();
  }
  /* The focus book must be one they're still reading. One book still reading = that one. */
  function setStatusDirect(id, st) {
    state.finishedBookIds = state.finishedBookIds.filter((x) => x !== id);
    state.readingBookIds = state.readingBookIds.filter((x) => x !== id);
    (st === "finished" ? state.finishedBookIds : state.readingBookIds).push(id);
  }
  function fixFocus() {
    const rd = inExam(state.readingBookIds);
    if (rd.length === 1) state.currentBookId = rd[0];
    else state.currentBookId = null;          // several still reading: they choose the focus book next
  }

  const STEPS = {
    name: {
      html: () => `<h1><label for="nameInput">What&rsquo;s your name?</label></h1>
        <input id="nameInput" type="text" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="60" placeholder="Enter your name" value="${esc(state.name)}">
        ${cloud && !account ? `<p class="aside">Already have an account? <button type="button" class="link" data-act="signin">Sign in</button></p>` : ""}`,
      valid: () => state.name.trim().length > 0
    },
    exam: {
      html: () => `<fieldset><legend><h1>Which exam are you taking?</h1></legend>
        <div class="opts">${DATA.exams.map((e) => e.comingSoon
          ? `<label class="opt off"><input type="radio" name="exam" value="${esc(e.id)}" disabled><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${esc(e.name)}</span><span class="tag">Coming soon</span></span></label>`
          : option("radio", "exam", e.id, state.examId === e.id, e.name)).join("")}</div></fieldset>`,
      valid: () => !!exam()
    },
    started: {
      html: () => `<fieldset><legend><h1>Have you started reading your books?</h1></legend>
        <div class="opts two">${option("radio", "started", "yes", state.started === true, "Yes")}${option("radio", "started", "no", state.started === false, "No")}</div></fieldset>`,
      valid: () => state.started !== null
    },
    progress: {
      html: () => `<fieldset><legend><h1>Which books have you read or started reading?</h1></legend>
        <p class="lede">Mark each book you&rsquo;ve finished or are still reading. Leave the rest unmarked.</p>
        <div class="opts">${books().map((b) => statusRow(b, false)).join("")}</div></fieldset>`,
      valid: () => inExam(state.finishedBookIds).length + inExam(state.readingBookIds).length > 0
    },
    focus: {
      html: () => `<fieldset><legend><h1>Which book would you like to focus on for your daily reading goal?</h1></legend>
        <div class="opts">${books().filter((b) => state.readingBookIds.includes(b.id)).map((b) => option("radio", "focus", b.id, state.currentBookId === b.id, b.title)).join("")}</div></fieldset>`,
      valid: () => state.readingBookIds.includes(state.currentBookId)
    },
    start: {
      enter: () => {
        const b = firstBook();
        state.finishedBookIds = otherIds(state.finishedBookIds); state.readingBookIds = otherIds(state.readingBookIds);
        state.currentBookId = b ? b.id : null;
      },
      html: () => {
        const b = firstBook();
        return `<h1>Start with ${b ? esc(b.title) : "the first book"}</h1>
        <div class="card bookcard"><span class="spine" aria-hidden="true"></span><span class="opt-text"><span class="title">${b ? esc(b.title) : ""}</span>
        <span class="row-sub">First in the reading order for ${exam() ? esc(exam().name) : "your exam"}</span></span></div>`;
      },
      valid: () => true
    },
    goal: {
      html: () => `<h1>How many chapters would you like to read per day?</h1>
        <p class="lede">You can change this later in Settings.</p>${stepper("goalOut")}`,
      valid: () => state.dailyGoal >= GOAL_MIN
    },
    reminder: {
      html: () => `<h1><label for="timeInput">What time would you like your daily reading reminder?</label></h1>
        <input id="timeInput" class="time" type="time" step="300" value="${esc(state.reminder.time)}">
        <p class="aside">${activeBook()
          ? `You&rsquo;ll get: &ldquo;Time to read ${chapters(state.dailyGoal)} of ${esc(activeBook().title)}.&rdquo;`
          : `You&rsquo;ll get: &ldquo;Time to read ${chapters(state.dailyGoal)} today.&rdquo;`}</p>
        ${isIOS && !standalone ? `<p class="note">On iPhone and iPad, reminders only work after you add SSP Revision to your Home Screen (Share, then Add to Home Screen).</p>` : ""}`,
      actions: () => `<button type="button" class="go" data-act="remind-on">Turn on reminders</button>
        <button type="button" class="ghost" data-act="remind-skip">Skip reminders</button>`,
      valid: () => true
    },
    account: {
      html: () => `<h1>Save your plan to your account</h1>
        <p class="lede">Sign in to save your progress and use the full features of the app, on any phone, tablet or laptop.</p>
        <div class="authwrap">${authFormHTML()}</div>`,
      actions: () => `<button type="button" class="ghost" data-act="finish">Not now</button>
        <p class="note center">Without an account, your plan is saved on this device only.</p>`,
      valid: () => true
    }
  };

  function renderStep() {
    const seq = sequence();
    if (step >= seq.length) step = seq.length - 1;
    const id = seq[step];
    const def = STEPS[id];
    if (def.enter) def.enter();
    applyBook();
    const n = NUMBERED[id];
    const total = seq.includes("account") ? 5 : 4;
    $("stepCount").textContent = "Step " + n + " of " + total;
    $("progressBar").style.width = (n / total * 100) + "%";
    $("stepBody").innerHTML = def.html();
    $("stepBody").dataset.step = id;
    const last = step === seq.length - 1;
    $("stepActions").innerHTML = def.actions ? def.actions()
      : `<button type="submit" class="go" id="nextBtn">${last ? "Finish" : "Next"}</button>`;
    updateNext();
  }
  function updateNext() {
    const id = sequence()[step];
    const btn = $("nextBtn");
    if (btn) btn.disabled = !STEPS[id].valid();
  }
  function next() {
    const seq = sequence();
    if (!STEPS[seq[step]].valid()) return;
    if (step < seq.length - 1) { step++; save(); renderStep(); renderChrome(); window.scrollTo(0, 0); }
    else finish();
  }
  function finish() {
    state.setupComplete = true;
    step = 0;
    save();
    show("home");
  }

  /* Setup input handling */
  $("setupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.submitter && e.submitter.id !== "nextBtn") return;
    if (document.activeElement && document.activeElement.closest(".authbox")) {
      const go = $("stepBody").querySelector('[data-auth="email"]');
      if (go) go.click();
      return;
    }
    next();
  });
  $("setupForm").addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "nameInput") { state.name = t.value; save(); updateNext(); }
    if (t.id === "timeInput" && t.value) { state.reminder.time = t.value; save(); }
  });
  $("setupForm").addEventListener("change", (e) => {
    const t = e.target;
    const body = $("stepBody");
    if (t.name === "exam") {
      if (state.examId !== t.value) {
        state.examId = t.value; state.currentBookId = null;   // statuses for other exams are kept
      }
      applyBook();
    } else if (t.name === "started") {
      state.started = t.value === "yes";
      if (state.started) { state.currentBookId = null; fixFocus(); }
    } else if (t.name === "focus") {
      state.currentBookId = t.value;
      applyBook();
    }
    save(); updateNext();
  });
  $("setupForm").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-goal],[data-act],[data-st],[data-auth],[data-auth-mode]");
    if (!b) return;
    if (b.dataset.auth || b.dataset.authMode) { e.preventDefault(); return handleAuthClick(b, "setup-end"); }
    if (b.dataset.st) {
      setStatus(b.dataset.book, b.dataset.st);
      save(); renderStep(); applyBook();
      return;
    }
    if (b.dataset.goal) {
      state.dailyGoal = clampGoal(state.dailyGoal + Number(b.dataset.goal));
      save();
      $("goalOut").innerHTML = goalText();
      return;
    }
    const act = b.dataset.act;
    if (act === "signin") {
      openAuth("signin", "setup");
    } else if (act === "remind-on") {
      b.disabled = true;
      state.reminder.enabled = true; state.reminder.answered = true; save();
      await turnOnDevicePush();
      b.disabled = false;
      next();
    } else if (act === "remind-skip") {
      state.reminder.enabled = false; state.reminder.answered = true; save();
      next();
    } else if (act === "finish") {
      finish();
    }
  });

  /* ---------- Dashboard ---------- */
  const firstName = () => (state.name.trim().split(/\s+/)[0] || "");
  function renderHome() {
    applyBook();
    const e = exam();
    $("homeTitle").textContent = "Jai Swaminarayan" + (firstName() ? " " + firstName() : "") + "!";
    $("homeExam").textContent = e ? "You are taking the " + e.name + " exam" : "";
    $("signinNudge").hidden = !(cloud && !account);

    const cb = continueBook();
    const nx = nextChapter(cb);
    const done = readCount(cb), total = chaptersOf(cb).length;
    const tc = todayCount(), goal = state.dailyGoal;
    const pct = Math.min(100, Math.round(tc / goal * 100));
    const started = cb && done > 0;

    const cont = cb ? `<button type="button" class="card cont" data-open="${esc(cb.id)}">
        <span class="spine" aria-hidden="true"></span>
        <span class="cont-text">
          <span class="eyebrow-s">${started ? "Continue reading" : "Start reading"}</span>
          <span class="cont-title">${esc(cb.title)}</span>
          <span class="row-sub">${nx ? (started ? "Next: " : "Start with ") + esc(nx.title) + (hasRealChapters(cb) ? "" : " (placeholder)") : "All chapters read"}</span>
          <span class="bar" aria-hidden="true"><span style="width:${total ? Math.round(done / total * 100) : 0}%"></span></span>
          <span class="row-sub">${done} of ${total} chapters read</span>
        </span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
      </button>` : `<div class="card"><p class="row-sub">You&rsquo;ve finished every book for this exam. Well done!</p></div>`;

    const goalCard = `<section class="card goal">
        <h2>Today&rsquo;s reading goal</h2>
        ${tc >= goal
          ? `<p class="goal-count reached"><b>Goal reached!</b> ${chapters(tc)} read today (goal: ${goal})</p>`
          : `<p class="goal-count"><b>${tc} of ${goal}</b> ${goal === 1 ? "chapter" : "chapters"} read today</p>`}
        <div class="bar big" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(tc, goal)}" aria-label="Today's reading"><span style="width:${pct}%"></span></div>

        ${cb && nx ? `<button type="button" class="go" data-mark="${esc(cb.id)}|${esc(nx.id)}">Mark ${esc(nx.title)} as read</button>
          <p class="row-sub center">${esc(cb.title)}</p>` : ""}
      </section>`;

    const list = `<section class="card">
        <h2>Your books</h2>
        <div class="booklist">${books().map((b) => {
          const st = statusOf(b);
          return `<button type="button" class="bookrow" data-open="${esc(b.id)}">
            <span class="opt-text"><span class="title">${esc(b.title)}</span>
            <span class="row-sub">${st === "finished" && !readCount(b) ? "Completed" : readCount(b) + " of " + chaptersOf(b).length + " chapters read"}</span></span>
            <span class="pill ${st}">${STATUS_TEXT[st]}</span></button>`;
        }).join("")}</div>
      </section>`;

    $("dash").innerHTML = cont + goalCard + list;
  }
  $("dash").addEventListener("click", (e) => {
    const m = e.target.closest("[data-mark]");
    if (m) {
      const [bid, cid] = m.dataset.mark.split("|");
      const before = todayCount();
      toggleChapter(bid, cid);
      if (before < state.dailyGoal && todayCount() >= state.dailyGoal) setTimeout(() => toast("Today\u2019s goal reached. Well done!"), 50);
      renderHome();
      return;
    }
    const o = e.target.closest("[data-open]");
    if (o) { openBookId = o.dataset.open; show("book"); }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && view === "home") renderHome(); });

  /* ---------- Chapter list for one book ---------- */
  let openBookId = null;
  function renderBook() {
    const b = book(openBookId);
    if (!b) return show("home");
    const done = readCount(b), total = chaptersOf(b).length, st = statusOf(b);
    $("bookBody").innerHTML = `<h1>${esc(b.title)}</h1>
      <p class="lede"><span class="pill ${st}">${STATUS_TEXT[st]}</span> &nbsp;${done} of ${total} chapters read</p>
      ${hasRealChapters(b) ? "" : `<p class="note">Placeholder chapter list. The real chapters will be added from the ${esc(b.title)} book.</p>`}
      ${hasRealChapters(b) ? `<p class="row-sub">Tap a chapter to open its summary and brain dump. Tick the box to mark it as read.</p>
      ${(() => { const nx = nextChapter(b); return nx && done > 0 ? `<button type="button" class="ghost jumpnext" data-jump="${esc(nx.id)}">Jump to next unread: Chapter ${nx.n} <span aria-hidden="true">&darr;</span></button>` : ""; })()}
      <div class="chlist">${chaptersOf(b).map((c) => {
        const d = readMap(b)[c.id];
        return `<div class="chrow" id="chrow-${esc(c.id)}">
          <button type="button" class="chopen" data-chapter="${esc(c.id)}">
            <span class="chnum">${c.n}</span>
            <span class="opt-text"><span class="title">${esc(c.title)}</span>
            <span class="row-sub">${d ? "Read " + (d === today() ? "today" : esc(d)) : "Page " + esc(c.page)}</span></span>
          </button>
          <label class="chtick" title="Mark as read"><input type="checkbox" data-ch="${esc(c.id)}"${d ? " checked" : ""} aria-label="Mark ${esc(c.title)} as read"><span class="box" aria-hidden="true"></span></label>
        </div>`;
      }).join("")}</div>` : `<p class="row-sub">Tap a chapter to mark it as read, or tap again to undo.</p>
      <div class="opts chapters">${chaptersOf(b).map((c, i) => {
        const d = readMap(b)[c.id];
        return `<label class="opt"><input type="checkbox" data-ch="${esc(c.id)}"${d ? " checked" : ""}>
          <span class="box" aria-hidden="true"></span>
          <span class="opt-text"><span class="title">${esc(c.title)}</span>
          ${d ? `<span class="row-sub">Read ${d === today() ? "today" : esc(d)}</span>` : ""}</span></label>`;
      }).join("")}</div>`}
      ${b.id !== state.currentBookId && st !== "finished" ? `<button type="button" class="ghost" id="focusThis">Make this my focus book</button>` : ""}`;
  }
  $("bookBody").addEventListener("change", (e) => {
    const c = e.target.closest("[data-ch]");
    if (!c) return;
    toggleChapter(openBookId, c.dataset.ch);
    renderBook();
  });
  $("bookBody").addEventListener("click", (e) => {
    const j = e.target.closest("[data-jump]");
    if (j) {
      const row = document.getElementById("chrow-" + j.dataset.jump);
      if (row) { row.scrollIntoView({ behavior: "smooth", block: "center" }); row.classList.add("flash"); setTimeout(() => row.classList.remove("flash"), 1600); const o2 = row.querySelector(".chopen"); if (o2) o2.focus({ preventScroll: true }); }
      return;
    }
    const o = e.target.closest("[data-chapter]");
    if (o) { openChapterId = o.dataset.chapter; show("chapter"); return; }
    if (e.target.id !== "focusThis") return;
    state.currentBookId = openBookId;
    if (!state.readingBookIds.includes(openBookId)) state.readingBookIds = otherIds(state.readingBookIds).concat(books().map((x) => x.id).filter((id) => id === openBookId || state.readingBookIds.includes(id)));
    state.started = true;
    save(); applyBook(); renderBook();
    toast("This is now your focus book.");
  });

  /* ---------- Brain Dump attempts: Firestore when signed in, otherwise this device ----------
     Only the latest attempt for each chapter is kept. It is saved once, with its answer and its full
     feedback, and is never changed. Submitting a new attempt deletes the previous one. */
  const ATT_KEY = "ssp.attempts2";
  const localAtt = () => { try { return JSON.parse(store.get(ATT_KEY) || "{}"); } catch (e) { return {}; } };
  const setLocalAtt = (m) => store.set(ATT_KEY, JSON.stringify(m));
  const attKey = (bid, cid) => bid + "__" + cid;
  const cloudAttempts = () => !!(cloud && account && cloud.saveAttempt && !previewMode);
  const validAtt = (a) => a && Array.isArray(a.feedback) && typeof a.text === "string";
  async function listAttempts(bid, cid) {
    let list = [];
    if (cloudAttempts()) { try { list = await cloud.listAttempts(bid, cid); } catch (e) { console.warn("Attempts", e); } }
    else list = (localAtt()[attKey(bid, cid)] || []).slice().sort((a, b) => b.createdAt - a.createdAt);
    return list.filter(validAtt);
  }
  function dropAttempts(bid, cid, list) {
    // Not awaited, so it also works offline (Firestore deletes them when back online).
    if (cloudAttempts()) list.forEach((a) => cloud.deleteAttempt(bid, cid, a.id).catch((e) => console.warn("Old attempt not deleted", e)));
  }
  /* The latest attempt for a chapter, or null. Any older ones (from before this rule) are tidied away. */
  async function latestAttempt(bid, cid) {
    const list = await listAttempts(bid, cid);
    if (list.length > 1) {
      dropAttempts(bid, cid, list.slice(1));
      if (!cloudAttempts()) { const m = localAtt(); m[attKey(bid, cid)] = [list[0]]; setLocalAtt(m); }
    }
    return list[0] || null;
  }
  /* Save the new attempt, then delete the one it replaces. */
  async function saveAttempt(bid, cid, a) {
    const old = await listAttempts(bid, cid);
    let rec;
    if (cloudAttempts()) rec = { ...a, id: await cloud.saveAttempt(bid, cid, a), createdAt: Date.now() };
    else {
      rec = { ...a, id: "local-" + Date.now().toString(36), createdAt: Date.now() };
      const m = localAtt(); m[attKey(bid, cid)] = [rec]; setLocalAtt(m);
    }
    dropAttempts(bid, cid, old.filter((x) => x.id !== rec.id));
    return rec;
  }
  /* After sign-in, move attempts kept on this device into the account (oldest first). */
  async function uploadLocalAttempts() {
    if (!cloudAttempts()) return;
    const m = localAtt();
    const keys = Object.keys(m);
    if (!keys.length) return;
    for (const k of keys) {
      const [bid, cid] = k.split("__");
      const a = (m[k] || []).filter(validAtt).sort((x, y) => y.createdAt - x.createdAt)[0];
      if (a) { const { id, createdAt, ...rest } = a; await saveAttempt(bid, cid, rest); }   // replaces any older one in the account
    }
    store.del(ATT_KEY);
  }

  /* ---------- One chapter: summary, online book, Brain Dump, marking ---------- */
  let openChapterId = null;
  let latest = null;         // the chapter's latest attempt (the only one kept)
  const draftKey = () => "ssp.draft." + openBookId + "__" + openChapterId;
  const factsFor = (bid, cid) => ((window.SSP_FACTS || {})[bid] || {})[cid] || null;
  const when = (ms) => {
    const d = new Date(ms);
    try { return d.toLocaleDateString([], { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } catch (e) { return d.toISOString(); }
  };
  const joinList = (xs) => xs.length < 2 ? (xs[0] || "") : xs.slice(0, -1).join("; ") + "; and " + xs[xs.length - 1];

  /* Small ⓘ buttons explain brain dump and The Missing Pieces on hover, tap or keyboard focus. */
  const infoTip = (id, label, text) => `<span class="info"><button type="button" class="infobtn" aria-label="${label}" aria-describedby="${id}" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg></button><span class="tip" role="tooltip" id="${id}">${text}</span></span>`;
  let bdOpen = false, reopenBd = false;

  function renderChapter() {
    replayView($("chapter"));
    const b = book(openBookId);
    const chs = chaptersOf(b);
    const i = chs.findIndex((c) => c.id === openChapterId);
    const c = chs[i];
    if (!b || !c || c.placeholder) return show("book");
    latest = null; bdOpen = reopenBd; reopenBd = false;   // closed every time a chapter is opened (open again when coming back from the game)
    const canMark = !!factsFor(b.id, c.id);
    const draft = store.get(draftKey()) || "";
    const read = readMap(b)[c.id];
    const prev = chs[i - 1], next = chs[i + 1];
    const dates = ((window.SSP_DATES || {})[b.id] || {})[c.id] || [];   // only dates printed in the book
    $("chapter").classList.toggle("wide", dates.length > 0);
    $("chapterBody").innerHTML = `
      <p class="eyebrow">${esc(b.title)}</p>
      <h1>Chapter ${c.n}: ${esc(c.title)}</h1>

      <div class="online">
        ${b.onlineUrl
          ? `<a class="ghost btnlink" href="${esc(b.onlineUrl)}" target="_blank" rel="noopener">Open online book</a>
             <p class="row-sub">It opens at the start of the book. Go to Chapter ${c.n} (page ${esc(c.page)}).</p>`
          : `<button type="button" class="ghost" disabled>Open online book</button>
             <p class="row-sub">The online book link will be added soon. This chapter is on page ${esc(c.page)}.</p>`}
      </div>

      <div class="chtop${dates.length ? " hasdates" : ""}">
      <section class="card sumcard" id="sumCard" aria-labelledby="sumTitle">
        <h2 id="sumTitle">Chapter Summary</h2>
        ${sumHtml(c)}
        ${(c.summary || []).length ? "" : `<p class="row-sub">The summary for this chapter is coming soon.</p>`}
        <p class="sumhidden" id="sumHidden" hidden>The summary${dates.length ? " and key dates are" : " is"} hidden while you write, so you can test your memory.
          <button type="button" class="linkbtn" id="sumShow">Show the summary</button></p>
      </section>
      ${dates.length ? `<section class="card datescard" id="datesCard" aria-labelledby="datesTitle">
        <h2 id="datesTitle">Key Dates</h2>
        <ul class="kdates">${dates.map((x) => `<li><p class="kd-date">${esc(x.d)}</p>${x.cal ? `<p class="kd-cal">${esc(x.cal)}</p>` : ""}<p class="kd-line">${esc(x.line)}</p></li>`).join("")}</ul>
      </section>` : ""}
      </div>

      <section class="card bdbox" aria-labelledby="bdTitle">
      <div class="boxhead"><h2 id="bdTitle">Brain Dump</h2>
        ${infoTip("bdTip", "About Brain Dump", "Write what you remember in your own words. The app shows what you got right and what you missed.")}</div>
      <button type="button" class="go bdtoggle" id="bdToggle" aria-expanded="false" aria-controls="bdPanel">Start brain dump</button>
      <div id="bdPanel" hidden>
        <section class="card bd" id="bdCard">
          <h2><label for="bdText">What do you remember from this chapter?</label></h2>
          <textarea id="bdText" rows="8" maxlength="5000" placeholder="Write in sentences or bullet points.">${esc(draft)}</textarea>
          ${canMark
            ? `<button type="button" class="go" id="bdMark"${draft.trim() ? "" : " disabled"}>Submit for marking</button>`
            : `<button type="button" class="go" disabled>Submit for marking</button><p class="note">Marking for this chapter is coming soon.</p>`}
          <p class="note" id="bdKeepNote" hidden>Your last attempt is still saved until you submit this one. <button type="button" class="linkbtn" id="bdShowLast">See your last attempt</button></p>
        </section>
        <div id="bdResult"></div>
      </div>
      </section>

      <section class="card mpcard" id="mpCard" aria-labelledby="mpTitle"></section>

      <label class="opt readtick"><input type="checkbox" id="chRead"${read ? " checked" : ""}>
        <span class="box" aria-hidden="true"></span>
        <span class="opt-text"><span class="title">I&rsquo;ve read this chapter</span>
        <span class="row-sub" id="chReadWhen"${read ? "" : " hidden"}>${read ? "Marked " + (read === today() ? "today" : esc(read)) : ""}</span></span></label>

      <nav class="chnav">
        ${prev ? `<button type="button" class="ghost" data-go="${esc(prev.id)}">&larr; Chapter ${prev.n}</button>` : "<span></span>"}
        ${next ? `<button type="button" class="ghost" data-go="${esc(next.id)}">Chapter ${next.n} &rarr;</button>` : "<span></span>"}
      </nav>`;
    renderMpCard();
    syncBrainDump();
    showLatest();
  }

  function closeTips() {
    document.querySelectorAll(".info.on").forEach((x) => { x.classList.remove("on"); x.querySelector(".infobtn").setAttribute("aria-expanded", "false"); });
  }
  document.addEventListener("click", (e) => { if (!e.target.closest(".info")) closeTips(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeTips(); });

  /* The brain dump button: its label says where they are, and it opens and closes the Brain Dump in place. */
  function syncBrainDump() {
    if (!$("bdToggle")) return;
    const draft = (store.get(draftKey()) || "").trim();
    const writing = bdOpen && !$("bdCard").hidden;
    $("bdPanel").hidden = !bdOpen;
    $("bdToggle").setAttribute("aria-expanded", String(bdOpen));
    $("bdToggle").classList.toggle("open", bdOpen);
    $("bdToggle").textContent = bdOpen ? "Close brain dump"
      : latest && !draft ? `See your brain dump \u00b7 ${latest.correct} of ${latest.total} correct`
      : draft ? "Continue brain dump" : "Start brain dump";
    // Hide the summary while they write, so they write from memory.
    const hideSum = writing && !$("sumCard").dataset.kept;
    $("sumList").hidden = hideSum;
    if ($("datesCard")) $("datesCard").hidden = hideSum;
    $("sumHidden").hidden = !hideSum;
  }
  function renderMpCard() {
    const card = $("mpCard");
    if (!card) return;
    const focused = latest && latest.correct < latest.total;
    card.innerHTML = `
      <div class="boxhead"><h2 id="mpTitle">The Missing Pieces</h2>
        ${infoTip("mpTip", "About The Missing Pieces", "Fill in the blanks to practise key details from the chapter.")}</div>
      <button type="button" class="go mpplay" id="bdPlay">Play The Missing Pieces</button>
      <p class="row-sub center">${focused ? "This round focuses on what you missed in your brain dump." : "Fill in the missing words from this chapter&rsquo;s key points."}</p>`;
  }
  function playChapter(bid, cid) {
    if (latest) return playFromAttempt(bid, cid, latest);
    mp.from = "chapter"; mp.bid = bid; mp.cid = cid;
    show("games");
    mpStart(mpBuildPool(bid, cid, null), false);
  }

  /* Opening a chapter shows its latest marked attempt, if there is one, in place of the writing box. */
  async function showLatest() {
    const bid = openBookId, cid = openChapterId;
    const rec = await latestAttempt(bid, cid);
    if (bid !== openBookId || cid !== openChapterId || !$("bdResult")) return;
    latest = rec;
    if (rec && !(store.get(draftKey()) || "").trim()) { renderResult(rec); lockWriting(); }
    else if (rec) $("bdKeepNote").hidden = false;   // they were part-way through a new attempt
    renderMpCard(); syncBrainDump();
  }

  /* Feedback is drawn only from what was saved with the attempt, so it always matches the answer. */
  function renderResult(rec) {
    const fb = rec.feedback;
    const pts = (k) => fb.filter((p) => p.status === k);
    const li = (p) => {
      if (p.status === "correct") return `<li><p>${esc(p.point)}</p></li>`;
      if (p.status === "missed") return `<li><p>${esc(p.point)}</p></li>`;
      return `<li><p class="kp">${esc(p.point)}</p>
        ${p.got.length ? `<p class="fb ok"><b>You got:</b> ${esc(joinList(p.got))}.</p>` : ""}
        ${p.wrong.map((w) => `<p class="fb mix"><b>Mixed up:</b> ${esc(w)}</p>`).join("")}
        ${p.missed.length ? `<p class="fb miss"><b>You missed:</b> ${esc(joinList(p.missed))}.</p>` : ""}</li>`;
    };
    const sec = (k, title, lead) => {
      const xs = pts(k);
      if (!xs.length) return "";   // empty sections are hidden
      return `<div class="res ${k}"><h3>${title} <span class="count">${xs.length}</span></h3>
        ${lead ? `<p class="row-sub">${lead}</p>` : ""}<ul>${xs.map(li).join("")}</ul></div>`;
    };
    const allCovered = rec.correct === rec.total;
    $("bdResult").innerHTML = `<section class="card result" id="resultCard">
      <p class="eyebrow-s">Your latest attempt &middot; ${esc(when(rec.createdAt))}</p>
      <h2>Your marks</h2>
      <p class="score"><b>${rec.correct}</b> of ${rec.total} key points correct</p>
      <span class="bar big"><span style="width:${Math.round((rec.correct + rec.partly / 2) / rec.total * 100)}%"></span></span>
      <p class="lbl">Your answer</p>
      <blockquote class="yours">${esc(rec.text)}</blockquote>
      ${allCovered ? `<p class="allcovered">You covered all the key points!</p>` : ""}
      ${sec("correct", "What you remembered well", "")}
      ${sec("partly", "What you partly remembered", "")}
      ${sec("missed", "What you missed", "These key points from the chapter weren&rsquo;t in your answer.")}
      <div class="actions two">
        <button type="button" class="ghost" id="bdReview">Review the summary</button>
        <button type="button" class="ghost" id="bdRetry">Try again</button>
      </div></section>`;
  }

  $("chapterBody").addEventListener("input", (e) => {
    if (e.target.id !== "bdText") return;
    const v = e.target.value;
    store.set(draftKey(), v);
    if ($("bdMark")) $("bdMark").disabled = !v.trim();
  });
  $("chapterBody").addEventListener("change", (e) => {
    if (e.target.id !== "chRead") return;
    toggleChapter(openBookId, openChapterId);
    const d = readMap(book(openBookId))[openChapterId];
    $("chReadWhen").hidden = !d;
    $("chReadWhen").textContent = d ? "Marked " + (d === today() ? "today" : d) : "";
  });
  function lockWriting() {
    // The submitted answer is shown read-only in the result; the writing box comes back with Try again.
    $("bdCard").hidden = true;
    syncBrainDump();
  }
  $("chapterBody").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const b = book(openBookId), chs = chaptersOf(b), c = chs.find((x) => x.id === openChapterId);
    if (t.id === "bdMark") {
      const text = $("bdText").value.trim();
      const facts = factsFor(b.id, c.id);
      if (!text || !facts) return;
      const r = SSPMarking.mark(text, c.summary, facts);
      const bid = openBookId, cid = openChapterId;
      t.disabled = true;
      saveAttempt(bid, cid, {
        text, feedback: r.points, correct: r.correct, partly: r.partly, missed: r.missed, total: r.total, markingVersion: r.version
      }).then((rec) => {
        store.del("ssp.draft." + bid + "__" + cid);
        if (bid !== openBookId || cid !== openChapterId || !$("bdResult")) return;
        latest = rec;
        $("bdText").value = ""; $("bdKeepNote").hidden = true;
        delete $("sumCard").dataset.kept;
        lockWriting();
        renderResult(rec); renderMpCard(); syncBrainDump(); flashFeedback($("resultCard"));
        $("resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
      }).catch((err) => { console.warn("Attempt", err); t.disabled = false; });
      return;
    }
    if (t.classList.contains("infobtn")) {
      const box = t.parentElement, on = !box.classList.contains("on");
      closeTips(); box.classList.toggle("on", on); t.setAttribute("aria-expanded", String(on));
      return;
    }
    if (t.id === "bdPlay") { playChapter(openBookId, openChapterId); return; }
    if (t.id === "bdToggle") {
      bdOpen = !bdOpen;
      syncBrainDump();
      if (bdOpen && !$("bdCard").hidden && $("bdText")) $("bdText").focus({ preventScroll: true });
      return;
    }
    if (t.id === "sumShow") { $("sumCard").dataset.kept = "1"; syncBrainDump(); return; }
    if (t.id === "bdReview") {
      $("sumCard").dataset.kept = "1"; syncBrainDump();
      $("sumCard").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (t.id === "bdRetry") {
      $("bdResult").innerHTML = "";
      $("bdCard").hidden = false;
      $("bdKeepNote").hidden = !latest;
      $("bdText").value = store.get(draftKey()) || "";   // keeps anything they had started writing
      if ($("bdMark")) $("bdMark").disabled = !$("bdText").value.trim();
      delete $("sumCard").dataset.kept;
      syncBrainDump();
      $("bdText").focus();
      $("bdText").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (t.id === "bdShowLast" && latest) {
      $("bdCard").hidden = true; renderResult(latest); syncBrainDump();
      $("resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (t.dataset.go) { openChapterId = t.dataset.go; show("chapter"); }
  });

  /* ---------- Games: The Missing Pieces ----------
     Adapted from The Missing Pieces on the Satsang Diksha website, with the same gameplay, using a chapter's
     key points (from the textbook) instead of shloks.
     Step 0: study the key point. Steps 1-5: 20/40/60/80/100% of its words are blanked out (words that
     disappear stay gone). The key details (names, places, numbers, objects) disappear first; after a Brain
     Dump, the details that were missed or mixed up go first of all. The user fills in one blank at a time and
     taps Check; spelling only needs to be close enough, but numbers must be exact. Every word must be right
     to move on, otherwise it's back to step 0 to revise, then the same step again with the same words hidden.
     Short words (3 letters or fewer) and everyday joining words are never blanked. Nothing is saved. */
  const MP_SKIP = new Set(("about after also been before came come could each from gave have into just more most must only other over said some such than that their them then there these they this those took very were what when where which while will with would your").split(" "));
  const mp = { from: "games", screen: "hub", bid: null, cid: null, pickedBook: false, fadeCh: false, focus: null, pool: [], idx: 0,
    words: [], hide: [], step: 0, blanks: [], cur: 0, answers: {}, completed: 0 };
  // Any book with real chapters and summaries can be played. Books with checked pieces hide their key details first.
  const mpBooks = () => books().filter((b) => hasRealChapters(b) && chaptersOf(b).some((c) => c.summary && c.summary.length));
  const mpNorm = (w) => String(w || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
  function mpDist(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  // "exact" = same once accents, capitals and punctuation are ignored; "close" = small typo; "wrong" otherwise
  function mpMatch(typed, answer) {
    const t = mpNorm(typed), a = mpNorm(answer);
    if (!t) return "wrong";
    if (t === a) return "exact";
    if (/\d/.test(a)) return "wrong";
    const allowed = a.length <= 3 ? 0 : a.length <= 6 ? 1 : 2;
    if (mpDist(t, a) > allowed) return "wrong";
    // A different name from the books is never a typo (Roshni's rule), e.g. Ramanand for Brahmanand.
    const M = window.SSPMarking;
    return M && M.nameClash && t.split(" ").some((w, i) => M.nameClash(a.split(" ")[i] || a, w)) ? "wrong" : "close";
  }
  // Words of a key point; punctuation stays shown next to the blank.
  function mpTokenise(line) {
    return String(line).trim().split(/\s+/).map((tok) => {
      const m = tok.match(/^([^A-Za-z0-9À-ɏ]*)(.*?)([^A-Za-z0-9À-ɏ]*)$/);
      return { pre: m[1], text: m[2], post: m[3] };
    });
  }
  const mpCanHide = (w) => { const n = mpNorm(w.text); return /\d/.test(n) || (n.length > 3 && !MP_SKIP.has(n)); };
  const mpShuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* A round: which key points, and which details of each go first. */
  function mpBuildPool(bid, cid, feedback) {
    const c = chaptersOf(book(bid)).find((x) => x.id === cid);
    const pieces = ((window.SSP_PIECES || {})[bid] || {})[cid] || [];
    const F = ((window.SSP_FACTS || {})[bid] || {})[cid] || [];
    let points = c.summary.map((_, i) => i);
    const first = {};   // point -> words to blank first
    points.forEach((i) => {
      first[i] = pieces.filter((pc) => pc.p === i).map((pc) => pc.answer);
      // No checked pieces yet: names and numbers go first.
      if (!first[i].length) first[i] = c.summary[i].split(/\s+/).slice(1).filter((w) => /^[A-Z0-9]/.test(w)).map((w) => w.replace(/[^\w’'-]+$/g, ""));
    });
    if (feedback) {
      const weak = points.filter((i) => feedback[i] && feedback[i].status !== "correct");
      if (weak.length) {
        points = weak;
        weak.forEach((i) => {
          const fb = feedback[i];
          const off = pieces.filter((pc) => pc.p === i && pc.fact >= 0 && F[i] && F[i][pc.fact] &&
            (fb.status === "missed" || fb.missed.includes(F[i][pc.fact].label) || (fb.wrong.length && !fb.got.includes(F[i][pc.fact].label))));
          // knew what happened but forgot where: the places go first
          const places = fb.status === "partly" ? pieces.filter((pc) => pc.p === i && pc.ask === "where") : [];
          first[i] = [...new Set([...off, ...places].map((pc) => pc.answer).concat(first[i]))];
        });
      }
    }
    return points.map((i) => ({ i, text: c.summary[i], first: first[i] || [] }));
  }

  /* The Games page is a collection of cards, so more games can be added later. */
  const GAMES = [
    { id: "mp", title: "The Missing Pieces", desc: "Fill in the missing details from a chapter you&rsquo;ve read.", open: () => { mp.from = "games"; mp.screen = "setup"; mp.pickedBook = false; mp.cid = null; mp.range = null; mpShowSetup(); renderChrome(); window.scrollTo(0, 0); } },
    { id: "dt", title: "When Was That?", desc: "Match key dates to the prasangs they belong to.", icon: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14.5h2M13.5 14.5h2"/></svg>',
      ready: () => dtBooks().length > 0, open: () => { dt.picked = false; dt.round = null; dtShowSetup(); window.scrollTo(0, 0); } },
    { id: "ws", title: "Who Said It?", desc: "Work out who said it, to whom and when.", icon: '<svg viewBox="0 0 24 24"><path d="M4 5.5h16v10H11l-4.5 4v-4H4z"/><path d="M8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01"/></svg>',
      ready: () => wsBooks().length > 0, open: () => { ws.picked = false; ws.mode = null; ws.set = null; ws.diff = null; wsShowSetup(); window.scrollTo(0, 0); } },
    { id: "qr", title: "Quick Recall", desc: "Practise one-sentence answers from the chapters you&rsquo;ve read.", icon: '<svg viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg>',
      ready: () => qrBooks().length > 0, open: () => { qr.picked = false; qr.set = null; qrShowSetup(); window.scrollTo(0, 0); } },
    { id: "sf", title: "Spot &amp; Fix", desc: "Tap the details that are wrong, then type the corrections.", icon: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5l2 2 3.5-4"/></svg>',
      ready: () => sfBooks().length > 0, open: () => { sf.picked = false; sf.set = null; sfShowSetup(); window.scrollTo(0, 0); } },
    { id: "od", title: "Put It in Order", desc: "Put the events of a chapter in the order they happened.", icon: '<svg viewBox="0 0 24 24"><path d="M10 6h10M10 12h10M10 18h10M4 5.5l1.5-1v4M3.8 11.2a1.4 1.4 0 1 1 2.2 1.6L4 14.5h2.5M4 17h2.2l-1.2 1.4a1.2 1.2 0 1 1-1.2 1.6"/></svg>',
      ready: () => odBooks().length > 0, open: () => { od.picked = false; od.cid = null; od.range = null; odShowSetup(); window.scrollTo(0, 0); } },
    { id: "mk", title: "Mock Test", desc: "Practise exam-style questions from across a whole book.", icon: '<svg viewBox="0 0 24 24"><path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14.5 3.5V8H19M10 12h6M10 15.5h6M10 19h3.5"/></svg>',
      ready: () => mkAllSecs().some(mkSecReady), open: () => { mk.choice = null; mkShowSetup(); window.scrollTo(0, 0); } }
  ];
  function openGames() {
    mp.from = "games"; mp.screen = "hub";
    mp.bid = mp.bid || (activeBook() && mpBooks().find((b) => b.id === activeBook().id) ? activeBook().id : (mpBooks()[0] || {}).id);
    show("games"); renderGamesHub();
  }
  function renderGamesHub() {
    const base = mpBooks().length > 0;
    $("gamesBody").innerHTML = `<h1>Games</h1>
      <div class="gamegrid">${GAMES.map((g) => { const ok = g.ready ? g.ready() : base; return `
        <button type="button" class="card gamecard" data-game="${g.id}"${ok ? "" : " disabled"}>
          <span class="gameicon" aria-hidden="true">${g.icon || `<svg viewBox="0 0 24 24"><path d="M9 3.5h6v3a2 2 0 1 0 4 0h1.5v6h-3a2 2 0 1 0 0 4h3v4H15v-3a2 2 0 1 0-4 0v3H3.5v-6h3a2 2 0 1 0 0-4h-3v-7H9Z"/></svg>`}</span>
          <span class="cont-text"><span class="cont-title">${g.title}</span>
          <span class="row-sub">${ok ? g.desc : "Available once your books&rsquo; chapters are added."}</span></span>
          <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
        </button>`; }).join("")}</div>`;
  }
  $("gamesBody").addEventListener("click", (e) => {
    const g = e.target.closest("[data-game]");
    if (g) { const game = GAMES.find((x) => x.id === g.dataset.game); if (game) game.open(); }
  });
  function playFromAttempt(bid, cid, rec) {
    mp.from = "chapter"; mp.bid = bid; mp.cid = cid;
    const focused = rec.correct < rec.total;
    show("games");
    mpStart(mpBuildPool(bid, cid, focused ? rec.feedback : null), focused);
  }

  /* Book choices for a game: books that can't be played yet stay in the list, greyed out with the reason. */
  /* Book access, the same in every game: a book is unlocked once its reading status is Still reading or Finished
     (saved in the plan, so it follows the user across devices). Not started books stay listed but locked. */
  const bookUnlocked = (b) => !!b && statusOf(b) !== "not";
  const LOCKED_MSG = "Start reading to unlock.", NOQ_MSG = "No questions available yet.";
  const LOCK_SVG = '<svg class="lockic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>';
  // avail = books of the exam that have suitable questions for this game. Returns the playable ones.
  const playable = (avail) => avail.filter(bookUnlocked);
  function gameBookOpts(name, avail, selId, picked) {
    const all = books();
    return `<div class="opts compact">${all.map((x) => { const locked = !bookUnlocked(x), has = avail.some((a) => a.id === x.id), ok = !locked && has;
      return `<label class="opt${ok ? "" : " off"}${locked ? " locked" : ""}"><input type="radio" name="${name}" value="${esc(x.id)}"${ok && picked && x.id === selId ? " checked" : ""}${ok ? "" : " disabled"}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${esc(x.title)}</span>${ok ? "" : `<span class="row-sub">${locked ? LOCK_SVG + LOCKED_MSG : NOQ_MSG}</span>`}</span></label>`; }).join("")}</div>`;
  }
  // Re-draw an open game setup screen, e.g. when the reading status changes on another device.
  function refreshGameSetup() {
    if (view !== "games") return;
    const y = window.scrollY, s = mp.screen;
    if (s === "hub") renderGamesHub();
    else if (s === "setup") mpShowSetup();
    else if (s === "dt" && dt.phase === "setup") dtShowSetup();
    else if (s === "ws" && ws.phase === "setup") wsShowSetup();
    else if (s === "qr" && qr.phase === "setup") qrShowSetup();
    else if (s === "sf" && sf.phase === "setup") sfShowSetup();
    else if (s === "od" && od.phase === "setup") odShowSetup();
    else if (s === "mk" && mk.phase === "setup") mkShowSetup();
    else return;
    window.scrollTo(0, y);
  }
  function mpShowSetup() {
    const bs = playable(mpBooks());
    if (!bs.find((b) => b.id === mp.bid)) mp.bid = (bs[0] || {}).id;
    const b = book(mp.bid);
    const allChs = b ? chaptersOf(b) : [];
    const chs = allChs.filter((c) => c.summary && c.summary.length);   // only chapters this game can use
    if (!chs.find((c) => c.id === mp.cid)) mp.cid = null;
    const read = b ? readMap(b) : {};
    /* A book marked Finished counts every chapter as read. Read chapters are listed first. */
    const isRead = (c) => !!read[c.id] || (b && statusOf(b) === "finished");
    const readChs = chs.filter(isRead), unreadChs = chs.filter((c) => !isRead(c));
    const chOpt = (c, r) => `
          <label class="opt mp-ch${r ? " isread" : ""}"><input type="radio" name="mpCh" value="${esc(c.id)}"${c.id === mp.cid ? " checked" : ""}>
            <span class="dot" aria-hidden="true"></span>
            <span class="opt-text"><span class="title">${c.n}. ${esc(c.title)}</span>${r ? `<span class="row-sub mp-readtag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Read</span>` : ""}</span></label>`;
    /* Chapters are shown 10 at a time, with a tab per range, so the list stays short on phones.
       Opens on the range with the chosen chapter, else the first unread chapter. */
    const inR = (r, c) => c.n >= r.from && c.n <= r.to;
    const ranges = [];
    for (let f = 1; f <= allChs.length; f += 10) ranges.push({ from: f, to: Math.min(allChs.length, f + 9) });
    for (let i = ranges.length - 1; i >= 0; i--) if (!chs.some((c) => inR(ranges[i], c))) ranges.splice(i, 1);
    const selC = chs.find((c) => c.id === mp.cid), firstUnread = unreadChs[0];
    if (!ranges[mp.range]) mp.range = Math.max(0, ranges.findIndex((r) => (selC && inR(r, selC)) || (!selC && firstUnread && inR(r, firstUnread))));
    const cur = ranges[mp.range] || ranges[0];
    const tabs = ranges.length > 1 ? `<div class="mp-rtabs" role="tablist" aria-label="Chapter ranges">${ranges.map((r, i) => {
        const nr = chs.filter((c) => inR(r, c) && isRead(c)).length;
        return `<button type="button" role="tab" class="mp-rtab${i === mp.range ? " on" : ""}" data-mprange="${i}" aria-selected="${i === mp.range}">${r.from}&ndash;${r.to}${nr ? `<span class="mp-rread">${nr} read</span>` : ""}</button>`; }).join("")}</div>` : "";
    const chGroup = () => `${tabs}<div class="mp-chlist" role="radiogroup" aria-label="Chapters ${cur ? cur.from + " to " + cur.to : ""}">${chs.filter((c) => !cur || inR(cur, c)).map((c) => chOpt(c, isRead(c))).join("")}</div>`;
    /* Book in its own box; the chapters box fades in once a book is chosen (straight away if there is only one book). */
    const picked = bs.length === 1 || mp.pickedBook;
    const fade = mp.fadeCh; mp.fadeCh = false;
    $("gamesBody").innerHTML = `
      <p class="eyebrow">Games</p>
      <h1>The Missing Pieces</h1>
      ${!books().length ? `<div class="card"><p class="row-sub">Games will appear here once the chapters for your books are added.</p></div>` : `
      <p class="lede mp-gdesc">Study a key point from the chapter, then fill in the missing words. Each step hides more words, until in step 5 you write the whole key point from memory. Spelling just needs to be close enough, but numbers must be exact.</p>
      <section class="card mp-bookbox">
        <h2>${books().length > 1 ? "Choose a book" : "Book"}</h2>
        ${gameBookOpts("mpBook", mpBooks(), mp.bid, picked)}
      </section>
      ${picked ? `<section class="card mp-chbox${fade ? " fadein" : ""}">
        <h2>Choose a chapter</h2>
        ${readChs.length ? `<p class="row-sub mp-none">Chapters you&rsquo;ve read are marked Read.</p>` : `<p class="row-sub mp-none">You haven&rsquo;t marked any chapters of this book as read yet.</p>`}
        ${chGroup()}
        <button type="button" class="go mp-start" id="mpStartBtn"${mp.cid ? "" : " disabled"}>${mp.cid ? "Start chapter " + chs.find((c) => c.id === mp.cid).n + " &rarr;" : "Choose a chapter to start"}</button>
      </section>` : ""}`}`;
  }

  function mpStart(pool, focused) {
    mp.focus = !!focused;
    mp.pool = pool; /* key points always in book order */
    mp.idx = 0;
    mpLoadPoint();
  }
  function mpLoadPoint() {
    if (mp.idx >= mp.pool.length) return mpFinishSet();
    const pt = mp.pool[mp.idx];
    mp.words = mpTokenise(pt.text);
    const firstWords = new Set(pt.first.flatMap((a) => a.split(/\s+/).map(mpNorm)));
    const hideable = mp.words.map((_, i) => i).filter((i) => mpCanHide(mp.words[i]));
    const key = mpShuffle(hideable.filter((i) => firstWords.has(mpNorm(mp.words[i].text))));
    // details in the order they matter most
    key.sort((a, b) => pt.first.findIndex((f) => f.split(/\s+/).map(mpNorm).includes(mpNorm(mp.words[a].text))) -
                       pt.first.findIndex((f) => f.split(/\s+/).map(mpNorm).includes(mpNorm(mp.words[b].text))));
    // No checked details for this point: its longest words stand in as the key details.
    if (!key.length) key.push(...hideable.slice().sort((a, b) => mp.words[b].text.length - mp.words[a].text.length).slice(0, Math.min(3, hideable.length)));
    mp.keyCount = key.length;
    mp.hide = [...key, ...mpShuffle(hideable.filter((i) => !key.includes(i)))];
    mp.completed = 0; mp.ptFail = false;
    mpShowStudy(false);
  }
  /* Steps 1-3 hide only key details (names, places, numbers, key objects), a third more each step.
     Ordinary words start being hidden at step 4 (half of them) and step 5 (everything). */
  function mpHiddenFor(step) {
    const K = mp.keyCount, O = mp.hide.length - K;
    const n = step >= 5 ? mp.hide.length : step === 4 ? K + Math.ceil(O / 2) : Math.max(1, Math.ceil(K * step / 3));
    return new Set(mp.hide.slice(0, n));
  }

  function mpFrame(stepText, instruction) {
    const c = chaptersOf(book(mp.bid)).find((x) => x.id === mp.cid);
    const pt = mp.pool[mp.idx];
    $("gamesBody").innerHTML = `
      <div class="mp-top"><span class="eyebrow-s">The Missing Pieces${mp.focus ? " &middot; your brain dump" : ""}<span class="mp-book">${esc(book(mp.bid).title)}</span></span>
        <span class="mp-count">${mp.idx + 1} / ${mp.pool.length}</span></div>
      <section class="card mp-card">
        <div class="mp-head"><span class="mp-num">Chapter ${c.n}: ${esc(c.title)} &middot; Key point ${pt.i + 1}</span><span class="mp-step-label">${stepText}</span></div>
        <p class="row-sub mp-instr">${instruction}</p>
        <div class="mp-verse" id="mpVerse"></div>
        <div class="mp-actions" id="mpActions"></div>
        <div class="mp-result" id="mpResult" hidden></div>
        <div class="mp-steps" id="mpSteps"></div>
      </section>`;
  }
  function mpRenderSteps() {
    $("mpSteps").innerHTML = [1, 2, 3, 4, 5].map((n) => `<i class="${n <= mp.completed ? "on" : n === mp.step ? "cur" : ""}"></i>`).join("");
  }
  const mpSep = (i) => (i < mp.words.length - 1 ? " " : "");

  // Step 0 - the whole key point to study (also shown after a failed step)
  function mpShowStudy(isRetry) {
    if (!isRetry) mp.step = 0;
    mpFrame(isRetry ? `Revise, then try step ${mp.step} again` : "Step 0 of 5",
      "Take some time to remember, revise and recall this key point. When you&rsquo;re ready, tap &lsquo;I&rsquo;m ready&rsquo; and the game will start.");
    $("mpVerse").className = "mp-verse mp-study";
    $("mpVerse").textContent = mp.pool[mp.idx].text;
    $("mpActions").innerHTML = `<button type="button" class="go" data-mp="begin" data-step="${isRetry ? mp.step : 1}">I&rsquo;m ready &rarr;</button>`;
    mpRenderSteps();
  }
  function mpBeginStep(step) {
    mp.step = step;
    const hidden = mpHiddenFor(step);
    mp.blanks = mp.words.map((_, i) => i).filter((i) => hidden.has(i));
    mp.cur = 0; mp.answers = {};
    mpFrame(`Step ${step} of 5 &middot; ${step <= 3 ? "key details hidden" : step === 4 ? "key details and other words hidden" : "whole key point hidden"}`,
      step === 5 ? "Write the whole key point from memory, one word at a time. Type each word, then tap Check." : "Type the highlighted word, then tap Check to move on.");
    $("mpActions").innerHTML = `<button type="button" class="go" data-mp="check">Check</button>
      <button type="button" class="ghost" data-mp="clue">Clue</button><span id="mpInlineMsg" class="mp-inline-msg"></span>`;
    mpRenderSteps();
    mpRenderVerse();
  }
  function mpRenderVerse() {
    $("mpVerse").innerHTML = mp.words.map((w, i) => {
      const bi = mp.blanks.indexOf(i);
      let cell;
      if (bi === -1) cell = esc(w.text);
      else if (mp.answers[i]) {
        const a = mp.answers[i];
        cell = a.result === "wrong" ? `<span class="mp-wrong">${esc(a.typed || "?")}</span>`
          : `<span class="mp-${a.result === "clue" ? "clue" : a.result === "close" ? "fix" : "ok"}">${esc(w.text)}</span>`;
      } else if (bi === mp.cur) {
        cell = `<input type="text" id="mpInput" class="mp-input" style="width:${Math.max(4, w.text.length + 1)}ch" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Missing word ${bi + 1} of ${mp.blanks.length}">`;
      } else cell = `<span class="mp-blank" style="width:${Math.max(3, w.text.length)}ch"></span>`;
      return `<span class="mp-word">${esc(w.pre)}${cell}${esc(w.post)}</span>` + mpSep(i);
    }).join("");
    const input = $("mpInput");
    if (input) {
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); mpCheck(); } });
      input.focus({ preventScroll: true });
    }
  }
  function mpCheck() {
    const input = $("mpInput");
    if (!input) return;
    const typed = input.value.trim();
    if (!typed) { $("mpInlineMsg").textContent = "Type the word first, or tap Clue if you’re stuck."; input.focus(); return; }
    const idx = mp.blanks[mp.cur];
    const r = mpMatch(typed, mp.words[idx].text);
    mp.answers[idx] = { typed, result: r === "exact" ? "ok" : r };
    mpAdvance();
  }
  function mpClue() {
    if (!$("mpInput")) return;
    mp.answers[mp.blanks[mp.cur]] = { typed: "", result: "clue" };
    mpAdvance();
  }
  function mpAdvance() {
    mp.cur++;
    mpRenderVerse();
    if (mp.cur >= mp.blanks.length) mpFinishStep();
  }
  function mpFinishStep() {
    const res = mp.blanks.map((i) => ({ i, ...mp.answers[i] }));
    const ok = res.filter((r) => r.result === "ok").length;
    const fixes = res.filter((r) => r.result === "close");
    const clues = res.filter((r) => r.result === "clue");
    const wrong = res.filter((r) => r.result === "wrong");
    const passed = !wrong.length && !clues.length;
    { const pt = mp.pool[mp.idx], ref = mp.cid + ":" + pt.i, cc = chaptersOf(book(mp.bid)).find((x) => x.id === mp.cid);
      if (!passed) {
        mp.ptFail = true;
        fmMiss({ kind: "piece", src: "mp", bid: mp.bid, cid: mp.cid, ref, prompt: `Key point ${pt.i + 1}: ` + mp.words.map((w, i) => w.pre + (mp.blanks.includes(i) ? "_____" : w.text) + w.post).join(" "),
          answer: [...wrong.map((r) => `You wrote \u201c${r.typed}\u201d (book: ${mp.words[r.i].text})`), ...clues.map((r) => `Used a clue for \u201c${mp.words[r.i].text}\u201d`)].join("\n"),
          correct: pt.text, fb: [`Chapter ${cc ? cc.n : ""}, step ${mp.step} of The Missing Pieces`], status: ok + fixes.length ? "partly" : "wrong" });
      } else if (mp.step === 5 && !mp.ptFail) fmHit("piece", mp.bid, ref, "Wrote the whole key point from memory with no mistakes.");
    }
    // Show the correct words in place
    $("mpVerse").innerHTML = mp.words.map((w, i) => {
      const a = mp.answers[i];
      const cls = !a ? "" : a.result === "wrong" ? "mp-wrong" : a.result === "clue" ? "mp-clue" : a.result === "close" ? "mp-fix" : "mp-ok";
      return `<span class="mp-word">${esc(w.pre)}<span class="${cls}">${esc(w.text)}</span>${esc(w.post)}</span>` + mpSep(i);
    }).join("");
    $("mpActions").innerHTML = "";
    const tile = (n, label, cls) => `<div class="mp-stat ${cls}"><b>${n}</b><span>${label}</span></div>`;
    const stats = passed
      ? tile(ok, "✅ correct", "good") + tile(fixes.length, "✏️ spelling fixed", "neutral") + tile(0, "❌ missed", "neutral")
      : tile(ok + fixes.length, "✅ correct", "good") + tile(clues.length, "💡 clue used", clues.length ? "warn" : "neutral") + tile(wrong.length, "❌ missed", wrong.length ? "bad" : "neutral");
    const pills = [
      ...fixes.map((r) => `<span class="mp-pill">✏️ you wrote <strong>${esc(r.typed)}</strong> → ${esc(mp.words[r.i].text)}</span>`),
      ...clues.map((r) => `<span class="mp-pill warn">💡 clue: ${esc(mp.words[r.i].text)}</span>`),
      ...wrong.map((r) => `<span class="mp-pill bad">❌ you wrote <strong>${esc(r.typed)}</strong> → ${esc(mp.words[r.i].text)}</span>`)
    ].join("");
    let next;
    if (!passed) next = `<p class="mp-result-msg">Every word needs to be right to move on. Revise the key point, then try step ${mp.step} again.</p>
        <button type="button" class="go" data-mp="revise">Revise and try again</button>`;
    else if (mp.step < 5) next = `<p class="mp-result-msg">🎉 Step ${mp.step} complete!</p>
        <button type="button" class="go" data-mp="begin" data-step="${mp.step + 1}">Next step &rarr;</button>`;
    else {
      const last = mp.idx >= mp.pool.length - 1;
      next = `<p class="mp-result-msg">🏆 You wrote the whole key point from memory!</p>
        <button type="button" class="go" data-mp="next">${last ? "Finish &rarr;" : "Next key point &rarr;"}</button>`;
    }
    $("mpResult").innerHTML = `<div class="mp-stats">${stats}</div>${pills ? `<div class="mp-pills">${pills}</div>` : ""}${next}`;
    $("mpResult").hidden = false;
    if (passed) mp.completed = mp.step;
    mpRenderSteps();
    flashFeedback($("mpVerse")); flashFeedback($("mpResult"));
  }
  function mpFinishSet() {
    const n = mp.pool.length;
    $("gamesBody").innerHTML = `<section class="card mp-done">
        <p class="mp-done-title">All Pieces Found! 🧩</p>
        <p class="row-sub">You wrote ${n === 1 ? "the whole key point" : `all ${n} key points`} from memory &ndash; well done!</p>
        ${mp.from === "chapter" ? `<button type="button" class="go" data-mp="back">${latest ? "Back to your brain dump" : "Back to the chapter"}</button>` : ""}
        <button type="button" class="${mp.from === "chapter" ? "ghost" : "go"}" data-mp="setup">Choose another chapter</button>
      </section>`;
    fmDoneHook();
    window.scrollTo(0, 0);
  }

  $("gamesBody").addEventListener("change", (e) => {
    if (e.target.name === "mpBook") { mp.bid = e.target.value; mp.cid = null; mp.range = null; mp.pickedBook = true; mp.fadeCh = true; mpShowSetup(); }
    if (e.target.name === "mpCh") {
      mp.cid = e.target.value; const keep = window.scrollY;
      const inner = [...document.querySelectorAll(".mp-chlist")].map((x) => x.scrollTop);
      mpShowSetup(); window.scrollTo(0, keep);
      document.querySelectorAll(".mp-chlist").forEach((x, i) => { x.scrollTop = inner[i] || 0; });
    }
  });
  $("gamesBody").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.mprange != null) { mp.range = +t.dataset.mprange; const keep = window.scrollY; mpShowSetup(); window.scrollTo(0, keep); const nt = document.querySelector(".mp-rtab.on"); if (nt) nt.focus({ preventScroll: true }); return; }
    if (t.id === "mpStartBtn" && mp.cid) { mp.from = "games"; mp.screen = "play"; return mpStart(mpBuildPool(mp.bid, mp.cid, null), false); }
    const a = t.dataset.mp;
    if (a === "begin") mpBeginStep(+t.dataset.step);
    else if (a === "check") mpCheck();
    else if (a === "clue") mpClue();
    else if (a === "revise") mpShowStudy(true);
    else if (a === "next") { mp.idx++; mpLoadPoint(); window.scrollTo(0, 0); }
    else if (a === "back") { openBookId = mp.bid; openChapterId = mp.cid; reopenBd = !!latest; show("chapter"); }
    else if (a === "setup") { mp.from = "games"; mp.screen = "setup"; mpShowSetup(); renderChrome(); window.scrollTo(0, 0); }
  });

  /* ---------- When Was That?: memorise the key dates of a group of chapters ----------
     Learn the dates (one card per dated prasang) -> Cover and recall (shuffled, Reveal date, Got it / Practise again)
     -> optional review of the tricky ones. Uses the chapter Key Dates entries (content/key-dates.js), dates exactly as printed.
     Nothing is saved, so Firebase is not involved. */
  const dt = { bid: null, picked: false, fade: false, round: null, cards: [], i: 0, phase: "setup", deck: [], again: [], got: 0, pass: 1, dir: 1 };
  const dtEntries = (bid) => {
    const b = book(bid), D = (window.SSP_DATES || {})[bid] || {};
    return b ? chaptersOf(b).flatMap((c) => (D[c.id] || []).map((e, k) => ({ ...e, bid, cid: c.id, n: c.n, title: c.title, key: bid + ":" + c.id + ":" + k }))) : [];
  };
  const dtBooks = () => books().filter((b) => dtEntries(b.id).length);
  const dtShuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Groups of chapters: the whole book, and ranges of 10.
  function dtRanges(b) {
    const last = chaptersOf(b).length, out = [{ id: "all", from: 1, to: last, label: `All chapters (1&ndash;${last})` }];
    for (const size of [10]) for (let f = 1; f <= last; f += size) { const t = Math.min(last, f + size - 1); if (!(f === 1 && t === last)) out.push({ id: f + "-" + t, from: f, to: t, size, label: f === t ? `Chapter ${f}` : `Chapters ${f}&ndash;${t}` }); }
    return out;
  }
  const dtCardsFor = (b, r) => dtEntries(b.id).filter((e) => e.n >= r.from && e.n <= r.to);

  function dtShowSetup() {
    mp.from = "games"; mp.screen = "dt"; dt.phase = "setup";
    const bs = playable(dtBooks());
    if (!bs.find((b) => b.id === dt.bid)) { dt.bid = (bs[0] || {}).id; if (bs.length > 1) dt.picked = false; }
    const picked = bs.length === 1 || dt.picked;
    const b = book(dt.bid);
    const fade = dt.fade; dt.fade = false;
    let roundBox = "";
    if (picked && b) {
      const rs = dtRanges(b);
      const k = (r) => dtCardsFor(b, r).length;
      const total = k(rs[0]);
      // A group size is only offered if it splits the dates into more than one round.
      const useful = (size) => rs.filter((r) => r.size === size && k(r)).length > 1;
      if (total < 5) dt.round = "all";   // few dates: one round, no group picker
      const sel = rs.find((r) => r.id === dt.round);
      const opt = (r) => { const n = k(r); return `<label class="opt${n ? "" : " off"}"><input type="radio" name="dtRound" value="${r.id}"${dt.round === r.id && n ? " checked" : ""}${n ? "" : " disabled"}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${r.label}</span><span class="row-sub">${n ? `${n} key date${n === 1 ? "" : "s"}` : "No key dates"}</span></span></label>`; };
      const n = sel ? k(sel) : 0;
      const chList = [...new Set(dtEntries(b.id).map((e) => e.n))];
      roundBox = total < 5 ? `<section class="card mp-chbox${fade ? " fadein" : ""}">
        <h2>${esc(b.title)} has ${total} key date${total === 1 ? "" : "s"}</h2>
        <p class="row-sub">From chapter${chList.length === 1 ? "" : "s"} ${chList.length === 1 ? chList[0] : chList.slice(0, -1).join(", ") + " and " + chList[chList.length - 1]}. You&rsquo;ll learn ${total === 1 ? "it" : "them all"} in one short round.</p>
        <button type="button" class="go mp-start" data-dt="start">Learn ${total} key date${total === 1 ? "" : "s"} &rarr;</button>
      </section>` : `<section class="card mp-chbox${fade ? " fadein" : ""}">
        <h2>Choose chapters</h2>
        <div class="opts compact">${opt(rs[0])}</div>
        ${useful(10) ? `<p class="mp-grp">Or a chapter range</p><div class="opts compact dt-ranges">${rs.filter((r) => r.size === 10 && k(r)).map(opt).join("")}</div>` : ""}
        ${sel && n < 3 ? `<p class="row-sub dt-few">Only ${n} key date${n === 1 ? "" : "s"} here, so this will be a short round. Choose a wider group for more.</p>` : ""}
        <button type="button" class="go mp-start" data-dt="start"${n ? "" : " disabled"}>${n ? `Learn ${n} key date${n === 1 ? "" : "s"} &rarr;` : "Choose chapters to start"}</button>
      </section>`;
    }
    $("gamesBody").innerHTML = `
      <p class="eyebrow">Games</p>
      <h1>When Was That?</h1>
      <p class="lede mp-gdesc">Memorise the key dates of a group of chapters. First learn each date at your own pace, then cover the dates and see how many you can recall.</p>
      <section class="card mp-bookbox">
        <h2>${books().length > 1 ? "Choose a book" : "Book"}</h2>
        ${gameBookOpts("dtBook", dtBooks(), dt.bid, picked)}
      </section>
      ${roundBox}`;
    renderChrome();
  }

  // Both calendar dates side by side when the book gives both.
  const dtDates = (e) => `<div class="dt-dates${e.cal ? " two" : ""}">
      <div class="dt-date"><span class="dt-dl">English date</span><span class="dt-dv">${esc(e.d)}</span></div>
      ${e.cal ? `<div class="dt-date"><span class="dt-dl">Indian date</span><span class="dt-dv">${esc(e.cal)}</span></div>` : ""}
    </div>`;
  const dtTop = (label, i, n) => `<div class="mp-top"><span class="eyebrow-s">When Was That? &middot; ${label}<span class="mp-book">${esc(book(dt.bid).title)}</span></span>
      <span class="mp-count">${i} / ${n}</span></div>
      <div class="dt-bar" aria-hidden="true"><span style="width:${Math.round(100 * i / n)}%"></span></div>`;
  const dtCh = (e) => `<p class="dt-ch">Chapter ${e.n}: ${esc(e.title)}</p>`;

  function dtShowLearn() {
    dt.phase = "learn";
    const e = dt.cards[dt.i], n = dt.cards.length, last = dt.i === n - 1;
    $("gamesBody").innerHTML = `${dtTop("Learn the dates", dt.i + 1, n)}
      <section class="card dt-card dt-learn ${dt.dir < 0 ? "in-left" : "in-right"}" aria-live="polite">
        ${dtCh(e)}
        <p class="dt-p">${esc(e.p)}</p>
        ${dtDates(e)}
        <p class="dt-what">${esc(e.line)}</p>
      </section>
      <div class="dt-nav">
        <button type="button" class="ghost" data-dt="prev"${dt.i ? "" : " disabled"}>&larr; Back</button>
        <button type="button" class="go" data-dt="${last ? "recall" : "next"}">${last ? "Cover the dates &rarr;" : "Next &rarr;"}</button>
      </div>
      ${last ? "" : `<button type="button" class="linkbtn dt-skip" data-dt="recall">I know these, cover the dates now</button>`}`;
    window.scrollTo(0, 0);
  }
  function dtStartRecall(list, pass) {
    dt.deck = dtShuffle(list); dt.i = 0; dt.again = []; dt.got = 0; dt.pass = pass;
    dtShowRecall();
  }
  function dtShowRecall() {
    dt.phase = "recall";
    const e = dt.deck[dt.i], n = dt.deck.length;
    $("gamesBody").innerHTML = `${dtTop(dt.pass > 1 ? "Review tricky dates" : "Cover and recall", dt.i + 1, n)}
      <div class="dt-flip" id="dtFlip">
        <div class="dt-flip-inner">
          <section class="card dt-card dt-face dt-front">
            ${dtCh(e)}
            <p class="dt-p">${esc(e.p)}</p>
            <p class="dt-say">When did this happen? Say the date to yourself${e.cal ? " (both dates if you can)" : ""}, then reveal it.</p>
            <button type="button" class="go" data-dt="reveal">Reveal date</button>
          </section>
          <section class="card dt-card dt-face dt-back" aria-hidden="true">
            ${dtCh(e)}
            <p class="dt-p">${esc(e.p)}</p>
            ${dtDates(e)}
            <p class="dt-what">${esc(e.line)}</p>
            <div class="dt-nav">
              <button type="button" class="ghost" data-dt="again" tabindex="-1">Practise again</button>
              <button type="button" class="go" data-dt="got" tabindex="-1">Got it</button>
            </div>
          </section>
        </div>
      </div>`;
    window.scrollTo(0, 0);
  }
  function dtReveal() {
    const f = $("dtFlip"); if (!f || f.classList.contains("flipped")) return;
    f.classList.add("flipped");
    f.querySelector(".dt-front").setAttribute("aria-hidden", "true");
    const back = f.querySelector(".dt-back"); back.removeAttribute("aria-hidden");
    back.querySelectorAll("button").forEach((x) => x.removeAttribute("tabindex"));
    const g = back.querySelector('[data-dt="got"]'); if (g) g.focus({ preventScroll: true });
  }
  function dtMark(got) {
    const e = dt.deck[dt.i];
    if (got) dt.got++; else dt.again.push(e);
    fmNote(got, { kind: "date", src: "dt", bid: dt.bid, cid: e.cid, ref: e.d + "|" + e.p, prompt: `When did this happen? ${e.p}`, answer: got ? "Got it" : "You chose Practise again",
      correct: `${e.d}${e.cal ? " (" + e.cal + ")" : ""}. ${e.line}`, fb: [], status: "wrong" });
    dt.i++;
    if (dt.i < dt.deck.length) dtShowRecall(); else dtShowDone();
  }
  function dtShowDone() {
    dt.phase = "done";
    const n = dt.deck.length, a = dt.again.length;
    $("gamesBody").innerHTML = `<section class="card mp-done dt-done">
        <h2>${a ? "Round complete" : "🎉 You recalled every date!"}</h2>
        <p class="row-sub">${dt.pass > 1 ? "Review: " : ""}Got it: ${dt.got} of ${n}${a ? ` &middot; Practise again: ${a}` : ""}</p>
        ${a ? `<p class="mp-grp">Tricky dates</p><ul class="kdates">${dt.again.map((e) => `<li><p class="kd-date">${esc(e.d)}${e.cal ? ` <span class="kd-cal">(${esc(e.cal)})</span>` : ""}</p><p class="kd-line"><strong>${esc(e.p)}.</strong> Chapter ${e.n}</p></li>`).join("")}</ul>
          <button type="button" class="go" data-dt="review">Review tricky dates (${a})</button>` : ""}
        <button type="button" class="${a ? "ghost" : "go"}" data-dt="relearn">Learn these dates again</button>
        <button type="button" class="ghost" data-dt="setup">Choose other chapters</button>
      </section>`;
    fmDoneHook();
    window.scrollTo(0, 0);
  }
  function dtStart() {
    const b = book(dt.bid), r = dtRanges(b).find((x) => x.id === dt.round);
    dt.cards = r ? dtCardsFor(b, r) : [];
    if (!dt.cards.length) return;
    dt.i = 0; dt.dir = 1; dtShowLearn();
  }
  $("gamesBody").addEventListener("change", (e) => {
    if (e.target.name === "dtBook") { dt.bid = e.target.value; dt.picked = true; dt.fade = true; dt.round = null; dtShowSetup(); }
    if (e.target.name === "dtRound") { dt.round = e.target.value; const keep = window.scrollY; dtShowSetup(); window.scrollTo(0, keep); }
  });
  $("gamesBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-dt]");
    if (!t) return;
    const a = t.dataset.dt;
    if (a === "relearn" && dt.cards.length) { dt.i = 0; dt.dir = 1; dtShowLearn(); }
    else if (a === "start" || a === "relearn") dtStart();
    else if (a === "next") { dt.i++; dt.dir = 1; dtShowLearn(); }
    else if (a === "prev") { if (dt.i) { dt.i--; dt.dir = -1; dtShowLearn(); } }
    else if (a === "recall") dtStartRecall(dt.cards, 1);
    else if (a === "reveal") dtReveal();
    else if (a === "got") dtMark(true);
    else if (a === "again") dtMark(false);
    else if (a === "review") dtStartRecall(dt.again, dt.pass + 1);
    else if (a === "setup") dtShowSetup();
  });
  // Keyboard: arrows move through the learn cards; space/enter reveals.
  document.addEventListener("keydown", (e) => {
    if (view !== "games" || mp.screen !== "dt" || /input|textarea|select/i.test(e.target.tagName)) return;
    if (dt.phase === "learn" && e.key === "ArrowRight") { e.preventDefault(); const nb = document.querySelector('[data-dt="next"],[data-dt="recall"]'); if (nb) nb.click(); }
    if (dt.phase === "learn" && e.key === "ArrowLeft" && dt.i) { e.preventDefault(); dt.i--; dt.dir = -1; dtShowLearn(); }
  });

  /* ---------- Who Said It?: work out who said a quote, to whom and when ----------
     Quotes come from content/<book>-quotes.js (spoken words inside quotation marks in the book, copied exactly).
     Easy: pick the speaker and listener from three names each. Medium: one shared pool of names for both.
     Hard: type both names, then describe what was happening. One point per correct part.
     Nothing is saved, so Firebase is not involved. */
  const WS_ROUND = 10;
  const ws = { bid: null, picked: false, fade: false, mode: null, set: null, from: 1, to: 1, diff: null, phase: "setup",
    round: [], i: 0, ans: null, active: "s", score: 0, max: 0, results: [], drag: null, suppress: false };
  const wsPeople = () => window.SSP_PEOPLE || {};
  const wsName = (id) => (wsPeople()[id] || {}).n || id;
  const wsQuotes = (bid) => {
    const b = book(bid), Q = (window.SSP_QUOTES || {})[bid] || [];
    if (!b) return [];
    const byId = {}; chaptersOf(b).forEach((c) => { byId[c.id] = c; });
    return Q.filter((q) => byId[q.c]).map((q, k) => ({ ...q, n: byId[q.c].n, title: byId[q.c].title, key: bid + ":" + k }));
  };
  const wsBooks = () => books().filter((b) => wsQuotes(b.id).length);
  const wsDiffs = [
    { id: "easy", title: "Easy", sub: "Choose the speaker and the listener from three names each." },
    { id: "medium", title: "Medium", sub: "One shared set of names for both questions, with names from the same chapters." },
    { id: "hard", title: "Hard", sub: "Type both names from memory, then say what was happening." }
  ];
  function wsSets(b, size) {
    const last = chaptersOf(b).length, out = [];
    for (let f = 1; f <= last; f += size) { const t = Math.min(last, f + size - 1); out.push({ id: size + ":" + f, from: f, to: t, label: f === t ? `Chapter ${f}` : `Chapters ${f}&ndash;${t}` }); }
    return out;
  }
  function wsRange(b) {
    const last = chaptersOf(b).length;
    if (ws.mode === "all") return { from: 1, to: last };
    if (ws.mode === "custom") return { from: Math.min(ws.from, ws.to), to: Math.max(ws.from, ws.to) };
    if (ws.mode === "10") { const s = wsSets(b, 10).find((x) => x.id === ws.set); return s ? { from: s.from, to: s.to } : null; }
    return null;
  }
  const wsIn = (b, r) => r ? wsQuotes(b.id).filter((q) => q.n >= r.from && q.n <= r.to) : [];

  function wsShowSetup() {
    mp.from = "games"; mp.screen = "ws"; ws.phase = "setup";
    const bs = playable(wsBooks());
    if (!bs.find((b) => b.id === ws.bid)) { ws.bid = (bs[0] || {}).id; if (bs.length > 1) ws.picked = false; }
    const picked = bs.length === 1 || ws.picked;
    const b = book(ws.bid);
    const fade = ws.fade; ws.fade = false;
    let boxes = "";
    if (picked && b) {
      const chs = chaptersOf(b), last = chs.length;
      const count = (r) => wsIn(b, r).length;
      const radio = (name, val, on, title, sub, ok = true) => `<label class="opt${ok ? "" : " off"}"><input type="radio" name="${name}" value="${val}"${on && ok ? " checked" : ""}${ok ? "" : " disabled"}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ""}</span></label>`;
      const qs = (n) => n ? `${n} quote${n === 1 ? "" : "s"}` : "No quotes";
      // Whole book, a 10-chapter range, or the player's own range.
      const sets = `<p class="mp-grp">Or a chapter range</p><div class="opts compact ws-sets">${wsSets(b, 10).filter((x) => count(x) > 0).map((x) => radio("wsSet", x.id, ws.mode === "10" && ws.set === x.id, x.label, qs(count(x)))).join("")}
          ${radio("wsMode", "custom", ws.mode === "custom", "Your own range", "Pick any chapters")}</div>`;
      const qch = chs.filter((c) => wsQuotes(b.id).some((q) => q.c === c.id));
      const sel = (id, v) => `<select id="${id}">${qch.map((c) => `<option value="${c.n}"${c.n === v ? " selected" : ""}>${c.n}. ${esc(c.title)}</option>`).join("")}</select>`;
      const custom = ws.mode === "custom" ? `<div class="ws-custom"><label class="lbl" for="wsFrom">From chapter</label>${sel("wsFrom", ws.from)}<label class="lbl" for="wsTo">To chapter</label>${sel("wsTo", ws.to)}</div>` : "";
      const r = wsRange(b), n = count(r), len = Math.min(WS_ROUND, n);
      const ready = r && n > 0 && ws.diff;
      boxes = `<section class="card mp-chbox${fade ? " fadein" : ""}">
        <h2>Choose chapters</h2>
        <div class="opts compact">
          ${radio("wsMode", "all", ws.mode === "all", `All chapters (1&ndash;${last})`, qs(count({ from: 1, to: last })))}
        </div>
        ${sets}
        ${custom}
        ${r && ws.mode === "custom" ? `<p class="row-sub ws-count">${r.from === r.to ? `Chapter ${r.from}` : `Chapters ${r.from}&ndash;${r.to}`}: ${qs(n)}</p>` : ""}
      </section>
      <section class="card mp-chbox${fade ? " fadein" : ""}">
        <h2>Choose a difficulty</h2>
        <div class="opts compact">${wsDiffs.map((d) => radio("wsDiff", d.id, ws.diff === d.id, d.title, d.sub)).join("")}</div>
        ${r && n > 0 && n < WS_ROUND ? `<p class="row-sub dt-few">These chapters have ${n} quote${n === 1 ? "" : "s"}, so this will be a short round.</p>` : ""}
        <button type="button" class="go mp-start" data-ws="start"${ready ? "" : " disabled"}>${ready ? `Start ${len} quote${len === 1 ? "" : "s"} &rarr;` : !r ? "Choose chapters to start" : !n ? "No quotes in these chapters" : "Choose a difficulty to start"}</button>
      </section>`;
    }
    $("gamesBody").innerHTML = `
      <p class="eyebrow">Games</p>
      <h1>Who Said It?</h1>
      <p class="lede mp-gdesc">Read a quote from the book and work out who said it, who they said it to and, on Hard, what was happening at the time.</p>
      <section class="card mp-bookbox">
        <h2>${books().length > 1 ? "Choose a book" : "Book"}</h2>
        ${gameBookOpts("wsBook", wsBooks(), ws.bid, picked)}
      </section>
      ${boxes}`;
    renderChrome();
  }

  // People who could plausibly be confused: names from the same chapter first, then the chosen chapters, then the book.
  const wsMembers = (id) => { const p = wsPeople()[id]; return [id, ...((p && p.m) || [])]; };
  const wsClash = (a, b) => { const A = wsMembers(a), B = wsMembers(b); return A.some((x) => B.includes(x)); };
  function wsDistractors(q, avoid, k) {
    const out = [], pick = (list) => { for (const id of dtShuffle(list)) { if (out.length >= k) return; if (!out.includes(id) && !avoid.some((a) => wsClash(a, id))) out.push(id); } };
    const ids = (qs) => [...new Set(qs.flatMap((x) => [x.s, x.l]))];
    const all = wsQuotes(ws.bid);
    pick(ids(all.filter((x) => x.c === q.c)));
    pick(ids(ws.pool || []));
    pick(ids(all.filter((x) => Math.abs(x.n - q.n) <= 5)));
    pick(ids(all));
    return out;
  }
  function wsSetupQuote() {
    const q = ws.round[ws.i];
    ws.ans = { s: "", l: "", w: "", done: false };
    ws.active = "s";
    if (ws.diff === "easy") {
      ws.optS = dtShuffle([q.s, ...wsDistractors(q, [q.s], 2)]);
      // The speaker is a fair wrong answer for "who did they say it to?", and the other way round.
      ws.optL = dtShuffle([q.l, ...wsDistractors(q, [q.l], 2)]);
    } else if (ws.diff === "medium") {
      ws.optP = dtShuffle([q.s, q.l, ...wsDistractors(q, [q.s, q.l], 4)]);
    }
  }
  const wsTop = () => { const n = ws.round.length, d = wsDiffs.find((x) => x.id === ws.diff); return `<div class="mp-top"><span class="eyebrow-s">Who Said It? &middot; ${d.title}<span class="mp-book">${esc(book(ws.bid).title)}</span></span>
      <span class="mp-count">${ws.i + 1} / ${n}</span></div>
      <div class="dt-bar" aria-hidden="true"><span style="width:${Math.round(100 * (ws.i + (ws.ans && ws.ans.done ? 1 : 0)) / n)}%"></span></div>`; };
  function wsShowQuote() {
    ws.phase = "play";
    const q = ws.round[ws.i];
    $("gamesBody").innerHTML = `${wsTop()}
      <p class="ws-ch" id="wsCh">Chapter ${q.n} &middot; ${esc(q.title)}</p>
      <section class="card ws-card">
        <blockquote class="ws-quote"><p>&ldquo;${esc(q.q.replace(/[,]$/, ""))}&rdquo;</p></blockquote>
        <div id="wsAns"></div>
      </section>`;
    wsRenderAns();
    window.scrollTo(0, 0);
  }
  const wsSlot = (part, label) => {
    const v = ws.ans[part], on = ws.diff === "medium" && ws.active === part && !ws.ans.done;
    return `<div class="ws-q"><p class="ws-qlabel" id="wsLab-${part}">${label}</p>
      <button type="button" class="ws-slot${v ? " filled" : ""}${on ? " active" : ""}" data-ws="slot" data-part="${part}" aria-labelledby="wsLab-${part}"${ws.ans.done ? " disabled" : ""}>
        ${v ? `<span class="ws-chip in">${esc(wsName(v))}</span><span class="ws-clear" aria-label="Clear">&times;</span>` : `<span class="ws-ph">${ws.diff === "medium" ? (on ? "Tap or drag a name here" : "Tap here, then pick a name") : "Tap or drag a name here"}</span>`}
      </button></div>`;
  };
  const wsChips = (ids, part) => `<div class="ws-chips" role="group">${ids.map((id) => {
      const used = ws.ans.s === id || ws.ans.l === id;
      return `<button type="button" class="ws-chip${used ? " used" : ""}" data-ws="chip" data-id="${esc(id)}"${part ? ` data-part="${part}"` : ""}${used ? ' aria-pressed="true"' : ""}>${esc(wsName(id))}</button>`; }).join("")}</div>`;
  function wsRenderAns() {
    const q = ws.round[ws.i], a = ws.ans, box = $("wsAns");
    if (!box) return;
    if (a.done) return wsRenderFeedback();
    let body = "";
    if (ws.diff === "easy") {
      body = `<div class="ws-easy">${wsSlot("s", "Who said it?")}${wsChips(ws.optS, "s")}</div>
        <div class="ws-easy">${wsSlot("l", "Who did they say it to?")}${wsChips(ws.optL, "l")}</div>`;
    } else if (ws.diff === "medium") {
      body = `<div class="ws-slots">${wsSlot("s", "Who said it?")}${wsSlot("l", "Who did they say it to?")}</div>
        <p class="ws-poolnote">Names</p>${wsChips(ws.optP, "")}`;
    } else {
      body = `<label class="lbl" for="wsS">Who said it?</label><input id="wsS" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(a.s)}">
        <label class="lbl" for="wsL">Who did they say it to?</label><input id="wsL" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(a.l)}">
        <label class="lbl" for="wsW">When did they say it?</label>
        <textarea id="wsW" rows="3" placeholder="What was happening in the prasang?">${esc(a.w)}</textarea>`;
    }
    const ok = a.s && a.l && (ws.diff !== "hard" || a.w.trim());
    box.innerHTML = `${body}<button type="button" class="go ws-check" data-ws="check"${ok ? "" : " disabled"}>Check answer</button>`;
  }
  function wsPlace(part, id) {
    const a = ws.ans; if (a.done) return;
    if (ws.diff === "medium") { if (a.s === id) a.s = ""; if (a.l === id) a.l = ""; }
    a[part] = id;
    if (ws.diff === "medium") ws.active = !a.s ? "s" : !a.l ? "l" : part;
    wsRenderAns();
  }
  function wsTap(chip) {
    const id = chip.dataset.id;
    if (ws.diff === "easy") return wsPlace(chip.dataset.part, id);
    const a = ws.ans;
    if (a.s === id || a.l === id) { if (a.s === id) a.s = ""; if (a.l === id) a.l = ""; ws.active = !a.s ? "s" : "l"; return wsRenderAns(); }
    wsPlace(!a[ws.active] ? ws.active : !a.s ? "s" : !a.l ? "l" : ws.active, id);
  }
  function wsCheck() {
    const q = ws.round[ws.i], a = ws.ans, M = window.SSPMarking, P = wsPeople();
    const nameOk = (val, id) => ws.diff === "hard" ? !!(M && M.nameMatch(val, [P[id].n, ...(P[id].a || [])])) : val === id;
    const r = { q, s: nameOk(a.s, q.s), l: nameOk(a.l, q.l), w: ws.diff === "hard" ? !!(M && M.covers(a.w, q.k || [])) : null, ans: { ...a } };
    r.pts = (r.s ? 1 : 0) + (r.l ? 1 : 0) + (r.w ? 1 : 0);
    r.max = ws.diff === "hard" ? 3 : 2;
    ws.score += r.pts; ws.max += r.max;
    ws.results.push(r);
    a.done = true; a.res = r;
    const wsAnsText = `Who: ${(ws.diff === "hard" ? a.s : wsName(a.s)) || "-"} \u00b7 To whom: ${(ws.diff === "hard" ? a.l : wsName(a.l)) || "-"}${ws.diff === "hard" ? ` \u00b7 When: ${a.w || "-"}` : ""}`;
    fmNote(r.pts === r.max, { kind: "quote", src: "ws", bid: ws.bid, cid: q.c, ref: q.q, prompt: "\u201c" + q.q.replace(/[,]$/, "") + "\u201d", answer: wsAnsText,
      correct: `${wsName(q.s)} to ${wsName(q.l)}. ${q.w}`, fb: [`${r.s ? "\u2713" : "\u2717"} Who: ${wsName(q.s)}`, `${r.l ? "\u2713" : "\u2717"} To whom: ${wsName(q.l)}`, ws.diff === "hard" ? `${r.w ? "\u2713" : "\u2717"} When` : ""],
      status: r.pts ? "partly" : "wrong" });
    $("gamesBody").querySelector(".dt-bar span").style.width = Math.round(100 * (ws.i + 1) / ws.round.length) + "%";
    wsRenderFeedback();
  }
  function wsRenderFeedback() {
    const r = ws.ans.res, q = r.q, last = ws.i === ws.round.length - 1;
    const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', cross = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const yours = (part) => ws.diff === "hard" ? r.ans[part] : wsName(r.ans[part]);
    const row = (ok, label, right, mine) => `<li class="ws-fb ${ok ? "ok" : "no"}"><span class="ws-ic">${ok ? tick : cross}</span><span><span class="ws-fbl">${label}</span>
        <span class="ws-fbv">${esc(right)}</span>${ok ? "" : `<span class="ws-mine">You said: ${esc(mine)}</span>`}</span></li>`;
    $("wsAns").innerHTML = `<div class="ws-result" aria-live="polite">
        <p class="ws-pts">${r.pts} / ${r.max} point${r.max === 1 ? "" : "s"}</p>
        <ul class="ws-fblist">
          ${row(r.s, "Who said it", wsName(q.s), yours("s"))}
          ${row(r.l, "Who they said it to", wsName(q.l), yours("l"))}
          ${ws.diff === "hard" ? `<li class="ws-fb ${r.w ? "ok" : "no"}"><span class="ws-ic">${r.w ? tick : cross}</span><span><span class="ws-fbl">When they said it</span>
            ${r.w ? "" : `<span class="ws-mine">You said: ${esc(r.ans.w)}</span>`}</span></li>` : ""}
        </ul>
        <div class="ws-what"><p class="ws-fbl">What was happening</p><p>${esc(q.w)}</p></div>
        <button type="button" class="go" data-ws="next">${last ? "See your score &rarr;" : "Next quote &rarr;"}</button>
      </div>`;
    const nb = $("wsAns").querySelector('[data-ws="next"]'); if (nb) nb.focus({ preventScroll: true });
    flashFeedback($("wsAns"));
  }
  function wsShowDone() {
    ws.phase = "done";
    const miss = ws.results.filter((r) => r.pts < r.max);
    $("gamesBody").innerHTML = `<section class="card mp-done ws-done">
        <h2>${miss.length ? "Round complete" : "🎉 Every part right!"}</h2>
        <p class="ws-final">${ws.score} <span>/ ${ws.max} points</span></p>
        ${miss.length ? `<p class="mp-grp">Quotes where you missed a part</p>
          <ul class="ws-misslist">${miss.map((r) => `<li><p class="ws-mq">&ldquo;${esc(r.q.q.replace(/[,]$/, ""))}&rdquo;</p>
            <p class="row-sub">Chapter ${r.q.n} &middot; ${esc(wsName(r.q.s))} to ${esc(wsName(r.q.l))}</p></li>`).join("")}</ul>
          <button type="button" class="go" data-ws="retry">Retry these quotes (${miss.length})</button>` : ""}
        <button type="button" class="${miss.length ? "ghost" : "go"}" data-ws="again">Play a new round</button>
        <button type="button" class="ghost" data-ws="setup">Choose other chapters</button>
      </section>`;
    fmDoneHook();
    window.scrollTo(0, 0);
  }
  function wsBegin(list) {
    ws.round = list; ws.i = 0; ws.score = 0; ws.max = 0; ws.results = [];
    wsSetupQuote(); wsShowQuote();
  }
  function wsStart() {
    const b = book(ws.bid), r = wsRange(b);
    ws.pool = wsIn(b, r);
    if (!ws.pool.length || !ws.diff) return;
    wsBegin(dtShuffle(ws.pool).slice(0, WS_ROUND));
  }
  $("gamesBody").addEventListener("change", (e) => {
    if (mp.screen !== "ws") return;
    const t = e.target, keep = window.scrollY;
    if (t.name === "wsBook") { ws.bid = t.value; ws.picked = true; ws.fade = true; ws.mode = null; ws.set = null; return wsShowSetup(); }
    if (t.name === "wsMode") { ws.mode = t.value; ws.set = null; if (t.value === "custom") { const ns = [...new Set(wsQuotes(ws.bid).map((q) => q.n))]; ws.from = Math.min(...ns); ws.to = Math.max(...ns); } }
    else if (t.name === "wsSet") { ws.mode = "10"; ws.set = t.value; }
    else if (t.name === "wsDiff") ws.diff = t.value;
    else if (t.id === "wsFrom") ws.from = +t.value;
    else if (t.id === "wsTo") ws.to = +t.value;
    else return;
    wsShowSetup(); window.scrollTo(0, keep);
    const f = t.id && $(t.id); if (f) f.focus({ preventScroll: true });
  });
  $("gamesBody").addEventListener("input", (e) => {
    if (mp.screen !== "ws" || ws.phase !== "play" || !ws.ans || ws.ans.done) return;
    const m = { wsS: "s", wsL: "l", wsW: "w" }[e.target.id];
    if (!m) return;
    ws.ans[m] = e.target.value;
    const ok = ws.ans.s.trim() && ws.ans.l.trim() && ws.ans.w.trim();
    const btn = $("wsAns").querySelector('[data-ws="check"]'); if (btn) btn.disabled = !ok;
  });
  $("gamesBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-ws]");
    if (!t || mp.screen !== "ws") return;
    if (ws.suppress) { ws.suppress = false; return; }
    const a = t.dataset.ws;
    if (a === "start") wsStart();
    else if (a === "chip") wsTap(t);
    else if (a === "slot") {
      const p = t.dataset.part;
      if (ws.ans[p]) { ws.ans[p] = ""; ws.active = p; wsRenderAns(); }
      else if (ws.diff === "medium") { ws.active = p; wsRenderAns(); }
    }
    else if (a === "check") {
      if (ws.diff === "hard") { ws.ans.s = $("wsS").value.trim(); ws.ans.l = $("wsL").value.trim(); ws.ans.w = $("wsW").value.trim(); }
      wsCheck();
    }
    else if (a === "next") { ws.i++; if (ws.i < ws.round.length) { wsSetupQuote(); wsShowQuote(); } else wsShowDone(); }
    else if (a === "retry") wsBegin(dtShuffle(ws.results.filter((r) => r.pts < r.max).map((r) => r.q)));
    else if (a === "again") wsStart();
    else if (a === "setup") wsShowSetup();
  });
  /* Drag a name into a slot (mouse, pen or touch). A short press without moving is a tap. */
  $("gamesBody").addEventListener("pointerdown", (e) => {
    const chip = e.target.closest('.ws-chip[data-ws="chip"]');
    if (!chip || mp.screen !== "ws" || !ws.ans || ws.ans.done || e.button > 0) return;
    ws.drag = { chip, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
  });
  document.addEventListener("pointermove", (e) => {
    const d = ws.drag; if (!d || e.pointerId !== d.id) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      const r = d.chip.getBoundingClientRect();
      d.ghost = d.chip.cloneNode(true); d.ghost.classList.add("ws-ghost"); d.ghost.removeAttribute("data-ws");
      d.ghost.style.width = r.width + "px"; d.dx = e.clientX - r.left; d.dy = e.clientY - r.top;
      document.body.appendChild(d.ghost); d.chip.classList.add("dragging");
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX - d.dx}px, ${e.clientY - d.dy}px)`;
    const over = document.elementFromPoint(e.clientX, e.clientY);
    document.querySelectorAll(".ws-slot.over").forEach((s) => s.classList.remove("over"));
    const slot = over && over.closest(".ws-slot");
    if (slot && (ws.diff !== "easy" || slot.dataset.part === d.chip.dataset.part)) slot.classList.add("over");
  }, { passive: false });
  function wsEndDrag(e) {
    const d = ws.drag; if (!d || e.pointerId !== d.id) return;
    ws.drag = null;
    if (!d.ghost) return;   // no movement: the click handler treats it as a tap
    d.ghost.remove(); d.chip.classList.remove("dragging");
    ws.suppress = true; setTimeout(() => { ws.suppress = false; }, 0);
    const over = e.type === "pointerup" && document.elementFromPoint(e.clientX, e.clientY);
    const slot = over && over.closest(".ws-slot");
    document.querySelectorAll(".ws-slot.over").forEach((s) => s.classList.remove("over"));
    if (slot && (ws.diff !== "easy" || slot.dataset.part === d.chip.dataset.part)) wsPlace(slot.dataset.part, d.chip.dataset.id);
  }
  document.addEventListener("pointerup", wsEndDrag);
  document.addEventListener("pointercancel", wsEndDrag);

  /* ---------- Quick Recall: short questions answered in a word, phrase or one sentence ----------
     Questions and model answers come from content/<book>-recall.js (from the book's text).
     Marking is by meaning, in the browser (SSPMarking.covers): each question lists the parts an answer needs,
     with accepted wordings, and known mix-ups with the book's correction. Nothing is saved, so Firebase is not involved. */
  const QR_ROUND = 8;
  const qr = { bid: null, picked: false, fade: false, set: null, phase: "setup", round: [], i: 0, results: [], pool: [], ans: null };
  const qrQuestions = (bid) => {
    const b = book(bid), Q = (window.SSP_RECALL || {})[bid] || [];
    if (!b) return [];
    const byId = {}; chaptersOf(b).forEach((c) => { byId[c.id] = c; });
    return Q.filter((q) => byId[q.c]).map((q, k) => ({ ...q, n: byId[q.c].n, title: byId[q.c].title, key: bid + ":" + k }));
  };
  const qrBooks = () => books().filter((b) => qrQuestions(b.id).length);
  function qrMark(text, q) {
    const M = window.SSPMarking, t = (text || "").trim();
    if (!t || !M) return { status: "skip", missed: q.p.map((p) => p.l), mix: [] };
    const has = (k) => M.covers(t, [k]);
    const missed = q.p.filter((p) => !has(p.k)).map((p) => p.l);
    const mix = (q.w || []).filter((w) => has(w.k)).map((w) => w.s);
    const got = q.p.length - missed.length;
    const status = !missed.length && !mix.length ? "ok" : got ? "part" : "no";
    return { status, missed, mix, got };
  }
  function qrShowSetup() {
    mp.from = "games"; mp.screen = "qr"; qr.phase = "setup";
    const bs = playable(qrBooks());
    if (!bs.find((b) => b.id === qr.bid)) { qr.bid = (bs[0] || {}).id; if (bs.length > 1) qr.picked = false; }
    const picked = bs.length === 1 || qr.picked;
    const b = book(qr.bid);
    const fade = qr.fade; qr.fade = false;
    let boxes = "";
    if (picked && b) {
      const read = readMap(b), fin = statusOf(b) === "finished";
      const sets = wsSets(b, 10).map((s) => {
        const n = qrQuestions(b.id).filter((q) => q.n >= s.from && q.n <= s.to).length;
        const nr = chaptersOf(b).filter((c) => c.n >= s.from && c.n <= s.to && (fin || read[c.id])).length;
        return { ...s, n, nr };
      });
      const cur = sets.find((s) => s.id === qr.set);
      const len = cur ? Math.min(QR_ROUND, cur.n) : 0;
      boxes = `<section class="card mp-chbox${fade ? " fadein" : ""}">
        <h2>Choose chapters</h2>
        <div class="opts compact ws-sets qr-sets">${sets.filter((s) => s.n).map((s) => `<label class="opt${s.n ? "" : " off"}"><input type="radio" name="qrSet" value="${s.id}"${s.id === qr.set && s.n ? " checked" : ""}${s.n ? "" : " disabled"}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${s.label}</span><span class="row-sub">${s.n ? `${s.n} questions` : "No questions yet"}${s.nr ? `<br>${s.nr} read` : ""}</span></span></label>`).join("")}</div>
        ${cur && cur.n < QR_ROUND ? `<p class="row-sub dt-few">These chapters have ${cur.n} question${cur.n === 1 ? "" : "s"}, so this will be a short round.</p>` : ""}
        <button type="button" class="go mp-start" data-qr="start"${cur ? "" : " disabled"}>${cur ? `Start ${len} question${len === 1 ? "" : "s"} &rarr;` : "Choose chapters to start"}</button>
      </section>`;
    }
    $("gamesBody").innerHTML = `
      <p class="eyebrow">Games</p>
      <h1>Quick Recall</h1>
      <p class="lede mp-gdesc">Answer short questions about the chapters in a word, a phrase or one sentence. Your own words are fine, and small spelling slips are forgiven. There is no timer.</p>
      <section class="card mp-bookbox">
        <h2>${books().length > 1 ? "Choose a book" : "Book"}</h2>
        ${gameBookOpts("qrBook", qrBooks(), qr.bid, picked)}
      </section>
      ${boxes}`;
    renderChrome();
  }
  function qrShowQuestion() {
    qr.phase = "play"; qr.ans = null;
    const q = qr.round[qr.i], n = qr.round.length;
    $("gamesBody").innerHTML = `<div class="mp-top"><span class="eyebrow-s">Quick Recall<span class="mp-book">${esc(book(qr.bid).title)}</span></span>
        <span class="mp-count">${qr.i + 1} / ${n}</span></div>
      <div class="dt-bar" aria-hidden="true"><span style="width:${Math.round(100 * qr.i / n)}%"></span></div>
      <p class="ws-ch qr-ch">Chapter ${q.n} &middot; ${esc(q.title)}</p>
      <section class="card qr-card">
        <h2 class="qr-q" id="qrQ">${esc(q.q)}</h2>
        <div id="qrAns">
          <label class="sr-only" for="qrIn">Your answer</label>
          <textarea id="qrIn" class="qr-in" rows="2" maxlength="300" placeholder="Type your answer" autocomplete="off" autocapitalize="sentences" spellcheck="false" aria-labelledby="qrQ"></textarea>
          <div class="qr-btns">
            <button type="button" class="go" data-qr="check" disabled>Submit</button>
            <button type="button" class="ghost" data-qr="skip">I don&rsquo;t remember</button>
          </div>
        </div>
      </section>`;
    const inp = $("qrIn"); if (inp && window.matchMedia("(hover: hover)").matches) inp.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function qrCheck(skip) {
    const q = qr.round[qr.i], text = skip ? "" : ($("qrIn") || {}).value || "";
    const r = { q, text: text.trim(), ...qrMark(skip ? "" : text, q) };
    qr.results.push(r); qr.ans = r;
    fmNote(r.status === "ok", { kind: q.fk || "recall", src: "qr", bid: qr.bid, cid: q.c, ref: q.q, prompt: q.q, answer: r.text, correct: q.a,
      fb: [r.missed.length && r.status !== "skip" ? "You didn\u2019t mention: " + r.missed.join("; ") : "", ...r.mix], status: r.status === "skip" ? "skipped" : r.status === "part" ? "partly" : "wrong" });
    const bar = $("gamesBody").querySelector(".dt-bar span"); if (bar) bar.style.width = Math.round(100 * (qr.i + 1) / qr.round.length) + "%";
    const last = qr.i === qr.round.length - 1;
    const head = { ok: "Correct", part: "Partly correct", no: "Not quite", skip: "Skipped" }[r.status];
    const ic = r.status === "ok" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
      : r.status === "part" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    const list = (xs) => xs.length === 1 ? esc(xs[0]) : xs.slice(0, -1).map(esc).join(", ") + " and " + esc(xs[xs.length - 1]);
    let why = "";
    if (r.status === "part") why = [r.missed.length ? `<p>You didn&rsquo;t mention: ${list(r.missed)}.</p>` : "", ...r.mix.map((s) => `<p>${esc(s)}</p>`)].join("");
    else if (r.status === "no") why = r.mix.length ? r.mix.map((s) => `<p>${esc(s)}</p>`).join("") : `<p>The answer needed: ${list(r.missed)}.</p>`;
    $("qrAns").innerHTML = `<div class="qr-result" aria-live="polite">
        ${r.text ? `<p class="qr-mine"><span class="ws-fbl">Your answer</span>${esc(r.text)}</p>` : ""}
        <div class="qr-verdict ${r.status}"><span class="ws-ic">${ic}</span><div><p class="qr-vh">${head}</p>${why}</div></div>
        <div class="ws-what qr-model"><p class="ws-fbl">Answer from the book</p><p>${esc(q.a)}</p></div>
        <button type="button" class="go" data-qr="next">${last ? "See your score &rarr;" : "Next question &rarr;"}</button>
      </div>`;
    const nb = $("qrAns").querySelector('[data-qr="next"]'); if (nb) nb.focus({ preventScroll: true });
    flashFeedback($("qrAns"));
  }
  function qrShowDone() {
    qr.phase = "done";
    const R = qr.results, c = (s) => R.filter((r) => r.status === s).length;
    const miss = R.filter((r) => r.status !== "ok");
    const tag = { part: "Partly correct", no: "Not quite", skip: "Skipped" };
    $("gamesBody").innerHTML = `<section class="card mp-done ws-done qr-done">
        <h2>${miss.length ? "Round complete" : "🎉 All correct!"}</h2>
        <p class="ws-final">${c("ok")} <span>/ ${R.length} correct</span></p>
        ${miss.length ? `<p class="row-sub qr-sum">${[c("part") && `${c("part")} partly correct`, c("no") && `${c("no")} not quite`, c("skip") && `${c("skip")} skipped`].filter(Boolean).join(" &middot; ")}</p>
          <p class="mp-grp">Questions to practise</p>
          <ul class="ws-misslist">${miss.map((r) => `<li><p class="ws-mq">${esc(r.q.q)}</p>
            <p class="row-sub">Chapter ${r.q.n} &middot; ${tag[r.status]}</p><p class="qr-ma">${esc(r.q.a)}</p></li>`).join("")}</ul>
          <button type="button" class="go" data-qr="retry">Retry missed questions (${miss.length})</button>` : ""}
        <button type="button" class="${miss.length ? "ghost" : "go"}" data-qr="again">Play a new round</button>
        <button type="button" class="ghost" data-qr="setup">Choose other chapters</button>
      </section>`;
    fmDoneHook();
    window.scrollTo(0, 0);
  }
  function qrBegin(list) { qr.round = list; qr.i = 0; qr.results = []; qrShowQuestion(); }
  function qrStart() {
    const b = book(qr.bid), s = b && wsSets(b, 10).find((x) => x.id === qr.set);
    if (!s) return;
    qr.pool = qrQuestions(b.id).filter((q) => q.n >= s.from && q.n <= s.to);
    if (qr.pool.length) qrBegin(dtShuffle(qr.pool).slice(0, QR_ROUND));
  }
  $("gamesBody").addEventListener("change", (e) => {
    if (mp.screen !== "qr") return;
    const t = e.target, keep = window.scrollY;
    if (t.name === "qrBook") { qr.bid = t.value; qr.picked = true; qr.fade = true; qr.set = null; return qrShowSetup(); }
    if (t.name === "qrSet") { qr.set = t.value; qrShowSetup(); window.scrollTo(0, keep); }
  });
  $("gamesBody").addEventListener("input", (e) => {
    if (mp.screen !== "qr" || e.target.id !== "qrIn") return;
    const b = $("qrAns").querySelector('[data-qr="check"]'); if (b) b.disabled = !e.target.value.trim();
  });
  $("gamesBody").addEventListener("keydown", (e) => {
    if (mp.screen !== "qr" || e.target.id !== "qrIn" || e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault(); if (e.target.value.trim()) qrCheck(false);
  });
  $("gamesBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-qr]");
    if (!t || mp.screen !== "qr") return;
    const a = t.dataset.qr;
    if (a === "start") qrStart();
    else if (a === "check") qrCheck(false);
    else if (a === "skip") qrCheck(true);
    else if (a === "next") { qr.i++; if (qr.i < qr.round.length) qrShowQuestion(); else qrShowDone(); }
    else if (a === "retry") qrBegin(dtShuffle(qr.results.filter((r) => r.status !== "ok").map((r) => r.q)));
    else if (a === "again") qrStart();
    else if (a === "setup") { qrShowSetup(); window.scrollTo(0, 0); }
  });

  /* ---------- Shared helpers for chapter-set games ---------- */
  // Animate elements from where they were to where they are now (FLIP), so reordering slides instead of jumping.
  function flipCapture(root, sel) { const m = new Map(); root.querySelectorAll(sel).forEach((el) => m.set(el.dataset.key, el.getBoundingClientRect())); return m; }
  function flipPlay(root, sel, before) {
    if (!before || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.querySelectorAll(sel).forEach((el) => {
      const a = before.get(el.dataset.key); if (!a) return;
      const b = el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }
  const setTiles = (name, sets, sel, unit) => `<div class="opts compact ws-sets qr-sets">${sets.filter((s) => s.n).map((s) => `<label class="opt${s.n ? "" : " off"}"><input type="radio" name="${name}" value="${s.id}"${s.id === sel && s.n ? " checked" : ""}${s.n ? "" : " disabled"}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${s.label}</span><span class="row-sub">${s.n ? `${s.n} ${unit}${s.n === 1 ? "" : "s"}` : `No ${unit}s yet`}${s.nr ? `<br>${s.nr} read` : ""}</span></span></label>`).join("")}</div>`;
  function chapterSets(b, items) {
    const read = readMap(b), fin = statusOf(b) === "finished";
    return wsSets(b, 10).map((s) => ({ ...s, n: items.filter((q) => q.n >= s.from && q.n <= s.to).length,
      nr: chaptersOf(b).filter((c) => c.n >= s.from && c.n <= s.to && (fin || read[c.id])).length }));
  }
  const withCh = (bid, list) => {
    const b = book(bid); if (!b) return [];
    const byId = {}; chaptersOf(b).forEach((c) => { byId[c.id] = c; });
    return list.filter((q) => byId[q.c]).map((q, k) => ({ ...q, n: byId[q.c].n, title: byId[q.c].title, key: bid + ":" + k }));
  };
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ---------- Spot & Fix: tap the wrong details in a sentence and type the corrections ----------
     Sentences come from content/<book>-spotfix.js. [right|wrong|alt/alt] marks a deliberate swap.
     Nothing is saved, so Firebase is not involved. */
  const SF_ROUND = 8;
  const sf = { bid: null, picked: false, fade: false, set: null, phase: "setup", round: [], i: 0, results: [], pool: [], sel: null, fix: {} };
  const sfItems = (bid) => withCh(bid, (window.SSP_SPOTFIX || {})[bid] || []);
  const sfBooks = () => books().filter((b) => sfItems(b.id).length);
  // Split a sentence into word tokens; a token in a swapped detail carries that detail's index.
  function sfParse(s) {
    const errs = [], toks = [];
    const parts = s.split(/(\[[^\]]+\])/);
    let glue = "";
    parts.forEach((p, pi) => {
      if (!p) return;
      if (p[0] === "[") {
        const [right, wrong, alts] = p.slice(1, -1).split("|");
        const e = { right, wrong, ok: [right, ...((alts || "").split("/").filter(Boolean))], from: toks.length };
        wrong.split(/\s+/).forEach((w, k) => { toks.push({ t: (k === 0 ? glue : "") + w, e: errs.length }); });
        glue = ""; e.to = toks.length - 1; errs.push(e);
      } else {
        const ws = p.split(/(\s+)/);
        ws.forEach((w, k) => {
          if (!w || /^\s+$/.test(w)) return;
          const startsGlued = k === 0 && pi > 0 && toks.length;              // e.g. ’s or . right after a swap
          const endsGlued = k === ws.length - 1 && pi < parts.length - 1 && parts[pi + 1];   // e.g. ‘ right before a swap
          if (startsGlued) toks[toks.length - 1].t += w;
          else if (endsGlued) glue = w;
          else toks.push({ t: w, e: -1 });
        });
      }
    });
    return { toks, errs };
  }
  const sfCore = (t) => t.replace(/^[‘“"'(]+|[’”"').,;:!?]+$/g, "");
  // Selected tokens that sit next to each other count as one selection.
  function sfGroups() {
    const out = []; let cur = null;
    sf.p.toks.forEach((t, i) => { if (sf.sel.has(i)) { if (cur && cur.to === i - 1) { cur.to = i; } else { cur = { from: i, to: i }; out.push(cur); } } else cur = null; });
    out.forEach((g) => { g.key = g.from + "-" + g.to; g.text = sf.p.toks.slice(g.from, g.to + 1).map((t) => sfCore(t.t)).join(" "); });
    return out;
  }
  function sfShowSetup() {
    mp.from = "games"; mp.screen = "sf"; sf.phase = "setup";
    const bs = playable(sfBooks());
    if (!bs.find((b) => b.id === sf.bid)) { sf.bid = (bs[0] || {}).id; if (bs.length > 1) sf.picked = false; }
    const picked = bs.length === 1 || sf.picked, b = book(sf.bid), fade = sf.fade; sf.fade = false;
    let boxes = "";
    if (picked && b) {
      const sets = chapterSets(b, sfItems(b.id)), cur = sets.find((s) => s.id === sf.set), len = cur ? Math.min(SF_ROUND, cur.n) : 0;
      boxes = `<section class="card mp-chbox${fade ? " fadein" : ""}"><h2>Choose chapters</h2>${setTiles("sfSet", sets, sf.set, "sentence")}
        ${cur && cur.n < SF_ROUND ? `<p class="row-sub dt-few">These chapters have ${cur.n} sentence${cur.n === 1 ? "" : "s"}, so this will be a short round.</p>` : ""}
        <button type="button" class="go mp-start" data-sf="start"${cur ? "" : " disabled"}>${cur ? `Start ${len} sentence${len === 1 ? "" : "s"} &rarr;` : "Choose chapters to start"}</button></section>`;
    }
    $("gamesBody").innerHTML = `<p class="eyebrow">Games</p><h1>Spot &amp; Fix</h1>
      <p class="lede mp-gdesc">Each sentence has one or more wrong details. Tap the words that are wrong, then type the correct detail for each one.</p>
      <section class="card mp-bookbox"><h2>${books().length > 1 ? "Choose a book" : "Book"}</h2>${gameBookOpts("sfBook", sfBooks(), sf.bid, picked)}</section>${boxes}`;
    renderChrome();
  }
  function sfShow() {
    sf.phase = "play";
    const q = sf.round[sf.i], n = sf.round.length;
    sf.p = sfParse(q.s); sf.sel = new Set(); sf.fix = {};
    $("gamesBody").innerHTML = `<div class="mp-top"><span class="eyebrow-s">Spot &amp; Fix<span class="mp-book">${esc(book(sf.bid).title)}</span></span><span class="mp-count">${sf.i + 1} / ${n}</span></div>
      <div class="dt-bar" aria-hidden="true"><span style="width:${Math.round(100 * sf.i / n)}%"></span></div>
      <p class="ws-ch qr-ch">Chapter ${q.n} &middot; ${esc(q.title)}</p>
      <section class="card qr-card sf-card g-enter">
        <p class="sf-hint">Tap the wrong words. Tap again to undo.</p>
        <p class="sf-sent" id="sfSent">${sf.p.toks.map((t, i) => `<button type="button" class="sf-w" data-sf="w" data-i="${i}" aria-pressed="false">${esc(t.t)}</button>`).join(" ")}</p>
        <div id="sfFix"></div>
        <button type="button" class="go" data-sf="check" disabled>Check</button>
      </section>`;
    window.scrollTo(0, 0);
  }
  function sfRenderFix() {
    const gs = sfGroups(), box = $("sfFix");
    // Keep what was typed when the selection changes.
    box.querySelectorAll("input[data-g]").forEach((x) => { sf.fix[x.dataset.g] = x.value; });
    const seen = new Set([...box.querySelectorAll("input[data-g]")].map((x) => x.dataset.g));
    box.innerHTML = gs.length ? `<p class="mp-grp">Your corrections</p>${gs.map((g, k) => `<div class="sf-fixrow${seen.has(g.key) ? "" : " g-pop"}"><label class="lbl" for="sfIn${k}"><s>${esc(g.text)}</s> should be:</label>
        <input id="sfIn${k}" class="qr-in sf-in" data-g="${g.key}" autocomplete="off" spellcheck="false" value="${esc(sf.fix[g.key] || "")}" placeholder="Correct detail"></div>`).join("")}` : "";
    const btn = document.querySelector('[data-sf="check"]'); if (btn) btn.disabled = !gs.length;
  }
  function sfCheck() {
    const q = sf.round[sf.i], gs = sfGroups(), M = window.SSPMarking;
    document.querySelectorAll("#sfFix input[data-g]").forEach((x) => { sf.fix[x.dataset.g] = x.value.trim(); });
    const over = (g, e) => g.from <= e.to && g.to >= e.from;
    // Right if it gives the book's detail and does not repeat the wrong one.
    // Times like "4.00 p.m." are compared as "4 pm" so the full stops do not split them.
    const tm = (x) => x.replace(/(\d)\.00\b/g, "$1").replace(/(\d)\.(\d\d)/g, "$1 $2").replace(/\b([ap])\.\s?m\.?/gi, "$1m");
    const good = (txt, e) => { if (!txt || !M) return false; const t = tm(txt), ok = e.ok.map(tm), w = tm(e.wrong);
      return M.covers(t, [ok]) && !(M.covers(t, [[w]]) && !M.covers(w, [ok])); };
    const errs = sf.p.errs.map((e) => {
      const hit = gs.filter((g) => over(g, e)), typed = hit.map((g) => sf.fix[g.key] || "").filter(Boolean);
      const fixed = typed.some((t) => good(t, e));
      return { ...e, status: fixed ? "fixed" : hit.length ? "wrongfix" : "missed", typed: typed.join(", ") };
    });
    const extra = gs.filter((g) => !sf.p.errs.some((e) => over(g, e)));
    const r = { q, errs, extra, ok: errs.every((e) => e.status === "fixed") && !extra.length };
    sf.results.push(r);
    fmNote(r.ok, { kind: "spot", src: "sf", bid: sf.bid, cid: q.c, ref: q.s, prompt: q.s.replace(/\[([^\]|]+)\|([^\]|]+)[^\]]*\]/g, "$2"),
      answer: gs.length ? gs.map((g) => `\u201c${g.text}\u201d \u2192 ${sf.fix[g.key] || "(nothing typed)"}`).join("\n") : "Nothing selected",
      correct: q.s.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1"),
      fb: [...errs.map((e) => `${e.status === "fixed" ? "\u2713 Fixed" : e.status === "wrongfix" ? "\u2717 Spotted, but not the right correction" : "\u2717 Missed"}: ${e.wrong} \u2192 ${e.right}`), ...extra.map((g) => `\u2717 \u201c${g.text}\u201d was already correct`)],
      status: errs.some((e) => e.status === "fixed") ? "partly" : "wrong" });
    const bar = $("gamesBody").querySelector(".dt-bar span"); if (bar) bar.style.width = Math.round(100 * (sf.i + 1) / sf.round.length) + "%";
    // Mark the words in the sentence.
    document.querySelectorAll("#sfSent .sf-w").forEach((b) => { const i = +b.dataset.i, t = sf.p.toks[i]; b.disabled = true;
      b.classList.add(t.e >= 0 ? (errs[t.e].status === "fixed" ? "is-fixed" : "is-wrong") : sf.sel.has(i) ? "is-extra" : "is-plain"); });
    const corrected = q.s.replace(/\[([^\]|]+)\|[^\]]*\]/g, (m, a) => `\u0001${a}\u0002`);
    const fixedN = errs.filter((e) => e.status === "fixed").length, last = sf.i === sf.round.length - 1;
    const card = document.querySelector(".sf-card");
    card.querySelector("#sfFix").remove(); card.querySelector('[data-sf="check"]').remove(); card.querySelector(".sf-hint").remove();
    card.insertAdjacentHTML("beforeend", `<div class="sf-result" aria-live="polite">
      <p class="ws-pts">${fixedN} / ${errs.length} fixed${extra.length ? ` &middot; ${extra.length} selected by mistake` : ""}</p>
      <ul class="ws-fblist sf-list">
        ${errs.map((e, k) => `<li class="ws-fb ${e.status === "fixed" ? "ok" : "no"}" style="--d:${k}"><span class="ws-ic">${e.status === "fixed" ? TICK : CROSS}</span><span>
          <span class="ws-fbl">${e.status === "fixed" ? "Fixed" : e.status === "wrongfix" ? "Spotted, but not the right correction" : "Missed"}</span>
          <span class="ws-fbv"><s>${esc(e.wrong)}</s> &rarr; ${esc(e.right)}</span>${e.status === "wrongfix" ? `<span class="ws-mine">You wrote: ${esc(e.typed || "(nothing)")}</span>` : ""}</span></li>`).join("")}
        ${extra.map((g, k) => `<li class="ws-fb sf-extra" style="--d:${errs.length + k}"><span class="ws-ic">${CROSS}</span><span><span class="ws-fbl">Already correct</span><span class="ws-fbv">&ldquo;${esc(g.text)}&rdquo; was right as it was</span></span></li>`).join("")}
      </ul>
      <div class="ws-what qr-model sf-correct"><p class="ws-fbl">Corrected sentence</p><p>${esc(corrected).replace(/\u0001/g, '<mark class="sf-mark">').replace(/\u0002/g, "</mark>")}</p></div>
      <button type="button" class="go" data-sf="next">${last ? "See your score &rarr;" : "Next sentence &rarr;"}</button></div>`);
    const nb = card.querySelector('[data-sf="next"]'); if (nb) nb.focus({ preventScroll: true });
    flashFeedback(card);
  }
  function sfShowDone() {
    sf.phase = "done";
    const R = sf.results, ok = R.filter((r) => r.ok).length, miss = R.filter((r) => !r.ok);
    const fx = R.reduce((a, r) => a + r.errs.filter((e) => e.status === "fixed").length, 0), tot = R.reduce((a, r) => a + r.errs.length, 0);
    $("gamesBody").innerHTML = `<section class="card mp-done ws-done qr-done g-enter">
      <h2>${miss.length ? "Round complete" : "🎉 Every detail fixed!"}</h2>
      <p class="ws-final">${fx} <span>/ ${tot} details fixed</span></p>
      <p class="row-sub qr-sum">${ok} of ${R.length} sentences fully correct</p>
      ${miss.length ? `<p class="mp-grp">Sentences to practise</p><ul class="ws-misslist">${miss.map((r) => `<li><p class="ws-mq">${esc(r.q.s.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1"))}</p><p class="row-sub">Chapter ${r.q.n} &middot; ${esc(r.q.title)}</p></li>`).join("")}</ul>
        <button type="button" class="go" data-sf="retry">Retry missed sentences (${miss.length})</button>` : ""}
      <button type="button" class="${miss.length ? "ghost" : "go"}" data-sf="again">Play a new round</button>
      <button type="button" class="ghost" data-sf="setup">Choose other chapters</button></section>`;
    fmDoneHook();
    window.scrollTo(0, 0);
  }
  function sfBegin(list) { sf.round = list; sf.i = 0; sf.results = []; sfShow(); }
  function sfStart() {
    const b = book(sf.bid), s = b && wsSets(b, 10).find((x) => x.id === sf.set); if (!s) return;
    sf.pool = sfItems(b.id).filter((q) => q.n >= s.from && q.n <= s.to);
    if (sf.pool.length) sfBegin(dtShuffle(sf.pool).slice(0, SF_ROUND));
  }
  $("gamesBody").addEventListener("change", (e) => {
    if (mp.screen !== "sf") return;
    const t = e.target, keep = window.scrollY;
    if (t.name === "sfBook") { sf.bid = t.value; sf.picked = true; sf.fade = true; sf.set = null; return sfShowSetup(); }
    if (t.name === "sfSet") { sf.set = t.value; sfShowSetup(); window.scrollTo(0, keep); }
  });
  $("gamesBody").addEventListener("keydown", (e) => {
    if (mp.screen !== "sf" || !e.target.matches("#sfFix input") || e.key !== "Enter") return;
    e.preventDefault(); const ins = [...document.querySelectorAll("#sfFix input")], k = ins.indexOf(e.target);
    if (ins[k + 1]) ins[k + 1].focus(); else { const b = document.querySelector('[data-sf="check"]'); if (b && !b.disabled) b.click(); }
  });
  $("gamesBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-sf]");
    if (!t || mp.screen !== "sf") return;
    const a = t.dataset.sf;
    if (a === "w") { const i = +t.dataset.i; if (sf.sel.has(i)) sf.sel.delete(i); else sf.sel.add(i);
      t.classList.toggle("on", sf.sel.has(i)); t.setAttribute("aria-pressed", sf.sel.has(i)); sfRenderFix(); }
    else if (a === "start") sfStart();
    else if (a === "check") sfCheck();
    else if (a === "next") { sf.i++; if (sf.i < sf.round.length) sfShow(); else sfShowDone(); }
    else if (a === "retry") sfBegin(dtShuffle(sf.results.filter((r) => !r.ok).map((r) => r.q)));
    else if (a === "again") sfStart();
    else if (a === "setup") { sfShowSetup(); window.scrollTo(0, 0); }
  });

  /* ---------- Put It in Order: arrange a chapter's events ----------
     Events come from content/<book>-order.js, listed in the order they happen in the book.
     Tap cards to add them in sequence, or drag them; move them up or down, or send them back, before checking.
     Nothing is saved, so Firebase is not involved. */
  const OD_MIN = 4;
  const od = { bid: null, picked: false, fade: false, cid: null, range: null, phase: "setup", ev: [], pool: [], order: [], drag: null, suppress: false, res: null };
  const odEvents = (bid, cid) => (((window.SSP_ORDER || {})[bid] || {})[cid] || []);
  // Events that are step names (e.g. the steps of daily puja) are not statements, so the Mock Test never uses them as tick options.
  const odTickEvents = (bid, cid) => ((((window.SSP_ORDER_STEPS || {})[bid] || []).includes(cid)) ? [] : odEvents(bid, cid));
  const odBooks = () => books().filter((b) => chaptersOf(b).some((c) => odEvents(b.id, c.id).length >= OD_MIN));
  function odShowSetup() {
    mp.from = "games"; mp.screen = "od"; od.phase = "setup";
    const bs = playable(odBooks());
    if (!bs.find((b) => b.id === od.bid)) { od.bid = (bs[0] || {}).id; if (bs.length > 1) od.picked = false; }
    const picked = bs.length === 1 || od.picked, b = book(od.bid), fade = od.fade; od.fade = false;
    let boxes = "";
    if (picked && b) {
      const allChs = chaptersOf(b), chs = allChs.filter((c) => odEvents(b.id, c.id).length >= OD_MIN), read = readMap(b), fin = statusOf(b) === "finished", isRead = (c) => fin || !!read[c.id];
      const inR = (r, c) => c.n >= r.from && c.n <= r.to;
      const ranges = []; for (let f = 1; f <= allChs.length; f += 10) ranges.push({ from: f, to: Math.min(allChs.length, f + 9) });
      for (let i = ranges.length - 1; i >= 0; i--) if (!chs.some((c) => inR(ranges[i], c))) ranges.splice(i, 1);
      const selC = chs.find((c) => c.id === od.cid), firstUnread = chs.find((c) => !isRead(c));
      if (!ranges[od.range]) od.range = Math.max(0, ranges.findIndex((r) => (selC && inR(r, selC)) || (!selC && firstUnread && inR(r, firstUnread))));
      const cur = ranges[od.range];
      const tabs = ranges.length > 1 ? `<div class="mp-rtabs" role="tablist" aria-label="Chapter ranges">${ranges.map((r, i) => { const nr = chs.filter((c) => inR(r, c) && isRead(c)).length;
        return `<button type="button" role="tab" class="mp-rtab${i === od.range ? " on" : ""}" data-odrange="${i}" aria-selected="${i === od.range}">${r.from}&ndash;${r.to}${nr ? `<span class="mp-rread">${nr} read</span>` : ""}</button>`; }).join("")}</div>` : "";
      const list = chs.filter((c) => inR(cur, c)).map((c) => { const n = odEvents(b.id, c.id).length, ok = n >= OD_MIN, r = isRead(c);
        return `<label class="opt mp-ch${ok ? "" : " off"}"><input type="radio" name="odCh" value="${esc(c.id)}"${c.id === od.cid && ok ? " checked" : ""}${ok ? "" : " disabled"}><span class="dot" aria-hidden="true"></span>
          <span class="opt-text"><span class="title">${c.n}. ${esc(c.title)}</span><span class="row-sub">${ok ? `${n} events` : n ? "Not enough events for a round" : "Events coming soon"}${r ? ` &middot; <span class="mp-readtag">${TICK}Read</span>` : ""}</span></span></label>`; }).join("");
      const c = chs.find((x) => x.id === od.cid);
      boxes = `<section class="card mp-chbox${fade ? " fadein" : ""}"><h2>Choose a chapter</h2>${tabs}<div class="mp-chlist" role="radiogroup">${list}</div>
        <button type="button" class="go mp-start" data-od="start"${c ? "" : " disabled"}>${c ? `Start chapter ${c.n} &rarr;` : "Choose a chapter to start"}</button></section>`;
    }
    $("gamesBody").innerHTML = `<p class="eyebrow">Games</p><h1>Put It in Order</h1>
      <p class="lede mp-gdesc">Put the events of a chapter in the order they happened. Tap the cards in order, or drag them into place. You can change the order before you check.</p>
      <section class="card mp-bookbox"><h2>${books().length > 1 ? "Choose a book" : "Book"}</h2>${gameBookOpts("odBook", odBooks(), od.bid, picked)}</section>${boxes}`;
    renderChrome();
  }
  function odStart() {
    const ev = odEvents(od.bid, od.cid); if (ev.length < OD_MIN) return;
    od.ev = ev.map((t, i) => ({ t, i, key: "e" + i }));
    let sh; do { sh = dtShuffle(od.ev); } while (sh.every((x, k) => x.i === k));
    od.pool = sh; od.order = []; od.res = null; od.phase = "play"; od.dealt = false;
    odRender(); window.scrollTo(0, 0);
  }
  function odCard(x, where, k) {
    const done = !!od.res;
    const st = done ? (x.i === k ? " ok" : " no") : "";
    const tools = where === "order" && !done ? `<span class="od-tools">
        <button type="button" class="od-btn" data-od="up" data-k="${k}" aria-label="Move up"${k === 0 ? " disabled" : ""}><svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg></button>
        <button type="button" class="od-btn" data-od="down" data-k="${k}" aria-label="Move down"${k === od.order.length - 1 ? " disabled" : ""}><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
        <button type="button" class="od-btn" data-od="back" data-k="${k}" aria-label="Send back">${CROSS}</button></span>` : "";
    return `<li class="od-card${where === "pool" ? " in-pool" : ""}${st}${!od.dealt ? " deal" : ""}" data-key="${x.key}" data-where="${where}" data-k="${k}" style="--d:${k}"${where === "pool" && !done ? ' role="button" tabindex="0"' : ""}>
      ${where === "order" ? `<span class="od-num">${k + 1}</span>` : '<span class="od-grip" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></span>'}
      <span class="od-text">${esc(x.t)}</span>${done && x.i !== k ? `<span class="od-should">should be ${x.i + 1}</span>` : ""}${tools}</li>`;
  }
  function odRender() {
    const b = book(od.bid), c = chaptersOf(b).find((x) => x.id === od.cid), body = $("gamesBody");
    const before = od.phase === "play" && body.querySelector(".od-card") ? flipCapture(body, ".od-card") : null;
    const done = !!od.res, n = od.ev.length;
    body.innerHTML = `<div class="mp-top"><span class="eyebrow-s">Put It in Order<span class="mp-book">${esc(b.title)}</span></span><span class="mp-count">${od.order.length} / ${n}</span></div>
      <p class="ws-ch qr-ch">Chapter ${c.n} &middot; ${esc(c.title)}</p>
      <section class="card qr-card od-wrap">
        <p class="mp-grp">${done ? "Your order" : "Your order"}</p>
        <ol class="od-list od-order" id="odOrder" aria-label="Your order">${od.order.map((x, k) => odCard(x, "order", k)).join("") || (done ? "" : '<li class="od-empty">Tap a card below to place it first, or drag it here.</li>')}</ol>
        ${done ? "" : `${od.pool.length ? `<p class="mp-grp">Cards</p>` : ""}<ul class="od-list od-pool" id="odPool" aria-label="Cards to place">${od.pool.map((x, k) => odCard(x, "pool", k)).join("")}</ul>
        <div class="qr-btns"><button type="button" class="go" data-od="check"${od.pool.length ? " disabled" : ""}>${od.pool.length ? `Place all ${n} cards to check` : "Check my order"}</button>
        ${od.order.length ? '<button type="button" class="ghost" data-od="reset">Start again</button>' : ""}</div>`}
        ${done ? odResultHtml() : ""}
      </section>`;
    od.dealt = true;
    flipPlay(body, ".od-card", before);
  }
  function odResultHtml() {
    const r = od.res, b = book(od.bid), chs = chaptersOf(b), k = chs.findIndex((x) => x.id === od.cid);
    const next = chs.slice(k + 1).find((x) => odEvents(b.id, x.id).length >= OD_MIN);
    return `<div class="sf-result od-result" aria-live="polite">
      <p class="ws-pts">${r.right} / ${r.n} in the right place</p>
      ${r.right === r.n ? `<p class="od-cheer">🎉 Perfect order!</p>` : ""}
      <div class="ws-what qr-model"><p class="ws-fbl">The correct order</p><ol class="od-correct">${od.ev.map((x) => { const pos = od.order.findIndex((y) => y.i === x.i);
        return `<li class="${pos === x.i ? "ok" : "no"}" style="--d:${x.i}"><span>${esc(x.t)}</span>${pos === x.i ? "" : `<span class="od-yours">You put this ${pos + 1}${["st", "nd", "rd"][((pos + 1) % 100 - 20) % 10 - 1] && (pos + 1) % 100 > 3 && (pos + 1) % 100 < 21 ? "th" : ["st", "nd", "rd"][(pos + 1) % 10 - 1] || "th"}</span>`}</li>`; }).join("")}</ol></div>
      ${r.right < r.n ? '<button type="button" class="go" data-od="again">Try this chapter again</button>' : ""}
      ${next ? `<button type="button" class="${r.right < r.n ? "ghost" : "go"}" data-od="next" data-c="${next.id}">Next: Chapter ${next.n} &rarr;</button>` : ""}
      <button type="button" class="ghost" data-od="setup">Choose another chapter</button></div>`;
  }
  function odCheck() {
    if (od.pool.length) return;
    od.res = { n: od.ev.length, right: od.order.filter((x, k) => x.i === k).length };
    const c = chaptersOf(book(od.bid)).find((x) => x.id === od.cid);
    fmNote(od.res.right === od.res.n, { kind: "order", src: "od", bid: od.bid, cid: od.cid, ref: od.cid, prompt: `Put the events of Chapter ${c.n}: ${c.title} in order`,
      answer: od.order.map((x, k) => `${k + 1}. ${x.t}`).join("\n"), correct: od.ev.map((x) => `${x.i + 1}. ${x.t}`).join("\n"),
      fb: [`${od.res.right} of ${od.res.n} in the right place`], status: od.res.right ? "partly" : "wrong" });
    odRender(); fmDoneHook(); flashFeedback($("gamesBody"));
  }
  $("gamesBody").addEventListener("change", (e) => {
    if (mp.screen !== "od") return;
    const t = e.target, keep = window.scrollY;
    if (t.name === "odBook") { od.bid = t.value; od.picked = true; od.fade = true; od.cid = null; od.range = null; return odShowSetup(); }
    if (t.name === "odCh") { od.cid = t.value; odShowSetup(); window.scrollTo(0, keep); }
  });
  const odTapPool = (k) => { const [x] = od.pool.splice(k, 1); od.order.push(x); odRender(); };
  $("gamesBody").addEventListener("keydown", (e) => {
    if (mp.screen !== "od" || (e.key !== "Enter" && e.key !== " ")) return;
    const c = e.target.closest(".od-card.in-pool"); if (!c) return;
    e.preventDefault(); const key = c.dataset.key; odTapPool(+c.dataset.k);
    const nx = document.querySelector(".od-card.in-pool"); if (nx) nx.focus(); else { const b = document.querySelector('[data-od="check"]'); if (b) b.focus(); }
  });
  $("gamesBody").addEventListener("click", (e) => {
    if (mp.screen !== "od") return;
    if (od.suppress) { od.suppress = false; return; }
    const rt = e.target.closest("[data-odrange]");
    if (rt) { od.range = +rt.dataset.odrange; const keep = window.scrollY; odShowSetup(); window.scrollTo(0, keep); return; }
    const t = e.target.closest("[data-od]");
    if (!t) { const c = e.target.closest(".od-card.in-pool"); if (c && !od.res) odTapPool(+c.dataset.k); return; }
    const a = t.dataset.od, k = +t.dataset.k;
    if (a === "start" || a === "again") odStart();
    else if (a === "up" && k > 0) { [od.order[k - 1], od.order[k]] = [od.order[k], od.order[k - 1]]; odRender(); }
    else if (a === "down" && k < od.order.length - 1) { [od.order[k + 1], od.order[k]] = [od.order[k], od.order[k + 1]]; odRender(); }
    else if (a === "back") { const [x] = od.order.splice(k, 1); od.pool.push(x); odRender(); }
    else if (a === "reset") { od.pool = dtShuffle(od.ev); od.order = []; odRender(); }
    else if (a === "check") odCheck();
    else if (a === "next") { od.cid = t.dataset.c; odStart(); }
    else if (a === "setup") { odShowSetup(); window.scrollTo(0, 0); }
  });
  /* Drag any card (mouse, pen or touch): drop it into "Your order" at a position, or back onto the cards. */
  $("gamesBody").addEventListener("pointerdown", (e) => {
    if (mp.screen !== "od" || od.res || e.button > 0 || e.target.closest(".od-btn")) return;
    const card = e.target.closest(".od-card"); if (!card) return;
    od.drag = { card, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
  });
  $("gamesBody").addEventListener("pointermove", (e) => {
    const d = od.drag; if (!d || e.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      d.on = true; const r = d.card.getBoundingClientRect();
      d.dx = d.x - r.left; d.dy = d.y - r.top;
      d.ghost = d.card.cloneNode(true); d.ghost.classList.add("od-ghost"); d.ghost.style.width = r.width + "px";
      document.body.appendChild(d.ghost); d.card.classList.add("od-lifted");
      try { d.card.setPointerCapture(e.pointerId); } catch (_) {}
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX - d.dx}px, ${e.clientY - d.dy}px)`;
    // Show where it would land.
    document.querySelectorAll(".od-drop-before, .od-drop-end").forEach((x) => x.classList.remove("od-drop-before", "od-drop-end"));
    const ol = $("odOrder"), r = ol && ol.getBoundingClientRect();
    if (r && e.clientY > r.top - 30 && e.clientY < r.bottom + 30) {
      const items = [...ol.querySelectorAll(".od-card")].filter((x) => x !== d.card);
      const at = items.find((x) => { const b = x.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
      if (at) at.classList.add("od-drop-before"); else ol.classList.add("od-drop-end");
      d.target = { where: "order", before: at ? at.dataset.key : null };
    } else d.target = { where: "pool" };
    if (e.clientY < 60) window.scrollBy(0, -12); else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 12);
  }, { passive: false });
  const odEnd = (e) => {
    const d = od.drag; if (!d || e.pointerId !== d.id) return; od.drag = null;
    if (!d.on) return;
    od.suppress = true; setTimeout(() => { od.suppress = false; }, 0);
    d.ghost.remove(); d.card.classList.remove("od-lifted");
    document.querySelectorAll(".od-drop-before, .od-drop-end").forEach((x) => x.classList.remove("od-drop-before", "od-drop-end"));
    const key = d.card.dataset.key, all = [...od.order, ...od.pool], x = all.find((y) => y.key === key);
    od.order = od.order.filter((y) => y.key !== key); od.pool = od.pool.filter((y) => y.key !== key);
    if (d.target && d.target.where === "order") { const at = d.target.before ? od.order.findIndex((y) => y.key === d.target.before) : -1; if (at < 0) od.order.push(x); else od.order.splice(at, 0, x); }
    else od.pool.push(x);
    odRender();
  };
  $("gamesBody").addEventListener("pointerup", odEnd);
  $("gamesBody").addEventListener("pointercancel", odEnd);

  /* ---------- Mock Test: exam-style papers laid out like the past paper ----------
     Layout from content/mock-papers.js; questions from each book's content files. A book mock is that book's
     section of the paper; the full mock is every section in the paper's order. Answers and feedback stay hidden
     until the whole mock is submitted. Each submitted attempt is saved once: in Firestore at
     users/{uid}/mocks/{mockId} when signed in, otherwise on this device (moved to the account at sign-in). */
  const MK_KEY = "ssp.mocks";
  const mk = { phase: "setup", choice: null, paper: null, groups: [], gi: 0, ans: {}, confirm: false, rec: null, past: null, open: null };
  const mkPaper = () => (window.SSP_PAPERS || {})[state.examId] || null;
  // An exam's papers: Prarambh has one paper, Pravesh has Paper 1 and Paper 2. Each has its own sections.
  const mkPapers = () => { const P = mkPaper(); return !P ? [] : P.papers || [{ title: "", sections: P.sections }]; };
  const mkAllSecs = () => mkPapers().flatMap((p) => p.sections);
  const mkShloks = (bid) => withCh(bid, (window.SSP_SHLOKS || {})[bid] || []);
  // Essay topics: chapters with marking facts from the listed books the student has started.
  const mkEssayPool = (q) => (q.books || []).filter((bid) => book(bid) && bookUnlocked(book(bid))).map((bid) => ({ bid, chs: mkFactChs(bid) })).filter((x) => x.chs.length);
  function mkEssayOpts(q) {
    const pool = dtShuffle(mkEssayPool(q)), out = [];
    for (let k = 0; out.length < q.choose && k < q.choose * 4; k++) { const b = pool[k % pool.length]; if (!b) break;
      const c = dtShuffle(b.chs.filter((c) => !out.some((o) => o.id === c.id && o.bid === b.bid)))[0]; if (c) out.push({ ...c, bid: b.bid, btitle: book(b.bid).title }); }
    return out;
  }
  const mkQuotes = (bid) => withCh(bid, ((window.SSP_QUOTES || {})[bid] || []).filter((q) => q.k && q.w));
  const mkRecall = (bid) => withCh(bid, (window.SSP_RECALL || {})[bid] || []);
  const mkReasons = (bid) => withCh(bid, (window.SSP_REASONS || {})[bid] || []);
  const mkSpot = (bid) => withCh(bid, (window.SSP_SPOTFIX || {})[bid] || []);
  const mkFactChs = (bid) => { const b = book(bid), F = (window.SSP_FACTS || {})[bid] || {}; return b ? chaptersOf(b).filter((c) => F[c.id] && c.summary && c.summary.length) : []; };
  const mkTickChs = (bid) => { const b = book(bid); if (!b) return []; const S = mkSpot(bid);
    return chaptersOf(b).filter((c) => S.filter((x) => x.c === c.id).length + odTickEvents(bid, c.id).length >= 4 && S.some((x) => x.c === c.id)); };
  const mkVerses = (bid) => withCh(bid, (window.SSP_VERSES || {})[bid] || []);
  const mkVato = (bid) => withCh(bid, (window.SSP_VATO || {})[bid] || []);
  // Story-order questions use a chapter's Spot & Fix sentences, which are listed in book order.
  const mkSeqChs = (bid) => { const b = book(bid); if (!b) return []; const S = mkSpot(bid); return chaptersOf(b).filter((c) => S.filter((x) => x.c === c.id).length >= 7); };
  const mkRight = (s) => s.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1"), mkWrong = (s) => s.replace(/\[([^\]|]+)\|([^\]|]+)[^\]]*\]/g, "$2");
  function mkSeqOpts(bid, c) {
    const S = mkSpot(bid).filter((x) => x.c === c.id), all = S.map((_, i) => i);
    const idx = dtShuffle(all).slice(0, 6).sort((x, y) => x - y);
    const opts = idx.map((i, k) => ({ t: mkRight(S[i].s), ok: true, o: k }));
    dtShuffle(all.filter((i) => !idx.includes(i))).concat(dtShuffle(idx)).slice(0, 6)
      .forEach((i) => opts.push({ t: mkWrong(S[i].s), ok: false, right: mkRight(S[i].s) }));
    return dtShuffle(opts);
  }
  // Fill in the blanks: one sentence of a key point, with up to two of its Missing Pieces details blanked.
  const mkBlankMemo = {};
  function mkBlanks(bid) {
    if (mkBlankMemo[bid]) return mkBlankMemo[bid];
    const b = book(bid), PC = (window.SSP_PIECES || {})[bid] || {}; if (!b) return [];
    const out = [];
    chaptersOf(b).forEach((c) => (c.summary || []).forEach((pt, p) => {
      const ps = (PC[c.id] || []).filter((x) => x.p === p && x.answer && x.answer.split(/\s+/).length <= 4);
      String(pt).split(/(?<=[.!?])\s+(?=[A-Z])/).forEach((sen) => {
        const n = sen.split(/\s+/).length; if (n < 8 || n > 32 || !/^[A-Z]/.test(sen) || (sen.match(/“/g) || []).length !== (sen.match(/”/g) || []).length) return;
        const ans = [];
        ps.forEach((x) => { const i = sen.indexOf(x.answer); if (i < 0 || ans.length >= 2) return;
          if (ans.some((y) => i < y.i + y.a.length && i + x.answer.length > y.i)) return;
          if (!/\w/.test(sen.charAt(i - 1) + sen.charAt(i + x.answer.length)) ) ans.push({ i, a: x.answer, acc: x.accept || [] }); });
        if (!ans.length) return;
        ans.sort((u, v) => u.i - v.i);
        const parts = []; let k = 0; ans.forEach((x) => { parts.push(sen.slice(k, x.i)); k = x.i + x.a.length; }); parts.push(sen.slice(k));
        out.push({ c: c.id, parts, ans: ans.map((x) => ({ a: x.a, acc: x.acc })), s: sen });
      });
    }));
    return (mkBlankMemo[bid] = withCh(bid, out));
  }
  // How much of a verse or vat was written, in order: words found in order / words in the book's text.
  // Small spelling slips in a word are forgiven (Roshni: slightly off is okay).
  const mkWords = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\((2|prabhu|vale)\)/g, " ").replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
  function mkOverlap(typed, target) {
    const a = mkWords(typed), b = mkWords(target); if (!b.length) return 0;
    const eq = (x, y) => x === y || (x[0] === y[0] && mpDist(x, y) <= (y.length >= 7 ? 2 : y.length >= 4 ? 1 : 0));
    let prev = new Array(b.length + 1).fill(0);
    for (let i = 1; i <= a.length; i++) { const cur = [0]; for (let j = 1; j <= b.length; j++) cur[j] = eq(a[i - 1], b[j - 1]) ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]); prev = cur; }
    return prev[b.length] / b.length;
  }
  // A verse question shows the first and last three words; the answer is checked on the words between.
  function mkVerseSplit(x) {
    const toks = x.v.join(" ").replace(/…$/, "").split(/\s+/);
    if (toks.length < 20) return { start: toks.slice(0, 3).join(" ").replace(/[,;]$/, ""), end: "", mid: toks.slice(3).join(" ") };   // short verse: only its opening words are shown
    return { start: toks.slice(0, 3).join(" "), end: toks.slice(-3).join(" "), mid: toks.slice(3, -3).join(" ") };
  }
  const mkVatSplit = (x) => { const toks = x.v.split(/\s+/); return { start: toks.slice(0, 4).join(" "), rest: toks.slice(4).join(" ") }; };
  // Pick n items spread across the book: one from each part of the book, avoiding chapters already used.
  function mkSpread(items, n, used) {
    if (items.length < n) return null;
    const ns = items.map((x) => x.n), lo = Math.min(...ns), hi = Math.max(...ns), out = [];
    for (let k = 0; k < n; k++) {
      const a = lo + ((hi - lo + 1) * k) / n, z = lo + ((hi - lo + 1) * (k + 1)) / n;
      const left = items.filter((x) => !out.includes(x));
      const pool = left.filter((x) => x.n >= a && x.n < z);
      const fresh = (l) => l.filter((x) => !used.has(x.c || x.id));
      const pick = dtShuffle(fresh(pool))[0] || dtShuffle(pool)[0] || dtShuffle(fresh(left))[0] || dtShuffle(left)[0];
      out.push(pick); used.add(pick.c || pick.id);
    }
    return out.sort((x, y) => x.n - y.n);
  }
  // Each question type: how many items the book can supply, and how to build a set of them.
  const MK_TYPES = {
    who: { label: "Who said it", ok: (bid, q) => mkQuotes(bid).length >= q.n, make: (bid, q, used) => mkSpread(mkQuotes(bid), q.n, used).map((x) => ({ kind: "who", x, max: q.each })) },
    short: { label: "One-sentence answers", ok: (bid, q) => mkRecall(bid).length >= q.n, make: (bid, q, used) => mkSpread(mkRecall(bid), q.n, used).map((x) => ({ kind: "short", x, max: q.each })) },
    rewrite: { label: "Rewrite the incorrect words", ok: (bid, q) => mkSpot(bid).length >= q.n, make: (bid, q, used) => mkSpread(mkSpot(bid), q.n, used).map((x) => ({ kind: "rewrite", x, max: q.each, p: sfParse(x.s) })) },
    reason: { label: "Give reasons", ok: (bid, q) => mkReasons(bid).length >= q.n, make: (bid, q, used) => mkSpread(mkReasons(bid), q.n, used).map((x) => ({ kind: "reason", x, max: q.each })) },
    points: { label: "Five main points", ok: (bid, q) => mkFactChs(bid).length >= q.choose,
      make: (bid, q, used) => [{ kind: "points", opts: mkSpread(mkFactChs(bid), q.choose, used), max: q.marks }] },
    tick: { label: "Tick the correct options", ok: (bid, q) => mkTickChs(bid).length >= q.n,
      make: (bid, q, used) => mkSpread(mkTickChs(bid), q.n, used).map((c) => ({ kind: "tick", c, max: q.each, opts: mkTickOpts(bid, c) })) },
    seq: { label: "Six sentences in story order", ok: (bid) => mkSeqChs(bid).length >= 1,
      make: (bid, q, used) => mkSpread(mkSeqChs(bid), 1, used).map((c) => ({ kind: "seq", c, max: q.marks, opts: mkSeqOpts(bid, c) })) },
    note: { label: "Short note", ok: (bid, q) => mkFactChs(bid).length >= q.choose,
      make: (bid, q, used) => [{ kind: "note", opts: mkSpread(mkFactChs(bid), q.choose, used), max: q.marks }] },
    blanks: { label: "Fill in the blanks", ok: (bid, q) => mkBlanks(bid).length >= q.n, make: (bid, q, used) => mkSpread(mkBlanks(bid), q.n, used).map((x) => ({ kind: "blanks", x, max: q.each })) },
    verse: { label: "Complete the verse", ok: (bid, q) => mkVerses(bid).length >= q.n - (q.tr || 0) && mkShloks(bid).length >= (q.tr || 0),
      make: (bid, q) => { const vs = dtShuffle(mkVerses(bid)).slice(0, q.n - (q.tr || 0)).sort((a, b) => a.n - b.n), first = (x) => x.v[0];
        const sh = dtShuffle(mkShloks(bid).filter((x) => !vs.some((v) => first(v) === first(x)))).slice(0, q.tr || 0);
        return vs.map((x) => ({ kind: "verse", x, max: q.each, sp: mkVerseSplit(x) })).concat(sh.map((x) => ({ kind: "shlok", x, max: q.each }))); } },
    vat: { label: "Complete the Swamini Vat", ok: (bid) => mkVato(bid).length >= 1,
      make: (bid, q) => [dtShuffle(mkVato(bid))[0]].map((x) => ({ kind: "vat", x, max: q.marks, sp: mkVatSplit(x) })) },
    essay: { label: "Essay", ok: (bid, q) => mkEssayPool(q).reduce((a, x) => a + x.chs.length, 0) >= q.choose,
      make: (bid, q) => [{ kind: "essay", opts: mkEssayOpts(q), max: q.marks }] }
  };
  // Four statements about a chapter: sentences from Spot & Fix shown as printed or with their swaps, topped up with true events.
  function mkTickOpts(bid, c) {
    const S = dtShuffle(mkSpot(bid).filter((x) => x.c === c.id)).slice(0, odTickEvents(bid, c.id).length ? 3 : 4);
    const opts = S.map((x, k) => { const wrong = k === 0 || Math.random() < 0.5;
      return { t: x.s.replace(/\[([^\]|]+)\|([^\]|]+)[^\]]*\]/g, wrong ? "$2" : "$1"), ok: !wrong, right: x.s.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1") }; });
    dtShuffle(odTickEvents(bid, c.id)).forEach((e) => { if (opts.length < 4) opts.push({ t: e + ".", ok: true }); });
    return dtShuffle(opts);
  }
  const mkSecReady = (s) => (!s.book || !!book(s.book)) && s.qs.every((q) => MK_TYPES[q.type] && MK_TYPES[q.type].ok(s.book, q));
  const mkQMax = (q) => q.marks || q.n * q.each;
  const mkSecMax = (s) => s.qs.reduce((a, q) => a + mkQMax(q), 0);
  const mkSecOpen = (s) => s.book ? bookUnlocked(book(s.book)) : mkSecReady(s);   // an essay section is open once a listed book is started
  function mkBuild(secs) {
    const groups = []; let qn = 0;
    secs.forEach((s) => { const used = new Set();
      s.qs.forEach((q) => { qn++; groups.push({ g: "Q." + qn, sec: s.title, bid: s.book, q, items: MK_TYPES[q.type].make(s.book, q, used).map((it, k) => ({ ...it, id: qn + "." + (k + 1) })) }); }); });
    return groups;
  }
  // Saved attempts.
  const mkLocal = () => { try { return JSON.parse(store.get(MK_KEY) || "[]"); } catch (e) { return []; } };
  const mkCloud = () => !!(cloud && account && cloud.saveMock && !previewMode);
  async function mkList() {
    if (mkCloud()) { try { return await cloud.listMocks(); } catch (e) { console.warn("Mocks", e); return []; } }
    return mkLocal().sort((a, b) => b.createdAt - a.createdAt);
  }
  async function mkSave(rec) {
    if (mkCloud()) return { ...rec, id: await cloud.saveMock(rec), createdAt: Date.now(), where: "cloud" };
    const r = { ...rec, id: "local-" + Date.now().toString(36), createdAt: Date.now(), where: "device" };
    const all = mkLocal(); all.push(r); store.set(MK_KEY, JSON.stringify(all.slice(-30)));
    return r;
  }
  async function uploadLocalMocks() {
    if (!mkCloud()) return;
    const all = mkLocal(); if (!all.length) return;
    for (const m of all.sort((a, b) => a.createdAt - b.createdAt)) { const { id, createdAt, where, ...rest } = m; await cloud.saveMock(rest); }
    store.del(MK_KEY);
  }

  function mkShowSetup() {
    mp.from = "games"; mp.screen = "mk"; mk.phase = "setup"; mk.confirm = false;
    const P = mkPaper();
    const opt = (id, title, sub, ok, why, locked) => `<label class="opt${ok ? "" : " off"}${locked ? " locked" : ""}"><input type="radio" name="mkPick" value="${id}"${mk.choice === id && ok ? " checked" : ""}${ok ? "" : " disabled"}><span class="dot" aria-hidden="true"></span>
      <span class="opt-text"><span class="title">${title}</span><span class="row-sub">${ok ? sub : why}</span></span></label>`;
    let body = `<section class="card"><p class="row-sub">Mock Test papers for your exam are coming soon.</p></section>`;
    if (P) {
      const papers = mkPapers(), two = papers.length > 1, pick = mkChoiceSecs();
      const bookSecs = papers.flatMap((p, pi) => p.sections.map((s, si) => ({ s, id: `b${pi}.${si}`, p })).filter((x) => x.s.book));
      body = `<section class="card mp-bookbox"><h2>Book mock</h2><p class="row-sub mk-sub">One book&rsquo;s section of the paper.</p>
          <div class="opts compact">${bookSecs.map(({ s, id, p }) => { const lk = !bookUnlocked(book(s.book));
            return opt(id, esc(book(s.book) ? book(s.book).title : s.title), `${two ? esc(p.title) + " &middot; " : ""}${s.qs.length} questions &middot; ${mkSecMax(s)} marks`, !lk && mkSecReady(s), lk ? LOCK_SVG + LOCKED_MSG : NOQ_MSG, lk); }).join("")}</div></section>
        <section class="card mp-chbox"><h2>Full mock</h2><p class="row-sub mk-sub">${two ? "A whole paper, every section in the paper&rsquo;s order." : "Every book, in the paper&rsquo;s order."}</p>
          <div class="opts compact">${papers.map((p, pi) => { const secs = p.sections, allOpen = secs.every(mkSecOpen), tot = secs.reduce((a, s) => a + mkSecMax(s), 0);
            return opt("full" + pi, esc(two ? p.title : P.title) + ": full paper", `${secs.length} sections &middot; ${secs.reduce((a, s) => a + s.qs.length, 0)} questions &middot; ${tot} marks`, secs.every(mkSecReady) && allOpen, !allOpen ? LOCK_SVG + (two ? "Start reading every book in this paper to unlock." : "Start reading every book to unlock.") : NOQ_MSG, !allOpen); }).join("")}</div></section>
        ${pick ? `<section class="card mp-chbox fadein mk-outline"><h2>This paper</h2>
          ${pick.map((s) => `<p class="mp-grp">${esc(s.title)} <span class="mk-m">${mkSecMax(s)} marks</span></p><ol class="mk-olist">${s.qs.map((q) => `<li><span>${MK_TYPES[q.type].label}</span><span class="mk-m">${mkQMax(q)}</span></li>`).join("")}</ol>`).join("")}
          <p class="row-sub mk-rules">No timer. Move between questions and change your answers as often as you like. Your marks and feedback appear once you submit the whole mock.</p>
          <button type="button" class="go mp-start" data-mk="start">Start the mock &rarr;</button></section>` : ""}`;
    }
    $("gamesBody").innerHTML = `<p class="eyebrow">Games</p><h1>Mock Test</h1>
      <p class="lede mp-gdesc">Practise exam-style questions from across a whole book, laid out like the real paper.</p>
      ${body}
      <section class="card mp-chbox mk-past"><h2>Your past mocks</h2><div id="mkPast"><p class="row-sub">Loading&hellip;</p></div></section>`;
    renderChrome();
    mkList().then((list) => { mk.past = list; const el = $("mkPast"); if (!el) return;
      el.innerHTML = list.length ? `<ul class="mk-pastlist">${list.map((m) => `<li><button type="button" class="mk-pastbtn" data-mk="past" data-id="${esc(m.id)}">
          <span><span class="title">${esc(m.title)}</span><span class="row-sub">${when(m.createdAt)}</span></span><span class="mk-score">${mkFmt(m.total)}<small> / ${m.max}</small></span></button></li>`).join("")}</ul>`
        : `<p class="row-sub">Your submitted mocks will appear here${mkCloud() ? ", on every device you sign in on" : ". Sign in to keep them across your devices"}.</p>`; });
  }
  function mkChoiceSecs() {
    const papers = mkPapers(); if (!papers.length || !mk.choice) return null;
    const open = (s) => mkSecReady(s) && mkSecOpen(s);
    if (mk.choice.startsWith("full")) { const p = papers[+mk.choice.slice(4)]; return p && p.sections.every(open) ? p.sections : null; }
    const [pi, si] = mk.choice.slice(1).split(".").map(Number), p = papers[pi], s = p && p.sections[si]; return s && s.book && open(s) ? [s] : null;
  }
  const mkFmt = (n) => (Math.round(n * 2) / 2).toString();
  function mkStart() {
    const secs = mkChoiceSecs(); if (!secs) return;
    const P = mkPaper();
    const full = mk.choice.startsWith("full"), pt = full && mkPapers().length > 1 ? " " + mkPapers()[+mk.choice.slice(4)].title : "";
    mk.paper = { title: full ? P.title + pt + ": full mock" : book(secs[0].book).title + " mock", kind: full ? "full" : "book", secs };
    mk.groups = mkBuild(secs); mk.gi = 0; mk.ans = {}; mk.phase = "test"; mk.confirm = false;
    mkShowGroup(0);
  }
  // Has a part been answered? "full", "some" or "".
  function mkState(it) {
    const a = mk.ans[it.id];
    if (it.kind === "who") { const n = a ? ["s", "l", "w"].filter((k) => (a[k] || "").trim()).length : 0; return n === 3 ? "full" : n ? "some" : ""; }
    if (it.kind === "points") { const n = a ? (a.lines || []).filter((x) => x && x.trim()).length : 0; return a && a.pick && n === 5 ? "full" : a && (a.pick || n) ? "some" : ""; }
    if (it.kind === "tick") return a && a.length ? "full" : "";
    if (it.kind === "seq") return a && a.length === 6 ? "full" : a && a.length ? "some" : "";
    if (it.kind === "note" || it.kind === "essay") return a && a.pick && (a.t || "").trim() ? "full" : a && (a.pick || (a.t || "").trim()) ? "some" : "";
    if (it.kind === "blanks") { const n = a ? it.x.ans.filter((_, k) => (a[k] || "").trim()).length : 0; return n === it.x.ans.length ? "full" : n ? "some" : ""; }
    if (it.kind === "vat") { const n = a ? ["v", "x"].filter((k) => (a[k] || "").trim()).length : 0; return n === 2 ? "full" : n ? "some" : ""; }
    if (it.kind === "rewrite") return a && a.trim() && a.trim() !== it.x.s.replace(/\[([^\]|]+)\|([^\]|]+)[^\]]*\]/g, "$2") ? "full" : "";
    return a && a.trim() ? "full" : "";
  }
  const mkGroupState = (g) => { const s = g.items.map(mkState); return s.every((x) => x === "full") ? "full" : s.some(Boolean) ? "some" : ""; };
  function mkNav() {
    return `<nav class="mk-nav" aria-label="Questions">${mk.groups.map((g, i) => { const st = mkGroupState(g);
      return `<button type="button" class="mk-chip${i === mk.gi ? " on" : ""}${st ? " " + st : ""}" data-mk="go" data-i="${i}" aria-current="${i === mk.gi}" title="${g.g}${st === "full" ? ": answered" : st ? ": partly answered" : ""}">${i + 1}</button>`; }).join("")}
      <button type="button" class="mk-chip review${mk.gi === -1 ? " on" : ""}" data-mk="review">Review</button></nav>`;
  }
  function mkItemHtml(g, it, k) {
    const a = mk.ans[it.id], x = it.x, num = `<span class="mk-n">${k + 1}.</span>`, mk1 = `<span class="mk-m">${mkFmt(it.max)} mark${it.max === 1 ? "" : "s"}</span>`;
    if (it.kind === "who") { const v = a || {};
      return `<div class="mk-item"><p class="mk-q">${num}<span class="ws-quote-in">&ldquo;${esc(x.q.replace(/[,]$/, ""))}&rdquo;</span>${mk1}</p>
        <div class="mk-two"><label><span class="lbl">Who is speaking?</span><input class="qr-in mk-in" data-mk-in="${it.id}" data-f="s" value="${esc(v.s || "")}" autocomplete="off" spellcheck="false"></label>
        <label><span class="lbl">To whom?</span><input class="qr-in mk-in" data-mk-in="${it.id}" data-f="l" value="${esc(v.l || "")}" autocomplete="off" spellcheck="false"></label></div>
        <label><span class="lbl">When?</span><textarea class="qr-in mk-in" rows="3" data-mk-in="${it.id}" data-f="w">${esc(v.w || "")}</textarea></label></div>`; }
    if (it.kind === "short" || it.kind === "reason")
      return `<div class="mk-item"><p class="mk-q">${num}<span>${esc(x.q)}</span>${mk1}</p><textarea class="qr-in mk-in" rows="${it.kind === "reason" ? 3 : 2}" data-mk-in="${it.id}" aria-label="Your answer">${esc(a || "")}</textarea></div>`;
    if (it.kind === "rewrite") { const shown = x.s.replace(/\[([^\]|]+)\|([^\]|]+)[^\]]*\]/g, "$2");
      return `<div class="mk-item"><p class="mk-q">${num}<span><strong>${esc(x.title)}:</strong> ${esc(shown)}</span>${mk1}</p>
        <label><span class="lbl">Rewrite the sentence correctly</span><textarea class="qr-in mk-in" rows="3" data-mk-in="${it.id}">${esc(a != null ? a : shown)}</textarea></label></div>`; }
    if (it.kind === "tick") { const sel = a || [];
      return `<div class="mk-item"><p class="mk-q">${num}<span><strong>${esc(it.c.title)}</strong></span>${mk1}</p><div class="opts compact mk-ticks">${it.opts.map((o, j) => `<label class="opt mk-tick"><input type="checkbox" data-mk-tick="${it.id}" value="${j}"${sel.includes(j) ? " checked" : ""}><span class="mk-box" aria-hidden="true">${TICK}</span><span class="opt-text"><span class="title">${esc(o.t)}</span></span></label>`).join("")}</div></div>`; }
    if (it.kind === "points") { const v = a || {}, lines = v.lines || [];
      return `<div class="mk-item"><div class="opts compact mk-choose">${it.opts.map((c, j) => `<label class="opt"><input type="radio" name="mkPts${it.id}" data-mk-pick="${it.id}" value="${esc(c.id)}"${v.pick === c.id ? " checked" : ""}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${j + 1}. ${esc(c.title)}</span></span></label>`).join("")}</div>
        ${[0, 1, 2, 3, 4].map((j) => `<label class="mk-line"><span class="mk-n">${j + 1}.</span><textarea class="qr-in mk-in" rows="2" data-mk-in="${it.id}" data-line="${j}" aria-label="Point ${j + 1}">${esc(lines[j] || "")}</textarea></label>`).join("")}
        <p class="mk-m mk-mr">${mkFmt(it.max)} marks</p></div>`; }
    if (it.kind === "seq") { const sel = a || [];
      return `<div class="mk-item" id="mkit-${it.id}"><p class="mk-q"><span><strong>Topic: ${esc(it.c.title)}</strong></span>${mk1}</p>
        <p class="row-sub">Tap the six correct sentences in story order. Tap a chosen sentence again to take it out.</p>
        <ol class="mk-seq">${it.opts.map((o, j) => { const pos = sel.indexOf(j);
          return `<li><button type="button" class="mk-seqbtn${pos >= 0 ? " on" : ""}" data-mk="seq" data-id="${it.id}" data-j="${j}" aria-pressed="${pos >= 0}"><span class="mk-seqn">${j + 1}</span><span class="mk-seqt">${esc(o.t)}</span>${pos >= 0 ? `<span class="mk-seqpos" aria-label="Position ${pos + 1}">${pos + 1}</span>` : ""}</button></li>`; }).join("")}</ol>
        <p class="mk-seqyou"><span class="lbl">Your order</span> ${sel.length ? sel.map((j) => j + 1).join(" &rarr; ") : "<em>None chosen yet</em>"} <span class="row-sub">(${sel.length} of 6)</span>${sel.length ? ` <button type="button" class="linkish" data-mk="seqclear" data-id="${it.id}">Clear</button>` : ""}</p>
        <p class="row-sub mk-seqnote">3 marks if all six sentences are correct, and 3 more if they are also in the right order.</p></div>`; }
    if (it.kind === "note") { const v = a || {};
      return `<div class="mk-item"><div class="opts compact mk-choose">${it.opts.map((c, j) => `<label class="opt"><input type="radio" name="mkNote${it.id}" data-mk-pick="${it.id}" value="${esc(c.id)}"${v.pick === c.id ? " checked" : ""}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${j + 1}. ${esc(c.title)}</span></span></label>`).join("")}</div>
        <label><span class="lbl">Your short note</span><textarea class="qr-in mk-in" rows="10" data-mk-in="${it.id}" data-f="t">${esc(v.t || "")}</textarea></label>
        <p class="mk-m mk-mr">${mkFmt(it.max)} marks</p></div>`; }
    if (it.kind === "essay") { const v = a || {};
      return `<div class="mk-item"><div class="opts compact mk-choose">${it.opts.map((c, j) => `<label class="opt"><input type="radio" name="mkEssay${it.id}" data-mk-pick="${it.id}" value="${esc(c.bid + "/" + c.id)}"${v.pick === c.bid + "/" + c.id ? " checked" : ""}><span class="dot" aria-hidden="true"></span><span class="opt-text"><span class="title">${j + 1}. ${esc(c.title)}</span><span class="row-sub">${esc(c.btitle)}</span></span></label>`).join("")}</div>
        <label><span class="lbl">Your essay</span><textarea class="qr-in mk-in" rows="16" data-mk-in="${it.id}" data-f="t">${esc(v.t || "")}</textarea></label>
        <p class="mk-m mk-mr">${mkFmt(it.max)} marks</p></div>`; }
    if (it.kind === "shlok") { const tk = it.x.v.join(" ").split(/\s+/);
      return `<div class="mk-item"><p class="mk-q">${num}<span>Translate the shlok: <strong>${esc(tk.slice(0, 3).join(" "))} &hellip; ${esc(tk.slice(-1)[0].replace(/[.;,]$/, ""))}</strong></span>${mk1}</p>
        <label><span class="lbl">Its meaning in your own words</span><textarea class="qr-in mk-in" rows="4" data-mk-in="${it.id}">${esc(a || "")}</textarea></label></div>`; }
    if (it.kind === "blanks") { const v = a || {};
      return `<div class="mk-item"><p class="mk-q">${num}<span class="mk-blank">${x.parts.map((t, k) => esc(t) + (k < x.ans.length ? `<input class="qr-in mk-in mk-bl" data-mk-in="${it.id}" data-f="${k}" value="${esc(v[k] || "")}" aria-label="Blank ${k + 1}" autocomplete="off" spellcheck="false">` : "")).join("")}</span>${mk1}</p></div>`; }
    if (it.kind === "verse")
      return `<div class="mk-item"><p class="mk-q">${num}<span><strong>${esc(it.sp.start)} &hellip;${it.sp.end ? " " + esc(it.sp.end) : ""}</strong></span>${mk1}</p>
        <label><span class="lbl">Write the missing words</span><textarea class="qr-in mk-in" rows="5" data-mk-in="${it.id}" spellcheck="false">${esc(a || "")}</textarea></label></div>`;
    if (it.kind === "vat") { const v = a || {};
      return `<div class="mk-item"><p class="mk-q"><span><strong>&lsquo;${esc(it.sp.start)}&hellip;&rsquo;</strong></span>${mk1}</p>
        <label><span class="lbl">Complete the Swamini Vat (2 marks)</span><textarea class="qr-in mk-in" rows="4" data-mk-in="${it.id}" data-f="v" spellcheck="false">${esc(v.v || "")}</textarea></label>
        <label><span class="lbl">Explanatory note (${mkFmt(it.max - 2)} marks)</span><textarea class="qr-in mk-in" rows="10" data-mk-in="${it.id}" data-f="x">${esc(v.x || "")}</textarea></label></div>`; }
    return "";
  }
  function mkTop() {
    const n = mk.groups.length, done = mk.groups.filter((g) => mkGroupState(g) === "full").length;
    return `<div class="mp-top"><span class="eyebrow-s">Mock Test<span class="mp-book">${esc(mk.paper.title)}</span></span><span class="mp-count">${done} / ${n} answered</span></div>
      <div class="dt-bar" aria-hidden="true"><span style="width:${Math.round(100 * done / n)}%"></span></div>`;
  }
  function mkShowGroup(i, dir) {
    mk.gi = i; mk.confirm = false;
    const g = mk.groups[i], first = !i || mk.groups[i - 1].sec !== g.sec, last = i === mk.groups.length - 1;
    $("gamesBody").innerHTML = `${mkTop()}${mkNav()}
      ${first ? `<p class="mk-sec">${esc(g.sec)}</p>` : ""}
      <section class="card mk-card ${dir < 0 ? "g-back" : "g-enter"}">
        <div class="mk-head"><h2>${g.g} ${esc(g.q.text)}</h2><span class="mk-tot">${mkFmt(mkQMax(g.q))} marks</span></div>
        ${g.q.note ? `<p class="mk-note">${esc(g.q.note)}</p>` : ""}
        ${g.items.map((it, k) => mkItemHtml(g, it, k)).join("")}
      </section>
      <div class="mk-btns"><button type="button" class="ghost" data-mk="prev"${i ? "" : " disabled"}>&larr; Previous</button>
        <button type="button" class="go" data-mk="${last ? "review" : "next"}">${last ? "Review answers &rarr;" : "Next question &rarr;"}</button></div>`;
    window.scrollTo(0, 0);
  }
  function mkShowReview() {
    mk.gi = -1;
    const left = mk.groups.reduce((a, g) => a + g.items.filter((it) => mkState(it) !== "full").length, 0);
    const preview = (it) => { const a = mk.ans[it.id]; const st = mkState(it);
      const t = it.kind === "who" ? (a ? [a.s, a.l].filter(Boolean).join(" to ") : "") : it.kind === "tick" ? (a && a.length ? `${a.length} ticked` : "") : it.kind === "points" ? (a && a.pick ? (mk.groups.flatMap((g) => g.items).find((y) => y.id === it.id).opts.find((c) => c.id === a.pick) || {}).title + `: ${(a.lines || []).filter((x) => x && x.trim()).length} of 5 points` : "") : it.kind === "seq" ? (a && a.length ? a.map((j) => j + 1).join(" → ") : "") : it.kind === "note" || it.kind === "essay" ? (a ? (a.t || "") : "") : it.kind === "blanks" ? (a ? Object.values(a).filter(Boolean).join(" · ") : "") : it.kind === "vat" ? (a ? (a.v || a.x || "") : "") : (st ? a : "");
      return `<li class="${st || "none"}"><span class="mk-rn">${it.id}</span><span class="mk-rv">${st ? esc(String(t).slice(0, 90)) : "Not answered"}${st === "some" ? " <em>(not finished)</em>" : ""}</span></li>`; };
    $("gamesBody").innerHTML = `${mkTop()}${mkNav()}
      <section class="card mk-card g-enter"><h2>Review your answers</h2>
        <p class="row-sub">Tap a question to go back and change it. Nothing is marked until you submit.</p>
        ${mk.groups.map((g, i) => `<button type="button" class="mk-rgroup" data-mk="go" data-i="${i}"><span class="mk-rg">${g.g} <small>${esc(MK_TYPES[g.q.type].label)}</small></span><ul class="mk-rlist">${g.items.map(preview).join("")}</ul></button>`).join("")}
        <div class="mk-submit">${mk.confirm ? `<p class="mk-warn" role="alert">${left ? `${left} part${left === 1 ? " is" : "s are"} not answered. ` : ""}Submit the mock now? You can&rsquo;t change answers afterwards.</p>
          <div class="qr-btns"><button type="button" class="go" data-mk="submit">Yes, submit</button><button type="button" class="ghost" data-mk="cancel">Keep working</button></div>`
          : `<button type="button" class="go" data-mk="ask">Submit mock</button>`}</div>
      </section>`;
    if (mk.confirm) { const b = document.querySelector('[data-mk="submit"]'); if (b) b.focus(); }
  }
  // Marking for each kind of part. Returns { mark, max, fb: [lines], model, answer, prompt }.
  function mkMark(it) {
    const M = window.SSPMarking, a = mk.ans[it.id], P = wsPeople();
    const half = (ok, part) => ok ? it.max : part ? it.max / 2 : 0;
    if (it.kind === "who") { const v = a || {}, q = it.x, nm = (val, id) => !!(val && M.nameMatch(val, [P[id].n, ...(P[id].a || [])]));
      const s = nm(v.s, q.s), l = nm(v.l, q.l), w = !!(v.w && M.covers(v.w, q.k));
      return { prompt: "“" + q.q + "”", answer: `Who: ${v.s || "-"} · To whom: ${v.l || "-"} · When: ${v.w || "-"}`, mark: +s + +l + +w, max: it.max,
        fb: [`${s ? "✓" : "✗"} Who: ${wsName(q.s)}`, `${l ? "✓" : "✗"} To whom: ${wsName(q.l)}`, `${w ? "✓" : "✗"} When: ${w ? "correct" : "not quite"}`], model: q.w }; }
    if (it.kind === "short" || it.kind === "reason") { const r = qrMark(a || "", it.x);
      return { prompt: it.x.q, answer: (a || "").trim(), mark: half(r.status === "ok", r.status === "part"), max: it.max,
        fb: r.status === "ok" ? ["✓ Correct"] : r.status === "skip" ? ["Not answered"] : [...(r.missed.length ? [`You didn’t mention: ${r.missed.join("; ")}`] : []), ...r.mix], model: it.x.a }; }
    if (it.kind === "rewrite") { const t = (a || "").trim(), tm = (z) => z.replace(/(\d)\.00\b/g, "$1").replace(/(\d)\.(\d\d)/g, "$1 $2").replace(/\b([ap])\.\s?m\.?/gi, "$1m");
      const res = it.p.errs.map((e) => ({ e, ok: !!t && M.covers(tm(t), [e.ok.map(tm)]) && !(M.covers(tm(t), [[tm(e.wrong)]]) && !M.covers(tm(e.wrong), [e.ok.map(tm)])) }));
      const all = res.every((r) => r.ok), shown = it.x.s.replace(/\[([^\]|]+)\|([^\]|]+)[^\]]*\]/g, "$2");
      return { prompt: it.x.title + ": " + shown, answer: t === shown ? "" : t, mark: all ? it.max : 0, max: it.max,
        fb: res.map((r) => `${r.ok ? "✓" : "✗"} ${r.e.wrong} → ${r.e.right}`).concat(all ? [] : ["Marks are only given when the whole sentence is correct."]), model: it.x.s.replace(/\[([^\]|]+)\|[^\]]*\]/g, "$1") }; }
    if (it.kind === "tick") { const sel = a || [], right = it.opts.map((o, j) => o.ok ? j : -1).filter((j) => j >= 0), all = right.length === sel.length && right.every((j) => sel.includes(j));
      return { prompt: it.c.title, answer: sel.map((j) => it.opts[j].t).join(" | "), mark: all ? it.max : 0, max: it.max,
        fb: it.opts.map((o, j) => `${o.ok === sel.includes(j) ? "✓" : "✗"} ${o.ok ? "Correct" : "Incorrect"}${sel.includes(j) ? " (you ticked it)" : ""}: ${o.t}${!o.ok && o.right ? ` (Book: ${o.right})` : ""}`), model: it.opts.filter((o) => o.ok).map((o) => o.t).join(" | ") }; }
    if (it.kind === "points") { const v = a || {}, c = it.opts.find((z) => z.id === v.pick), text = (v.lines || []).filter((x) => x && x.trim()).join(". ");
      if (!c || !text) return { prompt: it.opts.map((z) => z.title).join(" / "), answer: "", mark: 0, max: it.max, fb: ["Not answered"], model: it.opts.map((z) => z.title + ": " + z.summary.join(" ")).join("\n") };
      const bid = mk.groups.find((g) => g.items.includes(it)).bid, F = window.SSP_FACTS[bid][c.id], r = M.mark(text, c.summary, F);
      const sc = Math.min(it.max, r.correct + r.partly / 2);
      return { prompt: c.title, answer: (v.lines || []).filter((x) => x && x.trim()).map((x, j) => `${j + 1}. ${x.trim()}`).join("\n"), mark: Math.round(sc * 2) / 2, max: it.max,
        fb: [`Key points covered: ${r.correct} fully, ${r.partly} partly, out of ${r.total} in the chapter (5 needed for full marks).`, ...r.points.filter((p) => p.wrong.length).flatMap((p) => p.wrong)], model: c.summary.join("\n") }; }
    const r2 = (n) => Math.round(n * 2) / 2;
    if (it.kind === "seq") { const sel = a || [], o = it.opts, setOk = sel.length === 6 && sel.every((j) => o[j].ok), ordOk = setOk && sel.every((j, k) => o[j].o === k);
      const right = o.filter((z) => z.ok).sort((p, q) => p.o - q.o);
      return { prompt: "Topic: " + it.c.title, answer: sel.map((j, k) => `${k + 1}. ${o[j].t}`).join("\n"), mark: (setOk ? it.max / 2 : 0) + (ordOk ? it.max / 2 : 0), max: it.max,
        fb: [`${setOk ? "✓" : "✗"} The six correct sentences${setOk ? "" : sel.length === 6 ? ": not all of your six are correct" : `: you chose ${sel.length} of 6`}`,
          `${ordOk ? "✓" : "✗"} Story order${setOk && !ordOk ? ": right sentences, wrong order" : ""}`,
          ...sel.filter((j) => !o[j].ok).map((j) => `Wrong detail: “${o[j].t}” (Book: ${o[j].right})`)],
        model: right.map((z, k) => `${k + 1}. ${z.t}`).join("\n") }; }
    if (it.kind === "note") { const v = a || {}, c = it.opts.find((z) => z.id === v.pick), text = (v.t || "").trim();
      if (!c || !text) return { prompt: it.opts.map((z) => z.title).join(" / "), answer: text, mark: 0, max: it.max, fb: [c ? "Not answered" : "Choose one topic and write your note"], model: it.opts.map((z) => z.title + ":\n" + z.summary.join("\n")).join("\n\n") };
      const bid = mk.groups.find((g) => g.items.includes(it)).bid, r = M.mark(text, c.summary, window.SSP_FACTS[bid][c.id]);
      return { prompt: c.title, answer: text, mark: r2(Math.min(it.max, it.max * (r.correct + r.partly / 2) / r.total)), max: it.max,
        fb: [`Key points covered: ${r.correct} fully and ${r.partly} partly, out of ${r.total}.`, ...r.points.filter((p) => p.wrong.length).flatMap((p) => p.wrong)], model: c.summary.join("\n") }; }
    if (it.kind === "blanks") { const v = a || {}, x = it.x;
      const res = x.ans.map((z, k) => { const t = (v[k] || "").trim(); return { z, t, ok: !!t && [z.a, ...z.acc].some((w) => mpMatch(t, w) !== "wrong") }; });
      const got = res.filter((r) => r.ok).length;
      return { prompt: x.parts.map((t, k) => t + (k < x.ans.length ? "______" : "")).join(""), answer: res.map((r) => r.t || "-").join(" · "), mark: r2(it.max * got / res.length), max: it.max,
        fb: res.map((r) => `${r.ok ? "✓" : "✗"} ${r.z.a}`), model: x.s }; }
    if (it.kind === "verse") { const t = (a || "").trim(), r = t ? mkOverlap(t, it.sp.mid) : 0;
      return { prompt: it.sp.start + " …" + (it.sp.end ? " " + it.sp.end : "") + " (" + it.x.t + ")", answer: t, mark: r >= 0.85 ? it.max : r >= 0.5 ? it.max / 2 : 0, max: it.max,
        fb: t ? [`About ${Math.round(r * 100)}% of the missing words were right and in order.${r < 0.85 ? " Full marks need about 85%; small spelling slips are fine." : ""}`] : ["Not answered"], model: it.x.v.join("\n") }; }
    if (it.kind === "shlok") { const t = (a || "").trim(), x = it.x, got = t ? x.p.filter((p) => M.covers(t, [p.k])) : [];
      return { prompt: "Translate the shlok: " + x.v.join(" ") + " (" + x.t + ")", answer: t, mark: r2(it.max * got.length / x.p.length), max: it.max,
        fb: t ? [`${got.length} of ${x.p.length} parts of the meaning.`, ...x.p.filter((p) => !got.includes(p)).map((p) => "You didn’t mention: " + p.l)] : ["Not answered"], model: x.m }; }
    if (it.kind === "essay") { const v = a || {}, c = it.opts.find((z) => z.bid + "/" + z.id === v.pick), text = (v.t || "").trim();
      if (!c || !text) return { prompt: it.opts.map((z) => z.title).join(" / "), answer: text, mark: 0, max: it.max, fb: [c ? "Not answered" : "Choose one topic and write your essay"], model: it.opts.map((z) => z.title + " (" + z.btitle + "):\n" + z.summary.join("\n")).join("\n\n") };
      const r = M.mark(text, c.summary, window.SSP_FACTS[c.bid][c.id]);
      return { prompt: c.title + " (" + c.btitle + ")", answer: text, mark: r2(Math.min(it.max, it.max * (r.correct + r.partly / 2) / r.total)), max: it.max,
        fb: [`Key points from the chapter covered: ${r.correct} fully and ${r.partly} partly, out of ${r.total}.`, "Only the book’s points are checked. In the exam your own thoughts, examples and how well the essay reads also count.", ...r.points.filter((p) => p.wrong.length).flatMap((p) => p.wrong)], model: c.summary.join("\n") }; }
    if (it.kind === "vat") { const v = a || {}, x = it.x, tv = (v.v || "").trim(), tx = (v.x || "").trim();
      const r = tv ? mkOverlap(tv, it.sp.rest) : 0, cm = r >= 0.85 ? 2 : r >= 0.5 ? 1 : 0;
      const got = tx ? x.p.filter((p) => M.covers(tx, [p.k])) : [], miss = x.p.filter((p) => !got.includes(p)), em = r2((it.max - 2) * got.length / x.p.length);
      return { prompt: "‘" + it.sp.start + "…’ (" + x.ref + ")", answer: (tv ? "Vat: " + tv : "") + (tx ? (tv ? "\n" : "") + "Note: " + tx : ""), mark: cm + em, max: it.max,
        fb: [tv ? `Vat: about ${Math.round(r * 100)}% of the words right and in order (${cm} of 2).` : "Vat: not answered", tx ? `Note: ${got.length} of ${x.p.length} main points (${mkFmt(em)} of ${it.max - 2}).` : "Note: not answered", ...miss.map((p) => "You didn’t mention: " + p.l)],
        model: x.v + "\n\nMeaning: " + x.m + "\n\n" + x.x }; }
    return { prompt: "", answer: "", mark: 0, max: it.max, fb: [], model: "" };
  }
  async function mkSubmit() {
    const items = [], secs = {};
    mk.groups.forEach((g) => g.items.forEach((it) => { const r = mkMark(it);
      try { fmFromMock(g, it, r); } catch (e) { console.warn("Focus Mode", e); }
      items.push({ g: g.g, gt: g.q.text, sec: g.sec, id: it.id, prompt: r.prompt, answer: r.answer, mark: r.mark, max: r.max, fb: r.fb, model: r.model });
      secs[g.sec] = secs[g.sec] || { title: g.sec, score: 0, max: 0 }; secs[g.sec].score += r.mark; secs[g.sec].max += r.max; }));
    const total = items.reduce((a, x) => a + x.mark, 0), max = items.reduce((a, x) => a + x.max, 0);
    const rec = { kind: mk.paper.kind, title: mk.paper.title, examId: state.examId, bookIds: [...new Set(mk.paper.secs.flatMap((s) => s.book ? [s.book] : (s.qs[0].books || [])))].slice(0, 5), total, max,
      sections: Object.values(secs), items, paperVersion: mkPaper().version || 1 };
    mk.phase = "done";
    $("gamesBody").innerHTML = `<section class="card mk-card"><p class="row-sub">Marking&hellip;</p></section>`;
    let saved; try { saved = await mkSave(rec); } catch (e) { console.warn(e); saved = { ...rec, createdAt: Date.now(), where: "none" }; }
    mkShowResult(saved, true);
  }
  function mkShowResult(r, fresh) {
    mk.phase = "done"; mk.rec = r;
    const pct = Math.round(100 * r.total / r.max);
    const groups = []; r.items.forEach((x) => { let g = groups.find((y) => y.g === x.g && y.sec === x.sec); if (!g) groups.push(g = { g: x.g, gt: x.gt, sec: x.sec, items: [] }); g.items.push(x); });
    const nl = (t) => esc(t || "").replace(/\n/g, "<br>");
    $("gamesBody").innerHTML = `<section class="card mk-card mk-result g-enter">
        <p class="eyebrow-s">${esc(r.title)}</p>
        <p class="mk-big"><span id="mkCount" data-to="${r.total}">${fresh ? 0 : mkFmt(r.total)}</span><small> / ${r.max}</small></p>
        <p class="row-sub">${pct}% &middot; ${when(r.createdAt)}</p>
        <div class="mk-secs">${r.sections.map((s, i) => `<div class="mk-secrow"><span class="mk-sn">${esc(s.title)}</span><span class="mk-ss">${mkFmt(s.score)} / ${s.max}</span>
          <span class="mk-bar"><span style="--w:${Math.round(100 * s.score / s.max)}%; --d:${i}"></span></span></div>`).join("")}</div>
        ${fresh ? `<p class="row-sub mk-saved">${r.where === "cloud" ? "Saved to your account, so you can review it on any device." : r.where === "device" ? (account ? "Saved on this device." : "Saved on this device. Sign in to keep your mocks across devices.") : "This attempt could not be saved."}</p>` : ""}
      </section>
      <h2 class="mk-fbh">Question by question</h2>
      ${groups.map((g, gi) => `<details class="card mk-fbq"${gi === 0 ? " open" : ""}><summary><span>${esc(g.g)} <small>${esc(g.sec.replace(/^Section \d+: /, ""))}</small></span>
          <span class="mk-ss">${mkFmt(g.items.reduce((a, x) => a + x.mark, 0))} / ${g.items.reduce((a, x) => a + x.max, 0)}</span></summary>
          <p class="mk-gt">${esc(g.gt)}</p>
          ${g.items.map((x) => `<div class="mk-fbi ${x.mark >= x.max ? "ok" : x.mark > 0 ? "part" : "no"}">
            <p class="mk-q"><span>${nl(x.prompt)}</span><span class="mk-m">${mkFmt(x.mark)} / ${x.max}</span></p>
            <p class="mk-ans"><span class="ws-fbl">Your answer</span>${x.answer ? nl(x.answer) : "<em>Not answered</em>"}</p>
            ${x.fb && x.fb.length ? `<ul class="mk-fbl">${x.fb.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
            <div class="ws-what qr-model"><p class="ws-fbl">From the book</p><p>${nl(x.model)}</p></div></div>`).join("")}
        </details>`).join("")}
      <div class="mk-btns"><button type="button" class="go" data-mk="again">Take another mock</button><button type="button" class="ghost" data-mk="setup">Back to Mock Test</button></div>`;
    window.scrollTo(0, 0);
    if (fresh) flashFeedback(document.querySelector(".mk-fbq[open]"));
    const c = $("mkCount");
    if (fresh && c) { const to = +c.dataset.to, t0 = performance.now(), dur = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900;
      const step = (t) => { const k = dur ? Math.min(1, (t - t0) / dur) : 1; c.textContent = mkFmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); else c.textContent = mkFmt(to); };
      requestAnimationFrame(step); }
  }
  $("gamesBody").addEventListener("input", (e) => {
    if (mp.screen !== "mk" || mk.phase !== "test") return;
    const t = e.target, id = t.dataset.mkIn; if (!id) return;
    const it = mk.groups.flatMap((g) => g.items).find((x) => x.id === id);
    if (t.dataset.f) { mk.ans[id] = { ...(mk.ans[id] || {}), [t.dataset.f]: t.value }; }
    else if (t.dataset.line != null) { const v = mk.ans[id] || {}; const lines = (v.lines || []).slice(); lines[+t.dataset.line] = t.value; mk.ans[id] = { ...v, lines }; }
    else mk.ans[id] = t.value;
    mkRefreshNav(it);
  });
  function mkRefreshNav() {
    const nav = document.querySelector(".mk-nav"); if (nav) nav.outerHTML = mkNav();
    const top = document.querySelector(".mp-top .mp-count"), n = mk.groups.length, done = mk.groups.filter((g) => mkGroupState(g) === "full").length;
    if (top) top.textContent = `${done} / ${n} answered`;
    const bar = document.querySelector(".dt-bar span"); if (bar) bar.style.width = Math.round(100 * done / n) + "%";
  }
  $("gamesBody").addEventListener("change", (e) => {
    if (mp.screen !== "mk") return;
    const t = e.target;
    if (t.name === "mkPick") { mk.choice = t.value; const keep = window.scrollY; mkShowSetup(); window.scrollTo(0, keep); return; }
    if (mk.phase !== "test") return;
    if (t.dataset.mkTick) { const id = t.dataset.mkTick, s = new Set(mk.ans[id] || []); if (t.checked) s.add(+t.value); else s.delete(+t.value); mk.ans[id] = [...s].sort(); mkRefreshNav(); }
    if (t.dataset.mkPick) { mk.ans[t.dataset.mkPick] = { ...(mk.ans[t.dataset.mkPick] || {}), pick: t.value }; mkRefreshNav(); }
  });
  $("gamesBody").addEventListener("click", (e) => {
    const t = e.target.closest("[data-mk]");
    if (!t || mp.screen !== "mk") return;
    const a = t.dataset.mk;
    if ((a === "seq" || a === "seqclear") && mk.phase === "test") {
      const id = t.dataset.id, it = mk.groups.flatMap((g) => g.items).find((x) => x.id === id); if (!it) return;
      let sel = (mk.ans[id] || []).slice();
      if (a === "seqclear") sel = []; else { const j = +t.dataset.j, p = sel.indexOf(j); if (p >= 0) sel.splice(p, 1); else if (sel.length < 6) sel.push(j); }
      mk.ans[id] = sel;
      const g = mk.groups[mk.gi], el = document.getElementById("mkit-" + id);
      if (el && g) { el.outerHTML = mkItemHtml(g, it, g.items.indexOf(it)); const nb = document.querySelector(`#mkit-${CSS.escape(id)} [data-j="${t.dataset.j}"]`); if (nb) nb.focus(); }
      mkRefreshNav(); return;
    }
    if (a === "start") mkStart();
    else if (a === "next") mkShowGroup(mk.gi + 1, 1);
    else if (a === "prev") mkShowGroup(Math.max(0, (mk.gi < 0 ? mk.groups.length : mk.gi) - 1), -1);
    else if (a === "go") mkShowGroup(+t.dataset.i, +t.dataset.i < mk.gi ? -1 : 1);
    else if (a === "review") { mk.confirm = false; mkShowReview(); window.scrollTo(0, 0); }
    else if (a === "ask") { mk.confirm = true; mkShowReview(); }
    else if (a === "cancel") { mk.confirm = false; mkShowReview(); }
    else if (a === "submit") mkSubmit();
    else if (a === "past") { const r = (mk.past || []).find((m) => m.id === t.dataset.id); if (r) mkShowResult(r, false); }
    else if (a === "again" || a === "setup") { mkShowSetup(); window.scrollTo(0, 0); }
  });

  /* ---------- Focus Mode: what needs practice, practice rounds, review and improvement ----------
     Every wrong, skipped or partly right answer in the games and Mock Tests is kept, one record per question.
     The record is saved on this device (ssp.mistakes) and, once signed in, in Firestore at
     users/{uid}/mistakes/{id}, so it follows the user to other devices. Answering the same question
     fully right later moves it to Improved; the first answer stays for review.
     Revision tips are general study techniques, not book content. */
  const FM_KEY = "ssp.mistakes", FM_ROUND = 8, FM_PAGE = 12;
  const FM_KINDS = {
    date: { label: "Key dates", one: "key date", game: "When Was That?", tip: "Cover the date, say it aloud, then reveal it to check. Link each date to the prasang it belongs to." },
    quote: { label: "Who said it", one: "quote", game: "Who Said It?", tip: "Picture the scene. Say who is speaking, who is listening and what has just happened, then check." },
    recall: { label: "One-sentence answers", one: "question", game: "Quick Recall", tip: "Say your answer out loud in one full sentence before you type it, naming who, what and where." },
    reason: { label: "Reasons", one: "reason", game: "Quick Recall", tip: "Start your answer with “Because…” and say who acted and why, in one or two sentences." },
    spot: { label: "Wrong details", one: "sentence", game: "Spot & Fix", tip: "Read slowly and question every name, number and place: is it exactly what the book says?" },
    order: { label: "Order of events", one: "chapter", game: "Put It in Order", tip: "Retell the chapter as a short story using “first”, “then” and “after that” to fix the order." },
    piece: { label: "Key details", one: "key point", game: "The Missing Pieces", tip: "Read the key point once, cover it, write it from memory, then check every name and number." },
    tick: { label: "Tick the correct options", one: "question", game: "Focus Mode", tip: "Judge each statement on its own. One wrong name or number makes the whole statement wrong." },
    points: { label: "Five main points", one: "incident", game: "Focus Mode", tip: "Before you write, jot five one-word headings in order, then turn each one into a sentence." }
  };
  const fmHash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const fmIdOf = (kind, bid, ref) => `${kind}_${bid}_${fmHash(String(ref))}`;
  const fmClip = (s, n) => String(s == null ? "" : s).slice(0, n);
  const fmLoad = () => { try { const x = JSON.parse(store.get(FM_KEY) || "{}"); return x && typeof x === "object" ? x : {}; } catch (e) { return {}; } };
  let fmData = fmLoad();
  let fmRunImproved = 0;
  const fmSaveLocal = () => store.set(FM_KEY, JSON.stringify(fmData));
  const fmCloud = () => !!(cloud && account && cloud.saveMistake && !previewMode);
  function fmPut(id, rec) {
    fmData[id] = rec; fmSaveLocal();
    if (fmCloud()) { store.set(FM_KEY + ".uid", account.uid); cloud.saveMistake(id, rec).catch((e) => console.warn("Mistake not saved", e)); }
  }
  // A wrong, skipped or partly right answer. o: { kind, src, bid, cid, ref, prompt, answer, correct, fb, status, opts }
  function fmMiss(o) {
    if (!o || !o.bid || !o.cid || !o.ref || !FM_KINDS[o.kind]) return;
    const id = fmIdOf(o.kind, o.bid, o.ref), now = Date.now(), old = fmData[id];
    if (old && old.state === "open") return fmPut(id, { ...old, misses: (old.misses || 1) + 1, lastAt: now, updatedAt: now });
    const rec = { kind: o.kind, src: o.src, bookId: o.bid, chapterId: o.cid, ref: fmClip(o.ref, 600), prompt: fmClip(o.prompt, 1500),
      answer: fmClip(o.answer, 3000), correct: fmClip(o.correct, 4000), fb: (o.fb || []).filter(Boolean).slice(0, 12).map((x) => fmClip(x, 400)),
      status: o.status, state: "open", misses: old ? (old.misses || 1) + 1 : 1, firstAt: old ? old.firstAt : now, lastAt: now, updatedAt: now };
    if (o.opts) rec.opts = o.opts.slice(0, 6);
    fmPut(id, rec);
  }
  // A fully right answer: an open mistake for the same question moves to Improved.
  function fmHit(kind, bid, ref, answer) {
    const id = fmIdOf(kind, bid, ref), old = fmData[id];
    if (!old || old.state !== "open") return false;
    const now = Date.now();
    fmPut(id, { ...old, state: "improved", improvedAt: now, retryAnswer: fmClip(answer, 3000), updatedAt: now });
    fmRunImproved++;
    if (mp.from !== "focus" && view !== "focus") toast("Nice! That one has moved to Improved in Focus Mode.");
    return true;
  }
  const fmNote = (ok, o) => ok ? fmHit(o.kind, o.bid, o.ref, o.answer) : fmMiss(o);
  // Mock Test parts become mistakes of the matching kind, so they can be practised in the games.
  function fmFromMock(g, it, r) {
    let bid = g.bid, o = null;
    if (it.kind === "who") o = { kind: "quote", cid: it.x.c, ref: it.x.q };
    else if (it.kind === "short") o = { kind: "recall", cid: it.x.c, ref: it.x.q };
    else if (it.kind === "reason") o = { kind: "reason", cid: it.x.c, ref: it.x.q };
    else if (it.kind === "rewrite") o = { kind: "spot", cid: it.x.c, ref: it.x.s };
    else if (it.kind === "tick") o = { kind: "tick", cid: it.c.id, ref: it.c.id + ":" + it.opts.map((x) => x.t).sort().join("|"), prompt: "Tick the correct options: " + it.c.title,
      opts: it.opts.map((x) => (x.right ? { t: x.t, ok: !!x.ok, right: x.right } : { t: x.t, ok: !!x.ok })) };
    else if (it.kind === "points") { const a = mk.ans[it.id] || {}, c = it.opts.find((z) => z.id === a.pick) || it.opts[0]; o = { kind: "points", cid: c.id, ref: c.id, prompt: "Write five main points: " + c.title }; }
    else if (it.kind === "note") { const a = mk.ans[it.id] || {}, c = it.opts.find((z) => z.id === a.pick) || it.opts[0]; o = { kind: "points", cid: c.id, ref: c.id, prompt: "Write five main points: " + c.title }; }
    else if (it.kind === "essay") { const a = mk.ans[it.id] || {}, c = it.opts.find((z) => z.bid + "/" + z.id === a.pick); if (!c) return;
      bid = c.bid; o = { kind: "points", cid: c.id, ref: c.id, prompt: "Write five main points: " + c.title }; }
    if (!o) return;
    const ok = r.mark >= r.max;
    const lines = (t) => it.kind === "tick" ? String(t || "").split(" | ").join("\n") : t;
    o = { prompt: r.prompt, ...o, src: "mk", bid, answer: lines(r.answer), correct: lines(r.model), fb: r.fb, status: r.mark > 0 ? "partly" : r.answer ? "wrong" : "skipped" };
    fmNote(ok, o);
  }
  /* Sync with the account: newest copy of each record wins; records only on this device are uploaded. */
  async function fmSync() {
    if (!fmCloud()) return false;
    const owner = store.get(FM_KEY + ".uid");
    if (owner && owner !== account.uid) { fmData = {}; fmSaveLocal(); }   // another account's records on a shared device
    let remote;
    try { remote = await cloud.listMistakes(); } catch (e) { console.warn("Mistakes", e); return false; }
    const R = {}; remote.forEach((x) => { const { id, ...rec } = x; R[id] = rec; });
    for (const [id, rec] of Object.entries(R)) { const l = fmData[id]; if (!l || (rec.updatedAt || 0) >= (l.updatedAt || 0)) fmData[id] = rec; }
    for (const [id, rec] of Object.entries(fmData)) {
      if (!R[id] || (rec.updatedAt || 0) > (R[id].updatedAt || 0)) await cloud.saveMistake(id, rec).catch((e) => console.warn("Mistake upload", e));
    }
    store.set(FM_KEY + ".uid", account.uid);
    fmSaveLocal();
    return true;
  }

  const fm = { tab: "open", book: "", ch: "", kind: "", shown: FM_PAGE, syncing: false };
  const fmAll = () => Object.entries(fmData).map(([id, r]) => ({ id, ...r })).filter((r) => book(r.bookId) && FM_KINDS[r.kind]);
  const fmChap = (r) => { const b = book(r.bookId); return b ? chaptersOf(b).find((c) => c.id === r.chapterId) || null : null; };
  const fmCount = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const nlx = (t) => esc(t || "").replace(/\n/g, "<br>");

  function openFocus() {
    show("focus");
    if (fmCloud() && !fm.syncing) {
      fm.syncing = true;
      fmSync().then((ok) => { fm.syncing = false; if (ok && view === "focus") renderFocus(true); });
    }
  }
  function fmGroups(list, keyOf) {
    const m = new Map();
    list.forEach((r) => { const k = keyOf(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
    return [...m.entries()].map(([k, l]) => ({ k, list: l })).sort((a, b) => b.list.length - a.list.length);
  }
  function renderFocus(keepScroll) {
    const y = window.scrollY;
    const all = fmAll(), open = all.filter((r) => r.state === "open"), imp = all.filter((r) => r.state === "improved");
    const body = $("focusBody");
    const head = `<h1>Focus Mode</h1><p class="lede">See what needs practice and jump straight into a revision round.</p>`;
    if (!all.length) {
      body.innerHTML = `${head}
        <section class="card fm-empty g-enter">
          <span class="fm-emptyicon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg></span>
          <h2>No mistakes saved yet</h2>
          <p class="row-sub">When you get an answer wrong, skip it or get it partly right in the Games or a Mock Test, it appears here so you can practise it.</p>
          <div class="fm-emptybtns"><button type="button" class="go" data-fm="games">Go to Games</button>
          ${GAMES.find((g) => g.id === "mk").ready() ? `<button type="button" class="ghost" data-fm="mock">Take a Mock Test</button>` : ""}</div>
        </section>`;
      return;
    }
    const kinds = fmGroups(open, (r) => r.kind);
    const chs = fmGroups(open, (r) => r.bookId + "|" + r.chapterId).slice(0, 5);
    const bks = fmGroups(open, (r) => r.bookId);
    const top = kinds[0];
    let hero;
    if (top) {
      const K = FM_KINDS[top.k], tb = fmGroups(top.list, (r) => r.bookId)[0], n = Math.min(FM_ROUND, tb.list.length);
      const where = top.k === "order" ? "one chapter" : top.k === "piece" ? "one chapter&rsquo;s key points" : `up to ${fmCount(n, K.one)}`;
      hero = `<section class="card fm-hero g-enter">
          <p class="eyebrow-s">Needs the most practice</p>
          <h2>${esc(K.label)} <span class="fm-heron">${top.list.length} to practise</span></h2>
          <p class="row-sub">A short round of ${where} from ${esc(book(tb.k).title)}${K.game !== "Focus Mode" ? `, in ${esc(K.game)}` : ""}.</p>
          <p class="fm-tip"><span class="fm-tipi" aria-hidden="true">💡</span><span><strong>Try this:</strong> ${esc(K.tip)}</span></p>
          <button type="button" class="go" data-fm="go" data-kind="${top.k}">Practise my mistakes &rarr;</button>
        </section>`;
    } else {
      hero = `<section class="card fm-hero fm-clear g-enter"><h2>🎉 Nothing left to practise</h2>
          <p class="row-sub">Every mistake you saved has been answered fully right since. Keep playing the Games or take a Mock Test to find more to work on.</p>
          <div class="fm-emptybtns"><button type="button" class="go" data-fm="games">Go to Games</button></div></section>`;
    }
    const maxK = kinds.length ? kinds[0].list.length : 1, maxB = bks.length ? bks[0].list.length : 1;
    const struggle = open.length ? `<div class="fm-grid">
        <section class="card fm-types">
          <h2>By question type</h2>
          <ul class="fm-tlist">${kinds.map((g) => { const K = FM_KINDS[g.k]; return `<li>
            <div class="fm-trow"><span class="fm-tname">${esc(K.label)}</span><span class="fm-tn">${g.list.length}</span></div>
            <span class="fm-bar" aria-hidden="true"><span style="--w:${Math.round(100 * g.list.length / maxK)}%"></span></span>
            <div class="fm-tact"><details class="fm-tipd"><summary>💡 Revision tip</summary><p>${esc(K.tip)}</p></details>
            <button type="button" class="ghost fm-tgo" data-fm="go" data-kind="${g.k}" aria-label="Practise ${esc(K.label.toLowerCase())}${K.game !== "Focus Mode" ? " in " + esc(K.game) : ""}">Practise &rarr;</button></div>
            <p class="fm-tin">${K.game !== "Focus Mode" ? `Plays in ${esc(K.game)}` : "Plays here in Focus Mode"}</p></li>`; }).join("")}</ul>
        </section>
        <div class="fm-side">
          <section class="card fm-chs"><h2>Chapters to revisit</h2>
            <ul class="fm-clist">${chs.map((g) => { const r = g.list[0], c = fmChap(r); return `<li><button type="button" class="fm-crow" data-fm="ch" data-b="${esc(r.bookId)}" data-c="${esc(r.chapterId)}">
              <span><span class="fm-cname">Chapter ${c ? c.n : ""}: ${esc(c ? c.title : r.chapterId)}</span>${books().length > 1 ? `<span class="row-sub">${esc(book(r.bookId).title)}</span>` : ""}</span>
              <span class="fm-cn">${g.list.length}</span></button></li>`; }).join("")}</ul>
            <p class="row-sub fm-chint">Tap a chapter to review its mistakes.</p>
          </section>
          ${bks.length > 1 ? `<section class="card fm-bks"><h2>By book</h2>${bks.map((g) => `<div class="fm-trow"><span class="fm-tname">${esc(book(g.k).title)}</span><span class="fm-tn">${g.list.length}</span></div>
            <span class="fm-bar" aria-hidden="true"><span style="--w:${Math.round(100 * g.list.length / maxB)}%"></span></span>`).join("")}</section>` : ""}
        </div>
      </div>` : "";
    body.innerHTML = `${head}
      <div class="fm-stats">
        <div class="mp-stat ${open.length ? "bad" : "neutral"}"><b>${open.length}</b><span>To practise</span></div>
        <div class="mp-stat ${imp.length ? "good" : "neutral"}"><b>${imp.length}</b><span>Improved</span></div>
        <div class="mp-stat neutral"><b>${new Set(open.map((r) => r.bookId + "|" + r.chapterId)).size}</b><span>Chapters to revisit</span></div>
      </div>
      ${hero}
      ${struggle}
      <section class="fm-review" id="fmReview"></section>`;
    renderFocusReview();
    if (keepScroll) window.scrollTo(0, y);
  }
  function renderFocusReview() {
    const box = $("fmReview"); if (!box) return;
    const all = fmAll(), list0 = all.filter((r) => r.state === (fm.tab === "open" ? "open" : "improved"));
    const nOpen = all.filter((r) => r.state === "open").length, nImp = all.length - nOpen;
    if (fm.book && !book(fm.book)) fm.book = "";
    const bkList = books().filter((b) => all.some((r) => r.bookId === b.id));
    const effB = fm.book || (bkList.length === 1 ? bkList[0].id : "");
    const chList = effB ? chaptersOf(book(effB)).filter((c) => all.some((r) => r.bookId === effB && r.chapterId === c.id)) : [];
    if (fm.ch && !chList.some((c) => c.id === fm.ch)) fm.ch = "";
    const kList = Object.keys(FM_KINDS).filter((k) => all.some((r) => r.kind === k));
    const list = list0.filter((r) => (!effB || r.bookId === effB) && (!fm.ch || r.chapterId === fm.ch) && (!fm.kind || r.kind === fm.kind))
      .sort((a, b) => fm.tab === "open" ? (b.lastAt - a.lastAt) : (b.improvedAt - a.improvedAt));
    const sel = (id, label, cur, opts, allLabel, off) => `<label class="fm-f"><span class="lbl">${label}</span><select id="${id}"${off ? " disabled" : ""}>
        <option value="">${allLabel}</option>${opts.map(([v, t]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
    const stat = { wrong: "Wrong", partly: "Partly right", skipped: "Skipped" };
    const item = (r) => { const K = FM_KINDS[r.kind], c = fmChap(r);
      return `<li><details class="card fm-item ${r.state}"><summary>
          <span class="fm-itags"><span class="fm-tag">${esc(K.label)}</span><span class="fm-ich">${bkList.length > 1 && !effB ? esc(book(r.bookId).title) + " &middot; " : ""}Chapter ${c ? c.n : "?"}</span>
            ${r.state === "improved" ? `<span class="fm-tag ok">${TICK}Improved</span>` : `<span class="fm-tag ${r.status}">${stat[r.status] || "Wrong"}</span>${r.misses > 1 ? `<span class="fm-miss">missed ${r.misses} times</span>` : ""}`}</span>
          <span class="fm-ip">${esc(r.prompt)}</span>
          <svg class="fm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
        <div class="fm-ibody">
          <div class="fm-ans"><p class="ws-fbl">${r.state === "improved" ? "Your first answer" : "Your answer"} <span class="fm-when">${when(r.firstAt)}</span></p><p>${r.answer ? nlx(r.answer) : "<em>Not answered</em>"}</p></div>
          ${r.fb && r.fb.length ? `<ul class="mk-fbl fm-fb">${r.fb.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
          ${r.state === "improved" ? `<div class="fm-ans fm-retry"><p class="ws-fbl">${TICK} Fully right on retry <span class="fm-when">${when(r.improvedAt)}</span></p><p>${nlx(r.retryAnswer || "")}</p></div>` : ""}
          <div class="ws-what qr-model"><p class="ws-fbl">From the book</p><p>${nlx(r.correct)}</p></div>
          <button type="button" class="${r.state === "open" ? "go" : "ghost"} fm-rbtn" data-fm="retry" data-id="${esc(r.id)}">${r.state === "open" ? "Retry this" : "Practise it again"}${K.game !== "Focus Mode" ? ` <span class="fm-in">in ${esc(K.game)}</span>` : ""}</button>
        </div></details></li>`; };
    box.innerHTML = `<h2 class="fm-rh">Review your mistakes</h2>
      <div class="fm-tabs" role="group" aria-label="Show">
        <button type="button" class="fm-tab${fm.tab === "open" ? " on" : ""}" data-fm="tab" data-t="open" aria-pressed="${fm.tab === "open"}">To practise <span>${nOpen}</span></button>
        <button type="button" class="fm-tab${fm.tab === "imp" ? " on" : ""}" data-fm="tab" data-t="imp" aria-pressed="${fm.tab === "imp"}">Improved <span>${nImp}</span></button>
      </div>
      <div class="fm-filters">
        ${sel("fmBook", "Book", effB, bkList.map((b) => [b.id, b.title]), "All books", bkList.length < 2)}
        ${sel("fmCh", "Chapter", fm.ch, chList.map((c) => [c.id, `Chapter ${c.n}: ${c.title}`]), effB ? "All chapters" : "Choose a book first", !effB)}
        ${sel("fmKind", "Question type", fm.kind, kList.map((k) => [k, FM_KINDS[k].label]), "All types")}
      </div>
      ${fm.book || fm.ch || fm.kind ? `<button type="button" class="linkbtn fm-clear" data-fm="clear">Clear filters</button>` : ""}
      ${list.length ? `<ul class="fm-list">${list.slice(0, fm.shown).map(item).join("")}</ul>
        ${list.length > fm.shown ? `<button type="button" class="ghost fm-more" data-fm="more">Show more (${list.length - fm.shown} left)</button>` : ""}`
        : `<p class="row-sub fm-none">${list0.length ? "Nothing matches these filters." : fm.tab === "open" ? "Nothing to practise right now." : "Nothing here yet. Questions you get fully right on a retry move here."}</p>`}`;
  }

  /* Practice rounds. Each kind goes to the game it came from; one book per round. */
  function fmPractise(list) {
    if (!list.length) return;
    const kind = list[0].kind;
    const bid = fmGroups(list, (r) => r.bookId)[0].k;
    const L = list.filter((r) => r.bookId === bid).sort((a, b) => (b.misses - a.misses) || (a.lastAt - b.lastAt));
    const refs = new Set(L.map((r) => r.ref));
    const pick = (items, key) => dtShuffle(items.filter((x) => refs.has(key(x)))).slice(0, FM_ROUND);
    fmRunImproved = 0;
    const go = (screen, start) => { show("games"); mp.from = "focus"; mp.screen = screen; renderChrome(); start(); window.scrollTo(0, 0); };
    const none = () => toast("These questions are no longer in the game, so they can’t be practised there.");
    if (kind === "recall" || kind === "reason") {
      const items = pick(kind === "recall" ? qrQuestions(bid) : mkReasons(bid), (q) => q.q).map((q) => ({ ...q, fk: kind }));
      if (!items.length) return none();
      qr.bid = bid; return go("qr", () => qrBegin(items));
    }
    if (kind === "quote") {
      const items = pick(wsQuotes(bid), (q) => q.q); if (!items.length) return none();
      ws.bid = bid; ws.diff = L.some((r) => r.src === "mk") ? "hard" : "medium"; return go("ws", () => wsBegin(items));
    }
    if (kind === "date") {
      const items = pick(dtEntries(bid), (e) => e.d + "|" + e.p); if (!items.length) return none();
      dt.bid = bid; dt.cards = items.slice().sort((a, b) => a.n - b.n); return go("dt", () => dtStartRecall(items, 1));
    }
    if (kind === "spot") {
      const items = pick(sfItems(bid), (q) => q.s); if (!items.length) return none();
      sf.bid = bid; return go("sf", () => sfBegin(items));
    }
    if (kind === "order") {
      const cid = L[0].chapterId; if (odEvents(bid, cid).length < OD_MIN) return none();
      od.bid = bid; od.cid = cid; return go("od", () => odStart());
    }
    if (kind === "piece") {
      const cg = fmGroups(L, (r) => r.chapterId)[0], cid = cg.k, idx = new Set(cg.list.map((r) => +String(r.ref).split(":")[1]));
      const c = chaptersOf(book(bid)).find((x) => x.id === cid); if (!c || !c.summary) return none();
      const pool = mpBuildPool(bid, cid, null).filter((p) => idx.has(p.i)); if (!pool.length) return none();
      mp.bid = bid; mp.cid = cid; return go("play", () => mpStart(pool, false));
    }
    if (kind === "tick" || kind === "points") { show("focus"); return fiStart(L.slice(0, 5)); }
  }
  // Shown at the end of a practice round inside a game.
  function fmDoneHook() {
    if (mp.from !== "focus") return;
    const box = $("gamesBody").querySelector(".mp-done, .od-result"); if (!box || box.querySelector('[data-fm="back"]')) return;
    box.querySelectorAll('[data-qr="again"],[data-ws="again"],[data-sf="again"],[data-qr="setup"],[data-ws="setup"],[data-sf="setup"],[data-dt="setup"],[data-mp="setup"],[data-od="setup"]').forEach((b) => b.remove());
    const n = fmRunImproved;
    box.insertAdjacentHTML("beforeend", `${n ? `<p class="fm-impnote">${TICK}${n} moved to Improved</p>` : ""}<button type="button" class="${box.querySelector(".go") ? "ghost" : "go"}" data-fm="back">Back to Focus Mode</button>`);
  }

  /* Tick-the-options and five-main-points questions are retried here, in the Mock Test style. */
  const fi = { list: [], i: 0, done: false, results: [] };
  function fiStart(list) { fi.list = list; fi.i = 0; fi.results = []; fiShow(); }
  function fiShow() {
    fi.done = false;
    const r = fi.list[fi.i], c = fmChap(r), K = FM_KINDS[r.kind], n = fi.list.length;
    let q;
    if (r.kind === "tick") q = `<h2 class="qr-q">Tick the correct statements</h2>
        <div class="opts compact mk-ticks">${(r.opts || []).map((o, j) => `<label class="opt mk-tick"><input type="checkbox" data-fi-tick value="${j}"><span class="mk-box" aria-hidden="true">${TICK}</span><span class="opt-text"><span class="title">${esc(o.t)}</span></span></label>`).join("")}</div>`;
    else q = `<h2 class="qr-q">Write five main points</h2><p class="row-sub fi-sub">${esc(c ? c.title : "")}</p>
        ${[0, 1, 2, 3, 4].map((j) => `<label class="mk-line"><span class="mk-n">${j + 1}.</span><textarea class="qr-in mk-in" rows="2" data-fi-line="${j}" aria-label="Point ${j + 1}"></textarea></label>`).join("")}`;
    $("focusBody").innerHTML = `<div class="mp-top"><span class="eyebrow-s">Focus Mode &middot; ${esc(K.label)}<span class="mp-book">${esc(book(r.bookId).title)}</span></span><span class="mp-count">${fi.i + 1} / ${n}</span></div>
      <div class="dt-bar" aria-hidden="true"><span style="width:${Math.round(100 * fi.i / n)}%"></span></div>
      <p class="ws-ch qr-ch">Chapter ${c ? c.n : "?"} &middot; ${esc(c ? c.title : "")}</p>
      <section class="card qr-card fi-card g-enter">${q}
        <p class="fm-tip"><span class="fm-tipi" aria-hidden="true">💡</span><span>${esc(K.tip)}</span></p>
        <div id="fiRes"><button type="button" class="go" data-fm="ficheck">Check</button></div></section>`;
    window.scrollTo(0, 0);
  }
  function fiCheck() {
    const r = fi.list[fi.i], M = window.SSPMarking;
    let ok, answer, fb, model = r.correct;
    if (r.kind === "tick") {
      const sel = [...document.querySelectorAll("[data-fi-tick]:checked")].map((x) => +x.value), O = r.opts || [];
      ok = O.every((o, j) => !!o.ok === sel.includes(j));
      answer = sel.map((j) => O[j].t).join("\n"); model = O.filter((o) => o.ok).map((o) => o.t).join("\n");
      fb = O.map((o, j) => `${!!o.ok === sel.includes(j) ? "✓" : "✗"} ${o.ok ? "Correct" : "Incorrect"}${sel.includes(j) ? " (you ticked it)" : ""}: ${o.t}${!o.ok && o.right ? ` (Book: ${o.right})` : ""}`);
      document.querySelectorAll("[data-fi-tick]").forEach((x) => { x.disabled = true; });
    } else {
      const lines = [...document.querySelectorAll("[data-fi-line]")].map((x) => x.value.trim()).filter(Boolean), c = fmChap(r);
      const F = ((window.SSP_FACTS || {})[r.bookId] || {})[r.chapterId];
      answer = lines.map((x, j) => `${j + 1}. ${x}`).join("\n");
      if (!c || !F || !M || !lines.length) { ok = false; fb = [lines.length ? "This chapter can’t be marked yet." : "Not answered"]; }
      else { const m = M.mark(lines.join(". "), c.summary, F), sc = Math.min(5, m.correct + m.partly / 2);
        ok = sc >= 5; fb = [`Key points covered: ${m.correct} fully, ${m.partly} partly (5 needed for full marks).`, ...m.points.filter((p) => p.wrong.length).flatMap((p) => p.wrong)]; model = c.summary.join("\n"); }
      document.querySelectorAll("[data-fi-line]").forEach((x) => { x.readOnly = true; });
    }
    fi.done = true;
    const improved = ok && fmHit(r.kind, r.bookId, r.ref, answer);
    if (!ok) fmMiss({ kind: r.kind, src: r.src, bid: r.bookId, cid: r.chapterId, ref: r.ref, prompt: r.prompt, answer, correct: model, fb, status: "wrong", opts: r.opts });
    fi.results.push({ ok, improved });
    const last = fi.i === fi.list.length - 1;
    $("fiRes").innerHTML = `<div class="qr-result" aria-live="polite">
        <div class="qr-verdict ${ok ? "ok" : "no"}"><span class="ws-ic">${ok ? TICK : CROSS}</span><div><p class="qr-vh">${ok ? "Fully right" : "Not quite"}</p>${improved ? "<p>Moved to Improved.</p>" : ""}</div></div>
        <ul class="mk-fbl fm-fb">${fb.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
        <div class="ws-what qr-model"><p class="ws-fbl">From the book</p><p>${nlx(model)}</p></div>
        <button type="button" class="go" data-fm="finext">${last ? "Finish &rarr;" : "Next question &rarr;"}</button></div>`;
    const bar = document.querySelector("#focusBody .dt-bar span"); if (bar) bar.style.width = Math.round(100 * (fi.i + 1) / fi.list.length) + "%";
    flashFeedback($("fiRes"));
  }
  function fiDone() {
    const n = fi.results.length, ok = fi.results.filter((x) => x.ok).length, imp = fi.results.filter((x) => x.improved).length;
    $("focusBody").innerHTML = `<section class="card mp-done ws-done g-enter"><h2>${ok === n ? "🎉 All fully right!" : "Round complete"}</h2>
        <p class="ws-final">${ok} <span>/ ${n} fully right</span></p>
        ${imp ? `<p class="fm-impnote">${TICK}${imp} moved to Improved</p>` : ""}
        <button type="button" class="go" data-fm="back">Back to Focus Mode</button></section>`;
    window.scrollTo(0, 0);
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-fm]");
    if (!t || (view !== "focus" && view !== "games")) return;
    const a = t.dataset.fm;
    if (a === "back") { show("focus"); return; }
    if (view !== "focus") return;
    if (a === "games") openGames();
    else if (a === "mock") { openGames(); GAMES.find((g) => g.id === "mk").open(); }
    else if (a === "go") fmPractise(fmAll().filter((r) => r.state === "open" && r.kind === t.dataset.kind));
    else if (a === "retry") { const r = fmAll().find((x) => x.id === t.dataset.id); if (r) fmPractise([r]); }
    else if (a === "tab") { fm.tab = t.dataset.t; fm.shown = FM_PAGE; renderFocusReview(); }
    else if (a === "ch") { fm.tab = "open"; fm.book = t.dataset.b; fm.ch = t.dataset.c; fm.kind = ""; fm.shown = FM_PAGE; renderFocusReview();
      const rv = $("fmReview"); if (rv) rv.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
    else if (a === "clear") { fm.book = ""; fm.ch = ""; fm.kind = ""; renderFocusReview(); }
    else if (a === "more") { fm.shown += FM_PAGE; renderFocusReview(); }
    else if (a === "ficheck") { if (!fi.done) fiCheck(); }
    else if (a === "finext") { fi.i++; if (fi.i < fi.list.length) fiShow(); else fiDone(); }
  });
  $("focusBody").addEventListener("change", (e) => {
    const id = e.target.id;
    if (id === "fmBook") { fm.book = e.target.value; fm.ch = ""; }
    else if (id === "fmCh") fm.ch = e.target.value;
    else if (id === "fmKind") fm.kind = e.target.value;
    else return;
    fm.shown = FM_PAGE; renderFocusReview();
    const f = $(id); if (f) f.focus({ preventScroll: true });
  });

  /* ---------- Settings ---------- */
  function renderSettings() {
    applyBook();
    const list = books();
    $("settingsBody").innerHTML = `
      <section class="card group">
        <h2><label for="sName">Your name</label></h2>
        <input id="sName" type="text" maxlength="60" autocomplete="given-name" value="${esc(state.name)}">
      </section>

      <section class="card group">
        <h2>Reading</h2>
        <label class="lbl" for="sExam">Exam</label>
        <select id="sExam">${state.examId ? "" : '<option value="" selected disabled>Choose an exam</option>'}${DATA.exams.map((x) => `<option value="${esc(x.id)}"${x.id === state.examId ? " selected" : ""}${x.comingSoon ? " disabled" : ""}>${esc(x.name)}${x.comingSoon ? " (coming soon)" : ""}</option>`).join("")}</select>
        ${list.length ? `<p class="lbl">Your books</p>
        <div class="opts">${list.map((x) => statusRow(x, true)).join("")}</div>
        <label class="lbl" for="sBook">Focus book for your daily goal</label>
        <select id="sBook">${state.currentBookId ? "" : '<option value="" selected disabled>Choose a book</option>'}${list.filter((x) => !state.finishedBookIds.includes(x.id)).map((x) => `<option value="${esc(x.id)}"${x.id === state.currentBookId ? " selected" : ""}>${esc(x.title)}</option>`).join("")}</select>` : ""}
      </section>

      <section class="card group">
        <h2>Daily goal</h2>
        ${stepper("sGoalOut")}
      </section>


      <section class="card group">
        <h2>Account</h2>
        ${!cloud ? `<p class="row-sub">Sign-in isn&rsquo;t available right now, so your plan is saved on this device only.</p>`
          : account ? `<p class="row-sub">Signed in${account.email ? " as " + esc(account.email) : ""}. Your plan syncs across your devices.</p>
              ${account.email && !account.verified ? `<p class="row-sub">Please check your inbox for the email to verify your address.</p>` : ""}
              <button type="button" class="ghost" id="sSignOut">Sign out</button>`
          : `<p class="row-sub">Your plan is saved on this device only. Sign in to save your progress and use the full features of the app on any device.</p>
              <button type="button" class="go" id="sSignIn">Sign in or create account</button>`}
      </section>`;
  }
  $("authBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-auth],[data-auth-mode]");
    if (b) handleAuthClick(b, authReturn === "settings" || authReturn === "home" ? authReturn : "name");
  });
  $("authBody").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); $("authBody").querySelector('[data-auth="email"]').click(); }
  });

  const sb = $("settingsBody");
  sb.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "sName") { state.name = t.value; save(); }
    if (t.id === "sTime" && t.value) { state.reminder.time = t.value; save(); }
  });
  sb.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "sExam") {
      // Chapter progress, book statuses, Brain Dumps, mock tests and Focus Mode are all kept per book,
      // so switching to another exam and back keeps everything.
      state.examId = t.value;
      const rd = inExam(state.readingBookIds), fin = inExam(state.finishedBookIds);
      state.started = rd.length + fin.length > 0;
      const nb = book(rd[0]) || (state.started ? books().find((x) => !fin.includes(x.id)) : firstBook()) || null;
      state.currentBookId = nb ? nb.id : null;
      toast(state.started ? "Exam changed. Your progress for this exam is still here." : "Exam changed. You\u2019ll start with " + (firstBook() ? firstBook().title : "the first book") + ".");
save(); applyBook(); renderSettings(); return;
    }
    if (t.id === "sBook") {
      state.currentBookId = t.value;
      if (!state.readingBookIds.includes(t.value)) setStatusDirect(t.value, "reading");
      state.started = true;
      save(); renderSettings(); return;
    }
  });
  sb.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.st) {
      const keep = state.currentBookId;
      setStatus(b.dataset.book, b.dataset.st);
      if (!state.currentBookId && keep && state.readingBookIds.includes(keep)) state.currentBookId = keep;
      if (inExam(state.readingBookIds).length || inExam(state.finishedBookIds).length) state.started = true;
      save(); renderSettings();
      return;
    }
    if (b.dataset.goal) {
      state.dailyGoal = clampGoal(state.dailyGoal + Number(b.dataset.goal)); save();
      $("sGoalOut").innerHTML = goalText();
    } else if (b.id === "sRemind") {
      state.reminder.enabled = !state.reminder.enabled; save();
      if (state.reminder.enabled && !devicePush()) await turnOnDevicePush();
      renderSettings();
    } else if (b.id === "sDevice") {
      if (devicePush()) await turnOffDevicePush(); else await turnOnDevicePush();
      renderSettings();
    } else if (b.id === "sSignIn") {
      openAuth("signin", "settings");
    } else if (b.id === "sSignOut") {
      await turnOffDevicePush();
      await cloud.signOut();
      account = null;
      store.del("ssp.plan"); state = clone(DEFAULT); step = 0;
      toast("Signed out.");
      show("setup");
    }
  });

  /* ---------- Opening screen ---------- */
  const splash = $("splash");
  let opened = false;
  function openApp() {
    if (opened) return;
    opened = true;
    $("app").hidden = false;
    show(state.setupComplete ? "home" : "setup");
    splash.classList.add("out");
    setTimeout(() => { splash.hidden = true; }, 550);
  }
  splash.addEventListener("click", openApp);
  splash.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openApp(); }
  });
  splash.focus({ preventScroll: true });

  setTheme(theme(), false);

  /* ---------- Offline support (PWA) ---------- */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
  }
}

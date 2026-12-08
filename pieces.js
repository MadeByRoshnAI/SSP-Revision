/* The Missing Pieces: choosing a round (no design yet; used by the game screens).
   fromAttempt  builds a round from the details a Brain Dump missed, mixed up or only partly remembered.
   fromChapter  builds a round on a chapter's key details, without a Brain Dump.
   check        compares a typed answer with the book's answer (capitals, spaces and small slips forgiven). */
(function () {
  const all = (bid, cid) => (((window.SSP_PIECES || {})[bid] || {})[cid] || []);
  const facts = (bid, cid) => (((window.SSP_FACTS || {})[bid] || {})[cid] || []);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function fromAttempt(bid, cid, feedback, size = 5) {
    const F = facts(bid, cid), scored = [];
    all(bid, cid).forEach((pc) => {
      const fb = feedback[pc.p];
      if (!fb || fb.status === "correct") return;
      const label = pc.fact >= 0 && F[pc.p] && F[pc.p][pc.fact] ? F[pc.p][pc.fact].label : null;
      let score = 1;                                                   // a detail from a point they didn't fully get
      if (label && fb.missed.includes(label)) score = 3;               // the exact fact they missed
      if (label && fb.wrong.length && !fb.got.includes(label)) score = Math.max(score, 3);   // a fact they mixed up
      if (fb.status === "partly" && pc.ask === "where") score += 1;   // knew what happened, forgot where
      scored.push({ pc, score });
    });
    return shuffle(scored).sort((a, b) => b.score - a.score).slice(0, size).map((x) => x.pc);
  }

  function fromChapter(bid, cid, size = 5) {
    // One detail per key point first, so the round covers the whole chapter.
    const byPoint = {};
    shuffle(all(bid, cid)).forEach((pc) => { (byPoint[pc.p] = byPoint[pc.p] || []).push(pc); });
    const round = [];
    while (round.length < size && Object.values(byPoint).some((l) => l.length))
      shuffle(Object.keys(byPoint)).forEach((k) => { if (round.length < size && byPoint[k].length) round.push(byPoint[k].shift()); });
    return round.sort((a, b) => a.p - b.p);
  }

  const clean = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/\b(the|a|an)\b/g, " ").replace(/[^a-z0-9.]+/g, " ").replace(/\.(?!\d)/g, "").trim();
  function lev(a, b) {
    const m = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
    return m[b.length];
  }
  function check(pc, typed) {
    const u = clean(typed);
    if (!u) return false;
    return [pc.answer, ...pc.accept].some((a) => {
      const x = clean(a);
      if (u === x) return true;
      if (/\d/.test(x) || /\d/.test(u)) return false;                // numbers and dates must be exact
      const t = x.length >= 8 ? 2 : x.length >= 5 ? 1 : 0;            // small spelling slips
      return lev(u, x) <= t;
    });
  }

  window.SSPPieces = { fromAttempt, fromChapter, check };
})();

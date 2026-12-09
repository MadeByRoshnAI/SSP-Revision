/* Brain Dump marking, done entirely in the browser (no backend, no AI service).

   Each key point of a chapter is broken into checked facts (content/<book>-facts.js), all from the textbook.
   For each fact the marker looks for it in the student's own words, and also looks for known mix-ups.
     correct  every required fact is there and nothing is mixed up
     partly   some facts are there, or a detail is mixed up (the feedback says exactly which)
     missed   none of the point is there (the feedback shows the key point from the chapter)
   Forgiving of: capitals, punctuation, word endings, small spelling slips, number words
   ("two and a half" = 2.5), short names (Rampratap), word order and bullet points.
*/
(function () {
  const VERSION = 2;
  const strip = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’‘`]/g, "'").toLowerCase();
  const NUMW = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
    eleven: "11", twelve: "12", fourteen: "14", sixteen: "16", eighteen: "18", twenty: "20", thirty: "30", hundred: "100", thousand: "1000",
    first: "1st", second: "2nd", third: "3rd" };
  // Everyday words that mean the same person in this book.
  const SYNONYMS = [
    ["bhaktimata", "mother", "mum", "mom", "mataji", "maa", "mummy"],
    ["dharmadev", "father", "dad", "pitaji", "daddy"],
    ["suvasinibhabhi", "suvasini", "bhabhi"],
    ["rampratapbhai", "rampratap"],
    ["ghanshyam", "bhagwan", "maharaj"]
  ];
  const SYN = {};
  SYNONYMS.forEach((g) => g.forEach((w) => { SYN[w] = g; }));

  function norm(s) {
    s = strip(s)
      .replace(/(two|2)[- ]and[- ]a[- ]half|2\.5|2 1\/2|2½/g, " 2.5 ")
      .replace(/(\d),(\d{3})/g, "$1$2")
      .replace(/(\d)(am|pm|th|st|nd|rd)\b/g, "$1 $2")
      .replace(/n't\b/g, " not").replace(/'s\b/g, "");
    return (s.match(/[a-z]+|\d+(?:\.\d+)?/g) || []).map((w) => NUMW[w] || w);
  }
  function stem(w) {
    if (/^\d/.test(w)) return w;
    if (w.length <= 4) return w.length === 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;   // days -> day
    const r = w.replace(/ies$/, "y").replace(/(ing|ed|es|s|ly)$/, "");
    return /([bdgmnprt])\1$/.test(r) ? r.slice(0, -1) : r;   // slapped -> slap, stopping -> stop
  }
  function lev(a, b) {
    const m = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let p = m[0]; m[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; }
    }
    return m[b.length];
  }

  /* Names from the books (Roshni's rule): one person's or place's name is never a spelling slip of another's,
     even when they end the same way (-anand, -das, -bhai...). Names = words that are capitalised everywhere
     they appear in the loaded books (summaries, titles, quotes and people lists). Built once, on first use. */
  let NAMES = null;
  function nameSet() {
    if (NAMES) return NAMES;
    const cap = new Set(), low = new Set();
    const add = (txt) => String(txt || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'")
      .split(/[^A-Za-z']+/).forEach((w) => { w = w.replace(/'s$|'/g, ""); if (w.length < 3) return; (/^[A-Z]/.test(w) ? cap : low).add(w.toLowerCase()); });
    const C = window.SSP_CONTENT || {};
    Object.values(C).forEach((b) => (b.chapters || []).forEach((c) => { add(c.title); (c.summary || []).forEach(add); }));
    (window.SSP_PEOPLE ? Object.values(window.SSP_PEOPLE) : []).forEach((p) => { add(p.n || p.name); (p.a || []).forEach(add); });
    NAMES = new Set([...cap].filter((w) => !low.has(w)));
    return NAMES;
  }
  /* True when the typed word u is really a different name from the book's word a, not a slip of it. */
  function nameClash(a, u) {
    a = strip(a).replace(/[^a-z]/g, ""); u = strip(u).replace(/[^a-z]/g, "");
    if (!a || !u || a === u) return false;
    const N = nameSet();
    if (!N.has(a) && !N.has(u)) return false;
    if (N.has(a) && N.has(u)) return true;                          // two different names: never the same
    const name = N.has(a) ? a : u, other = name === a ? u : a, d = lev(name, other);
    for (const n of N) if (n !== name && Math.abs(n.length - other.length) <= 2 && lev(n, other) <= d) return true;   // as close to another name
    return false;
  }
  /* Does the student's word u count as the book's word a? */
  function same(a, u) {
    if (a === u) return true;
    if (/^\d/.test(a) || /^\d/.test(u)) return false;                // numbers must match exactly
    if (SYN[a] && SYN[a].includes(u)) return true;
    const x = stem(a), y = stem(u);
    if (x === y) return true;
    if (a.length >= 7 && u.length >= 5 && a.startsWith(u) && !nameClash(a, u)) return true;      // Rampratap for Rampratapbhai
    if (a.length >= 5 && u.length > a.length && u.startsWith(a)) return true; // forgiveness for forgive
    if (x[0] !== y[0]) return false;   // a slip never changes the first letter, so Brahmanand is never Ramanand
    const n = Math.min(x.length, y.length);   // judge slips on the word stems, so "played" is never "plates"
    const t = n >= 8 ? 2 : n >= 5 ? 1 : 0;                                    // small spelling slips
    return t > 0 && lev(x, y) <= t && !nameClash(a, u);
  }
  /* A phrase matches if its words appear in order, close together, in one sentence. */
  const FILLER = new Set(["the", "a", "an", "his", "her", "their", "its"]);
  function hasPhrase(ws, phrase, tight) {
    let pw = norm(phrase);
    if (pw.length > 1) pw = pw.filter((w) => !FILLER.has(w));   // "took the ring" also matches "took bhabhi's ring"
    if (!pw.length) return false;
    for (let i = 0; i < ws.length; i++) {
      if (!same(pw[0], ws[i])) continue;
      let k = 1, j = i + 1;
      const gap = tight ? 1 : 3;   // mix-ups must be said almost word for word, so they are never flagged by accident
      while (k < pw.length && j < ws.length && j - i <= pw.length + gap) { if (same(pw[k], ws[j])) k++; j++; }
      if (k === pw.length) return true;
    }
    return false;
  }
  const sentences = (text) => strip(text).replace(/(\d),(?=\d{3}\b)/g, "$1").split(/(?<!\d)[.!?](?!\d)|[;\n•,:]+|\s[-–]\s/).map(norm).filter((s) => s.length);
  function clauses(ws) {
    const out = [[]];
    ws.forEach((w) => { if (w === "and" || w === "but" || w === "then" || w === "while" || w === "so") out.push([]); else out[out.length - 1].push(w); });
    return out.filter((c) => c.length);
  }
  function found(S, list, near, tight) {
    if (!near) return S.some((s) => list.some((p) => hasPhrase(s, p, tight)));
    // Who did it: look clause by clause ("Bhimsang did this and Ghanshyam did that").
    return S.some((s) => clauses(s).some((c) => list.some((p) => hasPhrase(c, p, tight)) && near.some((n) => hasPhrase(c, n))));
  }

  /* points: the chapter summary lines; facts: the checked facts for each line. */
  function mark(text, points, facts) {
    const S = sentences(text);
    const out = points.map((p, i) => {
      const got = [], missed = [], wrong = [];
      (facts[i] || []).forEach((f) => {
        const w = (f.wrong || []).find((x) => found(S, x.any, x.near || f.near, true));
        const ok = found(S, f.any, f.near);
        // A fact with a mix-up isn't counted as got, so the feedback never says both.
        if (ok && !w) got.push({ label: f.label, opt: !!f.opt });
        else if (!w && (!f.opt || (facts[i] || []).every((g) => g.opt))) missed.push(f.label);
        if (w) wrong.push(w.say);
      });
      // If every fact of a point is marked extra, treat them all as needed.
      const allOpt = (facts[i] || []).every((f) => f.opt);
      const required = allOpt ? (facts[i] || []).length : (facts[i] || []).filter((f) => !f.opt).length;
      const gotRequired = allOpt ? got.length : got.filter((g) => !g.opt).length;
      const status = wrong.length ? "partly"
        : gotRequired === required && gotRequired > 0 ? "correct"
        : gotRequired > 0 || got.length > 0 ? "partly" : "missed";
      return { point: p, status, got: got.map((g) => g.label), missed, wrong };
    });
    const count = (s) => out.filter((x) => x.status === s).length;
    return { version: VERSION, points: out, correct: count("correct"), partly: count("partly"), missed: count("missed"), total: out.length };
  }

  /* Used by Who Said It?: does a player's own description contain every group of ideas (any wording in each group)? */
  const covers = (text, groups) => {
    const S = sentences(text), words = S.flat();
    // Single words of 4+ letters also match longer forms (save -> saved, worr -> worried).
    const pre = (g) => g.some((p) => { const w = norm(p); return w.length === 1 && w[0].length >= 4 && words.some((u) => u.startsWith(w[0])); });
    return groups.every((g) => found(S, g) || pre(g));
  };
  /* Does a typed name match: every word of one accepted name is in the answer (spelling slips forgiven). */
  function nameMatch(text, names) {
    const ws = norm(text);
    return names.some((n) => { const nw = norm(n).filter((w) => !["the", "and", "his", "her"].includes(w)); return nw.length && nw.every((w) => ws.some((u) => same(w, u))); });
  }
  window.SSPMarking = { mark, VERSION, covers, nameMatch, nameClash };
})();

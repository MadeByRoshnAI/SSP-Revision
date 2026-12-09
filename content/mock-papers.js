/* Mock Test paper layouts, one per exam. Taken from the past paper Roshni provided
   (Satsang Prarambha, July 2026: three sections, 100 marks). Only the layout, question types and marks come
   from the paper; every question and answer comes from the books.
   Types: who (who said it, to whom, when), short (one-sentence answer), rewrite (rewrite the incorrect words),
   points (five main points on one of two incidents), tick (tick the correct options), reason (give reasons),
   seq (pick six sentences and put them in order), note (short note on one of two topics),
   blanks (fill in the blanks), verse (complete the verse; tr = how many of its parts are shlok translations instead),
   vat (complete the Swamini Vat and explain it), essay (an essay on one of three chapters from the listed books).
   An exam with two papers lists them under `papers`; each paper has its own sections and full mock. */
(function () {
  window.SSP_PAPERS = window.SSP_PAPERS || {};
  window.SSP_PAPERS.prarambh = {
    title: "Satsang Prarambha", version: 1,
    sections: [
      { book: "prarambh-1", title: "Section 1: Ghanshyam Charitra", qs: [
        { type: "who", n: 3, each: 3, text: "In the sentences below, state who is speaking to whom and when." },
        { type: "short", n: 4, each: 1, text: "Answer ALL of the following, using one sentence (not just one word) for each answer." },
        { type: "rewrite", n: 2, each: 2, text: "Rewrite the incorrect words shown below in relation to the sentence heading.", note: "Marks are awarded only if a completely correct sentence is written. Otherwise no marks are awarded." },
        { type: "points", choose: 2, marks: 5, text: "Write briefly five main points (in the form of sentences) on any ONE incident.", note: "Continuous narration is not required." },
        { type: "tick", n: 4, each: 2, text: "From the given options, tick the correct options.", note: "One or more options may be correct. Full marks are awarded only if all the correct options are chosen, otherwise no marks are awarded." },
        { type: "reason", n: 3, each: 2, text: "Give reasons for the following (two to three lines each)." }
      ] },
      { book: "prarambh-2", title: "Section 2: Yogiji Maharaj", qs: [
        { type: "who", n: 3, each: 3, text: "In the sentences below, state who is speaking to whom and when." },
        { type: "short", n: 4, each: 1, text: "Answer ALL of the following, using one sentence (not just one word) for each answer." },
        { type: "seq", marks: 6, text: "Select the six correct sentences and write them in the correct story sequence." },
        { type: "note", choose: 2, marks: 5, text: "Write short notes on any ONE of the following (in 15 lines)." },
        { type: "reason", n: 3, each: 2, text: "Give reasons for the following (two to three lines each)." }
      ] },
      { book: "prarambh-3", title: "Section 3: Kishore Satsang Prarambha", qs: [
        { type: "short", n: 4, each: 1, text: "Answer ALL of the following, using one sentence (not just one word) for each answer." },
        { type: "blanks", n: 4, each: 1, text: "Fill in the blanks." },
        { type: "tick", n: 4, each: 2, text: "From the given options, tick the correct options.", note: "One or more options may be correct. Full marks are awarded only if all the correct options are chosen, otherwise no marks are awarded." },
        { type: "verse", n: 4, each: 2, text: "Complete the following." },
        { type: "vat", marks: 5, text: "Complete the Swamini Vat and write an explanatory note on it (in 15 lines)." },
        { type: "points", choose: 1, marks: 5, text: "Write five brief sentences on the main points of this incident.", note: "Continuous narration is not required." }
      ] }
    ]
  };

  /* Satsang Pravesh: two papers of 75 marks each, from the July 2026 past papers Roshni provided. */
  const SAY = "In the sentences below, state who is speaking to whom and when.",
    ONE = "Answer ALL of the following, using one sentence (not just one word) for each answer.",
    WHY = "Give reasons for the following (two to three lines each).",
    TICK = "From the given options, tick the correct options.",
    TICKN = "One or more of the options may be correct. Full marks will be awarded only if all the correct options are chosen, otherwise no marks will be awarded.",
    RW = "Rewrite the incorrect words shown below in relation to the sentence heading.",
    RWN = "Marks will be awarded only if a completely correct sentence is written. Otherwise no marks will be awarded.";
  window.SSP_PAPERS.pravesh = {
    title: "Satsang Pravesh", version: 1,
    papers: [
      { title: "Paper 1", sections: [
        { book: "pravesh-1", title: "Section 1: Nilkanth Charitra", qs: [
          { type: "who", n: 3, each: 3, text: SAY },
          { type: "tick", n: 2, each: 2, text: TICK, note: TICKN },
          { type: "blanks", n: 4, each: 1, text: "Fill in the blanks." },
          { type: "note", choose: 3, marks: 5, text: "Write short notes on any ONE of the following (in 15 lines)." },
          { type: "short", n: 5, each: 1, text: ONE },
          { type: "reason", n: 3, each: 2, text: WHY }
        ] },
        { book: "pravesh-2", title: "Section 2: Satsang Reader Part 1", qs: [
          { type: "who", n: 3, each: 3, text: SAY },
          { type: "seq", marks: 6, text: "Select the SIX correct sentences from below and write them in the correct story sequence." },
          { type: "note", choose: 1, marks: 5, text: "Write a short note (in 15 lines) on the following." },
          { type: "short", n: 4, each: 1, text: ONE },
          { type: "rewrite", n: 2, each: 2, text: RW, note: RWN },
          { type: "reason", n: 2, each: 2, text: WHY }
        ] },
        { title: "Section 3: Essay", qs: [
          { type: "essay", choose: 3, marks: 10, books: ["pravesh-1", "pravesh-2", "pravesh-3", "pravesh-4"], text: "Write an essay on any ONE of the following (in approximately 30 lines)." }
        ] }
      ] },
      { title: "Paper 2", sections: [
        { book: "pravesh-3", title: "Section 1: Kishore Satsang Pravesh", qs: [
          { type: "who", n: 3, each: 3, text: SAY },
          { type: "short", n: 5, each: 1, text: ONE },
          { type: "reason", n: 3, each: 2, text: WHY },
          { type: "verse", n: 4, each: 2, tr: 1, text: "Complete the following." },
          { type: "note", choose: 1, marks: 5, text: "Write a short note (in 15 lines) on the following." },
          { type: "vat", marks: 5, text: "Complete the Swamini Vat and narrate it." }
        ] },
        { book: "pravesh-4", title: "Section 2: Shastriji Maharaj", qs: [
          { type: "who", n: 3, each: 3, text: SAY },
          { type: "short", n: 5, each: 1, text: ONE },
          { type: "reason", n: 3, each: 2, text: WHY },
          { type: "tick", n: 3, each: 2, text: TICK, note: TICKN },
          { type: "note", choose: 2, marks: 5, text: "Write short notes on any ONE of the following (in 15 lines)." },
          { type: "rewrite", n: 3, each: 2, text: RW, note: RWN }
        ] }
      ] }
    ]
  };
})();

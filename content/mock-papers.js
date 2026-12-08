/* Mock Test paper layouts, one per exam. Taken from the past paper Roshni provided
   (Satsang Prarambha, July 2026: three sections, 100 marks). Only the layout, question types and marks come
   from the paper; every question and answer comes from the books.
   Types: who (who said it, to whom, when), short (one-sentence answer), rewrite (rewrite the incorrect words),
   points (five main points on one of two incidents), tick (tick the correct options), reason (give reasons),
   seq (pick six sentences and put them in order), note (short note on one of two topics),
   blanks (fill in the blanks), verse (complete the verse), vat (complete the Swamini Vat and explain it). */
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
})();

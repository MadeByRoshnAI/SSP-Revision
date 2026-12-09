/*
  Exams and their books, in READING ORDER (the first book is where a new reader starts).
  Exam names, book titles and order are exactly as provided by Roshni on 2026-12-08.

  Colours: an exam can have `colours` (Prarambh does); its books use them unless a book has
  its own. With neither, the app keeps the neutral Stone + orange theme. Format:
    colours: {
      light: { primary: "#......", onPrimary: "#......", tint: "#......" },
      dark:  { primary: "#......", onPrimary: "#......", tint: "#......" }
    }
*/
(function () {
  /* Chapter lists are not provided yet. Each book uses `chapters: null`, and the app shows a
     clearly marked placeholder list until the real one is added, in order, as:
       chapters: [ { id: "c1", title: "Exact chapter title" }, ... ]                      */
  const b = (examId, n, title) => ({ id: `${examId}-${n}`, title, colours: null, chapters: null });
  window.SSP_DATA = {
    placeholderChapterCount: 10,   // preview only, until real chapter lists are added
    exams: [
      {
        id: "prarambh", name: "Prarambh",
        // Exam colour from Roshni (2026-12-08): #B82A42. Used by every Prarambh book that has no colours of its own.
        colours: {
          light: { primary: "#B82A42", onPrimary: "#FFFFFF", accent: "#B82A42", accentInk: "#B82A42", onAccent: "#FFFFFF" },
          dark:  { primary: "#C8394F", onPrimary: "#FFFFFF", accent: "#C8394F", accentInk: "#E06060", onAccent: "#FFFFFF" }
        },
        books: [
          b("prarambh", 1, "Ghanshyam Charitra"),
          b("prarambh", 2, "Yogiji Maharaj"),
          b("prarambh", 3, "Kishore Satsang Prarambha")
        ]
      },
      {
        id: "pravesh", name: "Pravesh",
        // Exam colour from Roshni (2026-12-08 19:56): #008642. Dark mode uses a lighter green so it reads on dark backgrounds.
        colours: {
          light: { primary: "#008642", onPrimary: "#FFFFFF", accent: "#008642", accentInk: "#007038", onAccent: "#FFFFFF" },
          dark:  { primary: "#0F9D55", onPrimary: "#FFFFFF", accent: "#0F9D55", accentInk: "#4CC787", onAccent: "#FFFFFF" }
        },
        books: [
          b("pravesh", 1, "Nilkanth Charitra"),
          b("pravesh", 2, "Satsang Reader Part 1"),
          b("pravesh", 3, "Kishore Satsang Pravesh"),
          b("pravesh", 4, "Shastriji Maharaj")
        ]
      },
      {
        id: "parichay", name: "Parichay",
        // Exam colour from Roshni (2026-12-09 16:29): #24418F. Dark mode uses a lighter blue so it reads on dark backgrounds.
        colours: {
          light: { primary: "#24418F", onPrimary: "#FFFFFF", accent: "#24418F", accentInk: "#24418F", onAccent: "#FFFFFF", tint: "color-mix(in srgb, #2F55C0 15%, #F6F7F8)" },
          dark:  { primary: "#3A5DB8", onPrimary: "#FFFFFF", accent: "#3A5DB8", accentInk: "#8FA8E8", onAccent: "#FFFFFF", tint: "color-mix(in srgb, #4A6FD0 24%, #111315)" }
        },
        books: [
          b("parichay", 1, "Sahajanand Charitra"),
          b("parichay", 2, "Satsang Reader 2"),
          b("parichay", 3, "Kishore Satsang Parichay"),
          b("parichay", 4, "Pragji Bhakta")
        ]
      },
      {
        id: "pravin", name: "Pravin",
        books: [
          b("pravin", 1, "Akshar Purushottam Upasana"),
          b("pravin", 2, "Satsang Reader 3"),
          b("pravin", 3, "Portrait of Inspiration"),
          b("pravin", 4, "Kishore Satsang Pravin"),
          b("pravin", 5, "Aksharbrahma Gunatitanand Swami")
        ]
      },
      { id: "pragna", name: "Pragna", comingSoon: true, books: [] }
    ]
  };
})();

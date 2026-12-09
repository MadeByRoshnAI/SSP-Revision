/* Quick Recall questions for Yogiji Maharaj (book id "prarambh-2").
   Source: the Yogiji Maharaj book Roshni provided. Every question and model answer comes from the book's text;
   names, places, numbers and dates are kept exactly as printed.
   c = chapter id, q = question, a = model answer (from the book),
   p = parts the answer needs: l = what to say if it is missing, k = accepted wordings,
   w = known mix-ups: k = wordings that show the mix-up, s = the correction from the book. */
(function () {
  const P = (l, ...k) => ({ l, k });
  const W = (s, ...k) => ({ s, k });
  window.SSP_RECALL = window.SSP_RECALL || {};
  window.SSP_RECALL["prarambh-2"] = [
    /* 1. Birth of Jhinabhai */
    { c: "c1", q: "In which town was Yogiji Maharaj born?", a: "In Dhari, in the Amreli District of Saurashtra.", p: [P("Dhari", "dhari")] },
    { c: "c1", q: "When was Yogiji Maharaj born?", a: "On 23 May 1892 (Vaishakh vad 12, V.S. 1948).", p: [P("23 May 1892", "23 may 1892", "may 23 1892", "vaishakh vad 12")] },
    { c: "c1", q: "What were the names of Yogiji Maharaj’s father and mother?", a: "His father was Devchandbhai and his mother was Puribai.", p: [P("Devchandbhai", "devchand"), P("Puribai", "puribai")] },
    { c: "c1", q: "What did the farm owner say on seeing the crying children?", a: "He scolded the women: “Why do you bring your wailing children to my farm?”", p: [P("why do you bring your wailing children to my farm", "wailing", "crying", "bring your", "children to my farm")] },
    { c: "c1", q: "Why did the farm owner call Jhina a miracle child?", a: "Because he always sucked his toe, just as Shri Krishna did.", p: [P("he sucked his toe like Shri Krishna", "toe", "krishna")] },
    /* 2. Jhinabhai in Meditation */
    { c: "c2", q: "How many rivers meet on the outskirts of Dhari?", a: "Three rivers meet there, at the Triveni Sangam.", p: [P("three", "three", "3")] },
    { c: "c2", q: "What do the people of Dhari call the spot under the bridge where Jhinabhai bathed?", a: "Patalio Jharo.", p: [P("Patalio Jharo", "patalio", "jharo")] },
    { c: "c2", q: "Upon whom did Jhinabhai meditate after his bath?", a: "He meditated upon the divine form of Shriji Maharaj.", p: [P("Shriji Maharaj", "shriji", "maharaj", "swaminarayan")] },
    /* 3. Jhinabhai's Courage */
    { c: "c3", q: "Who was the headmaster of Jhinabhai’s school?", a: "Tribhovandas, a very hot-tempered man.", p: [P("Tribhovandas", "tribhovandas")] },
    { c: "c3", q: "What did the inspector do after Jhinabhai spoke the truth?", a: "He dismissed the headmaster and rewarded Jhinabhai with a prize.", p: [P("dismissed the headmaster", "dismiss", "sacked", "fired", "removed"), P("rewarded Jhinabhai with a prize", "prize", "reward")] },
    /* 4. An Ideal Student */
    { c: "c4", q: "What did Jhinabhai say about copying?", a: "“It is wrong to copy. By copying, you are cheating God.”", p: [P("copying is cheating God", "cheating god", "cheat god", "cheating")] },
    /* 5. Use of Leisure Time */
    { c: "c5", q: "What did Jhinabhai do during the school recess while others played?", a: "He prayed to God (meditated) in a quiet corner or under a tree.", p: [P("prayed or meditated", "pray", "meditat", "worship"), P("in a quiet corner or under a tree", "tree", "corner", "quiet")] },
    { c: "c5", q: "What did Jhina reply when two teachers asked why he did not become a sadhu?", a: "“Yes, I will become a sadhu.”", p: [P("he said he would become a sadhu", "will become a sadhu", "become a sadhu", "yes")] },
    /* 6. Worship of God */
    { c: "c6", q: "What was the name of Jhinabhai’s uncle?", a: "Mohanbhai.", p: [P("Mohanbhai", "mohanbhai", "mohankaka", "mohan")] },
    { c: "c6", q: "What did Mohanbhai ask Jhinabhai to take up?", a: "The daily worship and service of the murtis in the Dhari mandir (the mandir duties).", p: [P("the mandir duties", "mandir", "murti", "worship", "seva", "service", "thakorji")] },
    /* 7. Initiate Me as a Sadhu */
    { c: "c7", q: "Whose disciple was Sadguru Krishnacharandas Swami?", a: "Aksharbrahma Gunatitanand Swami.", p: [P("Gunatitanand Swami", "gunatitanand", "gunatit")] },
    /* 8. Jhina Bhagat in Junagadh */
    { c: "c8", q: "What did Puribai prepare and serve her son before he left home?", a: "Kansar.", p: [P("kansar", "kansar")] },
    { c: "c8", q: "When did Jhinabhai receive parshad diksha?", a: "On 8 November 1908 (Kartik sud Punam, V.S. 1965).", p: [P("8 November 1908", "8 november 1908", "november 8 1908", "kartik sud punam")] },
    { c: "c8", q: "What name was Jhinabhai given at parshad diksha?", a: "Jhina Bhagat.", p: [P("Jhina Bhagat", "jhina bhagat")] },
    { c: "c8", q: "For how many sadhus did Jhina Bhagat gather babul sticks?", a: "For all 300 sadhus at Junagadh mandir.", p: [P("300", "300", "three hundred")] },
    { c: "c8", q: "What did Jhina Bhagat do while the cattle grazed?", a: "He sang bhajans and memorized Swamini Vato.", p: [P("sang bhajans", "bhajan", "sang", "kirtan"), P("memorized Swamini Vato", "swamini vato", "memori", "learn")] },
    /* 9. Jaga Bhakta Appears in a Dream */
    { c: "c9", q: "What two guidelines did Jaga Bhakta give in Jhina Bhagat’s dream?", a: "To form a habit of reading the shastras and to keep the association of holy sadhus.", p: [P("read the shastras", "shastra", "scripture"), P("keep the association of holy sadhus", "sadhu", "association", "company")] },
    { c: "c9", q: "At what time did Jhina Bhagat dream of Jaga Bhakta?", a: "At 2 a.m.", p: [P("2 a.m.", "2")] },
    /* 10. First Meeting */
    { c: "c10", q: "Where and when did Jhina Bhagat first meet Shastriji Maharaj?", a: "In Rajkot, on 12 August 1910 (Shravan sud 7, V.S. 1966).", p: [P("Rajkot", "rajkot"), P("12 August 1910", "12 august 1910", "august 12 1910", "shravan sud 7")] },
    { c: "c10", q: "What did Jhina Bhagat and the sadhus present to Shastriji Maharaj at their first meeting?", a: "A mala and a tumbdi that had been used by Aksharbrahma Gunatitanand Swami.", p: [P("a mala", "mala"), P("a tumbdi", "tumbdi")] },
    /* 11. "I Am Only a Servant" */
    { c: "c11", q: "What did the Rajput devotee see on the soles of Jhina Bhagat’s feet?", a: "Urdhvarekhas (extraordinary lines).", p: [P("urdhvarekhas", "urdhvarekha", "lines")] },
    /* 12. Austere Jhina Bhagat */
    { c: "c12", q: "What meal did the King of Lodhika have ready to serve on the day of Annakut?", a: "A meal with sata and jalebi.", p: [P("sata", "sata"), P("jalebi", "jalebi")] },
    /* 13. Krishnaji Ada's Blessings */
    { c: "c13", q: "Who gave Jhina Bhagat the bhagvati diksha?", a: "Acharya Shripatiprasadji Maharaj, in Vartal.", p: [P("Acharya Shripatiprasadji Maharaj", "shripatiprasad")] },
    { c: "c13", q: "What name was Jhina Bhagat given at bhagvati diksha?", a: "Sadhu Jnanjivandasji.", p: [P("Sadhu Jnanjivandasji", "jnanjivandas")] },
    { c: "c13", q: "What did Krishnacharandas Swami call Sadhu Jnanjivandasji?", a: "Jnanji Swami.", p: [P("Jnanji Swami", "jnanji")] },
    /* 14. The Desireless Sadhu */
    { c: "c14", q: "What was Yogiji Maharaj reading in Bhavnagar when the king’s wedding procession passed?", a: "The Swamini Vato.", p: [P("the Swamini Vato", "swamini vato", "swamini")] },
    { c: "c14", q: "Who ordered Yogiji Maharaj to leave his unfinished meal in Rajkot?", a: "Vignandas Swami.", p: [P("Vignandas Swami", "vignandas")] },
    /* 15. Indifferent to Insult */
    { c: "c15", q: "In which village did the resentful sadhus attack Shastriji Maharaj’s sadhus?", a: "In Keriya.", p: [P("Keriya", "keriya")] },
    /* 16. A Hard-Working Sadhu */
    { c: "c16", q: "How many rotla did Yogiji Maharaj cook each day?", a: "300 rotla.", p: [P("300", "300", "three hundred")] },
    { c: "c16", q: "How did Yogiji Maharaj call everybody to eat?", a: "By hailing ‘Vasudev Hare’.", p: [P("Vasudev Hare", "vasudev")] },
    /* 17. A Real Sadhu */
    { c: "c17", q: "Which blind sadhu did Yogiji Maharaj lead while begging for alms?", a: "Bhagwatswarupdasji.", p: [P("Bhagwatswarupdasji", "bhagwatswarup")] },
    { c: "c17", q: "What had lodged in Narayanprasad’s foot when he came to Sarangpur?", a: "A thorn.", p: [P("a thorn", "thorn")] },
    /* 18. Mandir Seva */
    { c: "c18", q: "Where did Shastriji Maharaj build his first mandir, and in which year?", a: "In Bochasan, in 1907.", p: [P("Bochasan", "bochasan"), P("1907", "1907")] },
    /* 19. Swami-Shriji Accept Offerings */
    { c: "c19", q: "Which kirtan did Yogiji Maharaj sing when praying for the thal to be accepted?", a: "“Avinashi avo re...”", p: [P("Avinashi avo re", "avinashi")] },
    { c: "c19", q: "What had been accepted from the thal when the curtains were opened?", a: "Five laddus, dal and some rice; the water cup was half empty.", p: [P("five laddus", "five laddu", "5 laddu", "laddu"), P("dal and rice", "dal", "rice")] },
    /* 20. Devotion Par Excellence */
    { c: "c20", q: "Which murti did Yogiji Maharaj always keep with him?", a: "The small metallic murti of Harikrishna Maharaj.", p: [P("Harikrishna Maharaj", "harikrishna")] },
    /* 21. Snake Bite */
    { c: "c21", q: "Which finger did the cobra bite?", a: "The index finger of Yogiji Maharaj’s left hand.", p: [P("index finger", "index"), P("left hand", "left")] },
    { c: "c21", q: "After how many hours did the effect of the poison subside?", a: "After exactly 12 hours.", p: [P("12 hours", "12", "twelve")] },
    /* 22. Head of Akshar Mandir */
    { c: "c22", q: "Who was appointed the first mahant of the Akshar Mandir in Gondal?", a: "Yogiji Maharaj.", p: [P("Yogiji Maharaj", "yogiji", "yogi", "jnanji")] },
    { c: "c22", q: "When did Shastriji Maharaj consecrate the murtis of Akshar-Purushottam in the Gondal mandir?", a: "On 24 May 1934 (Vaishakh sud 10).", p: [P("24 May 1934", "24 may 1934", "may 24 1934", "vaishakh sud 10")] },
    /* 23. Devotion to Guru */
    { c: "c23", q: "Who was the British surgeon who operated on Yogiji Maharaj?", a: "Dr Aspinol, at Rajkot Hospital.", p: [P("Dr Aspinol", "aspinol")] },
    { c: "c23", q: "What did Yogiji Maharaj ask as soon as he woke after his operation?", a: "“Has milk been served to Shastriji Maharaj?”", p: [P("whether milk had been served to Shastriji Maharaj", "milk")] },
    /* 24. "Shastriji Maharaj Is Always Manifest" */
    { c: "c24", q: "Where and when did Shastriji Maharaj pass away?", a: "In Sarangpur, on 10 May 1951 (Vaishakh sud 4).", p: [P("Sarangpur", "sarangpur"), P("10 May 1951", "10 may 1951", "may 10 1951", "vaishakh sud 4")] },
    { c: "c24", q: "About how many devotees came to the murti-pratishtha in Gadhada in 1951?", a: "Around 50,000 devotees.", p: [P("50,000", "50,000", "50000", "fifty thousand")] },
    /* 25. Youth Centres and Satsang Assemblies */
    { c: "c25", q: "How often did Yogiji Maharaj say a handwritten magazine should be prepared?", a: "Every three months.", p: [P("every three months", "three months", "3 months")] },
    /* 26. Youths and Yogiraj */
    { c: "c26", q: "What did Yogiji Maharaj often say about youths?", a: "“Youths are my heart.”", p: [P("youths are my heart", "heart")] },
    { c: "c26", q: "At what time did Yogiji Maharaj wake up and awaken the youths?", a: "At 4.30 a.m.", p: [P("4.30 a.m.", "4.30", "4 30", "half past four")] },
    /* 27. Youths Become Sadhus */
    { c: "c27", q: "How many educated youths did Yogiji Maharaj initiate on 11 May 1961?", a: "51 educated youths.", p: [P("51", "51", "fifty-one", "fifty one")] },
    { c: "c27", q: "Which mandir’s spires were fitted with golden kalashes on Yogiji Maharaj’s 70th birthday?", a: "The Gadhada mandir.", p: [P("Gadhada", "gadhada")] },
    /* 28. Yogiji Maharaj's Life and Work */
    { c: "c28", q: "What did the government name the platform it built at the railway station in Chhapaiya?", a: "‘Swaminarayan Chhapaiya’.", p: [P("Swaminarayan Chhapaiya", "swaminarayan chhapaiya")] },
    { c: "c28", q: "Where was the birth centenary of Shastriji Maharaj celebrated?", a: "In Atladara, on 6 February 1965 (Vasant Panchami).", p: [P("Atladara", "atladara")] },
    { c: "c28", q: "What was the souvenir publication for Yogiji Maharaj’s 75th birthday called?", a: "Amrut Parva.", p: [P("Amrut Parva", "amrut parva")] },
    /* 29. Visits to Africa and the UK */
    { c: "c29", q: "In which part of London did the devotees convert a church hall into a mandir?", a: "In Islington.", p: [P("Islington", "islington")] },
    /* 30. Reception and Departure */
    { c: "c30", q: "In which hall in Mumbai was Yogiji Maharaj given a grand reception?", a: "The Shanmukhanand Hall.", p: [P("Shanmukhanand Hall", "shanmukhanand")] },
    { c: "c30", q: "About how many people lined the streets of Ahmedabad for Yogiji Maharaj’s darshan?", a: "Around 600,000 people.", p: [P("600,000", "600,000", "600000", "six lakh")] },
    { c: "c30", q: "When did Yogiji Maharaj leave this world for Akshardham?", a: "On 23 January 1971 (Posh vad 11, V.S. 2027) at 1 p.m.", p: [P("23 January 1971", "23 january 1971", "january 23 1971", "posh vad 11")] },
    /* 33. Pramukh Swami Maharaj */
    { c: "c33", q: "How old was Shastri Narayanswarupdasji when he was appointed administrative head of BAPS?", a: "Only 28 years old.", p: [P("28", "28", "twenty-eight", "twenty eight")] }
  ];
})();

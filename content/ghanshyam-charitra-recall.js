/* Quick Recall questions for Ghanshyam Charitra (book id "prarambh-1").
   Source: the Ghanshyam Charitra book Roshni provided. Every question and model answer comes from the book's text;
   names, places, numbers and dates are kept exactly as printed.
   c = chapter id, q = question, a = model answer (from the book),
   p = parts the answer needs: l = what to say if it is missing, k = accepted wordings (meaning, not exact words;
       small spelling slips and word endings are forgiven by marking.js),
   w = known mix-ups: k = wordings that show the mix-up, s = the correction from the book. */
(function () {
  const P = (l, ...k) => ({ l, k });
  const W = (s, ...k) => ({ s, k });
  window.SSP_RECALL = window.SSP_RECALL || {};
  window.SSP_RECALL["prarambh-1"] = [
    /* 1. Birth of Ghanshyam */
    { c: "c1", q: "On what date was Ghanshyam born?", a: "On the night of 3 April 1781 (Chaitra sud 9, Samvat year 1837).",
      p: [P("3 April 1781", "3 april 1781", "april 3 1781", "chaitra sud 9")] },
    { c: "c1", q: "At what time was Ghanshyam born?", a: "At 10 o’clock at night.", p: [P("10 o’clock at night", "10")] },
    { c: "c1", q: "To whom was Ghanshyam born?", a: "To Dharmadev and Bhaktimata.", p: [P("Dharmadev", "dharmadev"), P("Bhaktimata", "bhaktimata")] },
    { c: "c1", q: "Who showered flowers and chandan from the sky when Ghanshyam was born?", a: "The devas.", p: [P("the devas", "deva", "devas", "gods", "devtas")] },
    /* 2. Childhood Lila */
    { c: "c2", q: "Who sent his evil women accomplices to kill the child?", a: "Kalidatta.", p: [P("Kalidatta", "kalidatta")] },
    { c: "c2", q: "Who saved the child from the evil women?", a: "Hanumanji, who lived in the mango grove.", p: [P("Hanumanji", "hanuman", "hanumanji")] },
    { c: "c2", q: "What happened to Kotra when Bhagwan looked at her from the corner of his eyes?", a: "She started burning and died on the spot.",
      p: [P("she started burning", "burn", "fire", "flames"), P("she died", "died", "dead", "death", "killed", "die")] },
    /* 3. Darshan to Ramdayal */
    { c: "c3", q: "What did the baby climb out of his cradle to pick up?", a: "His chusni, which was lying on the floor.", p: [P("his chusni", "chusni", "dummy", "pacifier", "soother")] },
    { c: "c3", q: "How old was the child when Ramdayal saw him climb out of the cradle?", a: "Two-and-a-half months old.", p: [P("two-and-a-half months", "2.5 month")] },
    { c: "c3", q: "Who was Ramdayal?", a: "Dharmadev’s friend.", p: [P("Dharmadev’s friend", "friend")] },
    /* 4. Naming the Child */
    { c: "c4", q: "Which sage named the child?", a: "Sage Markandeya.", p: [P("Sage Markandeya", "markandeya")] },
    { c: "c4", q: "Why did Sage Markandeya give the child the name Hari?", a: "Because he was born under the sign of Cancer.", p: [P("born under the sign of Cancer", "cancer")] },
    { c: "c4", q: "Why would the child also be known as Krishna?", a: "Because he has a dark complexion.", p: [P("his dark complexion", "dark", "complexion")] },
    { c: "c4", q: "How old was the child when Sage Markandeya came to Dharmadev’s house?", a: "Three months old.", p: [P("three months", "3 month")] },
    /* 5. A Test for the Son */
    { c: "c5", q: "Which three items did Dharmadev place on the stool to test Ghanshyam?", a: "A gold coin, a book and a small sword.",
      p: [P("a gold coin", "coin", "gold"), P("a book", "book"), P("a small sword", "sword")] },
    { c: "c5", q: "Which item did Ghanshyam pick up?", a: "The book.", p: [P("the book", "book")],
      w: [W("Ghanshyam picked up the book, not the coin or the sword.", "coin", "sword")] },
    { c: "c5", q: "What were Dharmadev and Bhaktimata convinced of when Ghanshyam picked up the book?", a: "That their son would excel in his studies and become a scholar.",
      p: [P("he would excel in his studies and become a scholar", "scholar", "studies", "study", "studying", "learn", "education", "clever")] },
    /* 6. Ghanshyam Has His Ears Pierced */
    { c: "c6", q: "How old was Ghanshyam when he had his ears pierced?", a: "Seven months old.", p: [P("seven months", "7 month")] },
    { c: "c6", q: "Where did Bhaktimata see Ghanshyam after he disappeared from her lap?", a: "Sitting on a branch of the tamarind tree.", p: [P("on the tamarind tree", "tamarind")] },
    { c: "c6", q: "What did Ghanshyam ask for before he would have his ears pierced?", a: "Some gur (jaggery) to eat.", p: [P("gur (jaggery)", "gur", "jaggery", "gud", "goor")] },
    { c: "c6", q: "Whom did Bhaktimata ask to climb the tree and bring Ghanshyam down?", a: "Her elder son, Rampratapbhai.", p: [P("Rampratapbhai", "rampratap", "elder brother", "elder son")] },
    /* 7. Siddhis at His Service */
    { c: "c7", q: "What did Bhaktimata tell Lakshmibai to cook?", a: "Shiro.", p: [P("shiro", "shiro", "sheera", "shira", "sheero")] },
    { c: "c7", q: "Whom did Ghanshyam send for when his mother was hungry?", a: "The eight siddhis.", p: [P("the siddhis", "siddhi")] },
    { c: "c7", q: "How many delicacies were on each siddhi’s plate?", a: "32 delicious delicacies.", p: [P("32", "32")] },
    { c: "c7", q: "When did Ghanshyam tell the siddhis to bring food?", a: "Only when aunty is unable to cook the day’s meal in time.",
      p: [P("only when aunty cannot cook the meal in time", "unable", "not able", "not cook", "can not", "late", "not ready", "in time", "on time", "too slow", "takes too long")] },
    /* 8. Dudhpak Instead of Khichdi */
    { c: "c8", q: "What was the name of the cow that was very fond of Ghanshyam?", a: "Gomti.", p: [P("Gomti", "gomti")] },
    { c: "c8", q: "What did Bhaktimata first give Ghanshyam to eat when he was hungry?", a: "Some cold khichdi.", p: [P("cold khichdi", "khichdi", "khichadi", "kichdi", "khichri")] },
    { c: "c8", q: "Why did Ghanshyam say the milk had flowed?", a: "Only because of his wish.", p: [P("because of his wish", "wish", "wanted", "will")] },
    { c: "c8", q: "What did Bhaktimata cook with all the milk?", a: "Dudhpak and puri.", p: [P("dudhpak", "dudhpak", "doodhpak", "dudh pak"), P("puri", "puri", "poori")] },
    /* 9. The Barber Sees a Miracle */
    { c: "c9", q: "What was the name of the barber who shaved Ghanshyam’s head?", a: "Amai.", p: [P("Amai", "amai")] },
    { c: "c9", q: "Why did Amai stop shaving Ghanshyam’s head halfway?", a: "Ghanshyam became invisible to him, though everyone else could still see him.",
      p: [P("Ghanshyam became invisible to him", "invisible", "not see", "can not see", "disappear", "vanish", "see him")] },
    { c: "c9", q: "Where did Ghanshyam bathe after his head was shaved?", a: "In the Narayan Sarovar.", p: [P("the Narayan Sarovar", "narayan sarovar", "sarovar")] },
    /* 10. Kalidatta Meets His End */
    { c: "c10", q: "Which game were Ghanshyam and his friends playing in the mango garden?", a: "Ambli-pipli.", p: [P("ambli-pipli", "ambli pipli", "amblipipli", "ambli")] },
    { c: "c10", q: "What did Kalidatta create with his magical powers?", a: "A severe cyclone which brought torrential rains.", p: [P("a cyclone with heavy rain", "cyclone", "storm", "rain", "hurricane")] },
    { c: "c10", q: "Where did the children hide from the cyclone?", a: "In the hollow of a big banyan tree.", p: [P("in a banyan tree", "banyan")] },
    { c: "c10", q: "How did Kalidatta die?", a: "Ghanshyam shot one burning glance at him, and his body was hurled against the tree repeatedly until he fell dead.",
      p: [P("he was hurled against the tree again and again", "against the tree", "hurl", "thrown", "threw", "smash", "dash", "bang", "slam")] },
    /* 11. Curing Smallpox */
    { c: "c11", q: "Who realised that Ghanshyam had smallpox?", a: "Aunt Chandanmasi, Bhaktimata’s sister.", p: [P("Chandanmasi", "chandanmasi", "chandan")] },
    { c: "c11", q: "For how many days did Lakshmibai say Ghanshyam should not touch water?", a: "20 days.", p: [P("20 days", "20")] },
    { c: "c11", q: "How was Ghanshyam cured of smallpox?", a: "Bhaktimata poured cold water on him from the well, and the smallpox and fever went down.",
      p: [P("a cold water bath", "cold water", "cold bath", "water", "bath")] },
    /* 12. Fish Brought Back to Life */
    { c: "c12", q: "Which three friends went with Ghanshyam to Lake Meen?", a: "Veni, Madhav and Prag.", p: [P("Veni", "veni"), P("Madhav", "madhav"), P("Prag", "prag")] },
    { c: "c12", q: "What happened to the fish in the fisherman’s basket?", a: "They all came to life and leapt back into the water.", p: [P("they came back to life", "life", "alive", "live"), P("they leapt back into the water", "water", "lake", "jump", "leap", "swam")] },
    { c: "c12", q: "What form did Ghanshyam take to punish the fisherman?", a: "The form of Yam Raja, the god of death.", p: [P("Yam Raja", "yam", "yamraj", "yamraja", "yama", "god of death")] },
    { c: "c12", q: "What did the fisherman promise?", a: "That he would never kill fish again.", p: [P("never to kill fish again", "never kill", "not kill", "stop kill", "no more fish", "never fish", "stop fish", "never again kill")] },
    /* 13. Sparrows Sent into Samadhi */
    { c: "c13", q: "Which birds were spoiling the rice crop in Dharmadev’s field?", a: "Sparrows.", p: [P("sparrows", "sparrow")] },
    { c: "c13", q: "What happened to the sparrows when Ghanshyam made a loud sound?", a: "They all went into samadhi.", p: [P("they went into samadhi", "samadhi", "trance", "still", "froze", "frozen")] },
    { c: "c13", q: "Near which village was Dharmadev’s field?", a: "Targaam, near Chhapaiya.", p: [P("Targaam", "targaam", "targam")] },
    { c: "c13", q: "With which two friends did Ghanshyam play in Madhavram Shukla’s field?", a: "Raghuvir and Buxram.", p: [P("Raghuvir", "raghuvir"), P("Buxram", "buxram", "baxram")] },
    /* 14. Monkey in a Trance */
    { c: "c14", q: "Why did Dharmadev decide to leave Chhapaiya and go to Ayodhya?", a: "Because the harassment by evil people was increasing day by day.", p: [P("the harassment by evil people", "harass", "evil", "bad people", "trouble")] },
    { c: "c14", q: "In which street of Ayodhya did the family live?", a: "Barhatta Street.", p: [P("Barhatta Street", "barhatta")] },
    { c: "c14", q: "For how long was the monkey in samadhi?", a: "For three days.", p: [P("three days", "3 day")] },
    /* 15. Monkeys Are Chased Away */
    { c: "c15", q: "How did Ghanshyam chase away the score of monkeys?", a: "He assumed as many separate forms of himself as there were monkeys.", p: [P("he took as many forms as there were monkeys", "forms", "form", "copies", "many ghanshyam")] },
    { c: "c15", q: "What did Dharmadev go inside to fetch?", a: "A stick.", p: [P("a stick", "stick", "lathi")] },
    /* 16. Ramdatta Is Taught a Lesson */
    { c: "c16", q: "Who was the leader of the group of Brahmins?", a: "Ramdatta.", p: [P("Ramdatta", "ramdatta")] },
    { c: "c16", q: "What did Ghanshyam take from Ramdatta?", a: "The drinking pot hanging on a string from his shoulder.", p: [P("his drinking pot", "pot", "lota", "drinking")] },
    { c: "c16", q: "What did Ghanshyam and his friends throw at the Brahmins in the tree?", a: "Pebbles.", p: [P("pebbles", "pebble", "stone", "rock")] },
    /* 17. In Which Direction Are the Aspirants? */
    { c: "c17", q: "Which tree did Ghanshyam climb to look towards the west?", a: "The pipal tree on the outskirts of Chhapaiya.", p: [P("the pipal tree", "pipal", "peepal", "pipul")] },
    { c: "c17", q: "Which lands in the west did Ghanshyam say he was looking towards?", a: "Gujarat and Kathiawad.", p: [P("Gujarat", "gujarat"), P("Kathiawad", "kathiawad", "kathiawar")] },
    { c: "c17", q: "Where did Ghanshyam tell Veni he wanted to settle?", a: "In Kathiawad.", p: [P("Kathiawad", "kathiawad", "kathiawar")] },
    /* 18. Seen in Many Mandirs at the Same Time */
    { c: "c18", q: "Where did Rampratapbhai find Ghanshyam when he went to call him for lunch?", a: "At the Hanuman Gadhi Mandir, listening to the Ramayan.", p: [P("the Hanuman Gadhi Mandir", "hanuman gadhi", "gadhi"), P("listening to the Ramayan", "ramayan", "ramayana", "katha")] },
    { c: "c18", q: "What did Rampratapbhai see in the other mandirs on the way home?", a: "He saw Ghanshyam sitting in all of them.", p: [P("Ghanshyam was sitting in all of them", "ghanshyam", "him", "same boy")] },
    /* 19. The Ghost Well */
    { c: "c19", q: "Why did Dharmadev take his family to Tinwa?", a: "To escape the Nawab’s tyranny.", p: [P("to escape the Nawab", "nawab")] },
    { c: "c19", q: "With whom did Dharmadev’s family stay in Tinwa?", a: "Prathit Pande and his wife, Vachanabai.", p: [P("Prathit Pande", "prathit", "pande"), P("Vachanabai", "vachanabai", "vachana")] },
    { c: "c19", q: "What did Vachanabai warn Bhaktimata never to do?", a: "Never to go to the well to fetch water after sunset, because of the thousands of ghosts in it.",
      p: [P("go to the well", "well"), P("after sunset", "sunset", "evening", "night", "dark", "sun set")] },
    { c: "c19", q: "Where did Ghanshyam send the ghosts after pardoning them?", a: "To the abode of Badrikashram.", p: [P("Badrikashram", "badrikashram", "badrikashrama", "badri")] },
    /* 20. The Wrestlers Are Defeated */
    { c: "c20", q: "Where did Ghanshyam practise wrestling every evening?", a: "At Rajghat, in Ayodhya.", p: [P("Rajghat", "rajghat", "raj ghat")] },
    { c: "c20", q: "Which wrestler from Nepal did Ghanshyam defeat?", a: "Mahabali.", p: [P("Mahabali", "mahabali")] },
    { c: "c20", q: "Which three wrestlers boasted that they would defeat Ghanshyam?", a: "Mansang, Dillisang and Bhimsang.", p: [P("Mansang", "mansang"), P("Dillisang", "dillisang"), P("Bhimsang", "bhimsang")] },
    { c: "c20", q: "Which king came to watch the wrestling match?", a: "King Raidarshansinh.", p: [P("King Raidarshansinh", "raidarshansinh", "raidarshan")] },
    { c: "c20", q: "Bhimsang said his right leg had the strength of how many elephants?", a: "100 elephants.", p: [P("100", "100")] },
    /* 21. Confectioner Witnesses a Miracle */
    { c: "c21", q: "Which sweet did Ghanshyam insist on eating?", a: "Penda.", p: [P("penda", "penda", "peda", "pendas")] },
    { c: "c21", q: "What did Ghanshyam take from Suvasinibhabhi?", a: "Her wedding ring.", p: [P("her wedding ring", "ring")] },
    { c: "c21", q: "What did the confectioner give Ghanshyam in exchange for the ring?", a: "All the sweets in his shop, in baskets.", p: [P("all the sweets", "sweet", "mithai")] },
    { c: "c21", q: "What did everyone see when Ghanshyam led them inside the confectioner’s shop?", a: "All the baskets of sweets were full and untouched.", p: [P("the baskets were still full", "full", "untouched", "still there", "not empty", "all there", "nothing missing")] },
    /* 22. Khampa Talavdi */
    { c: "c22", q: "Which thigh did the broken branch pierce?", a: "His right thigh.", p: [P("his right thigh", "right")], w: [W("It was Ghanshyam’s right thigh.", "left")] },
    { c: "c22", q: "Who bandaged Ghanshyam’s wound?", a: "Ashwini Kumar, the physician of the devas.", p: [P("Ashwini Kumar", "ashwini", "ashvini")] },
    { c: "c22", q: "Which friend ran to call Rampratapbhai?", a: "Sukhanandan.", p: [P("Sukhanandan", "sukhanandan")] },
    { c: "c22", q: "What do the words ‘Khampa’ and ‘Talavdi’ mean?", a: "Khampa means ‘broken branch’ and Talavadi means ‘pond’.", p: [P("Khampa means broken branch", "broken branch", "branch"), P("Talavdi means pond", "pond", "lake")] },
    /* 23. Sixteen Signs of God */
    { c: "c23", q: "In which village did the murti of Thakorji garland Ghanshyam?", a: "Gunda.", p: [P("Gunda", "gunda")] },
    { c: "c23", q: "Which king tested Ghanshyam?", a: "King Gumansinh.", p: [P("King Gumansinh", "gumansinh", "guman")] },
    { c: "c23", q: "What two tests did King Gumansinh use to see if Ghanshyam was God?", a: "God does not cast a shadow, and there are 16 sacred marks on God’s feet.",
      p: [P("no shadow", "shadow"), P("the 16 sacred marks on his feet", "16", "marks", "signs", "feet")] },
    { c: "c23", q: "Who carried Ichchharam on the pilgrimage?", a: "Vasantabai.", p: [P("Vasantabai", "vasantabai", "vasanta")] },
    /* 24. Ghanshyam Stops the Killing */
    { c: "c24", q: "Near which village had the king’s army camped?", a: "Ballampadhari.", p: [P("Ballampadhari", "ballampadhari")] },
    { c: "c24", q: "What did all the horses and elephants do when Ghanshyam wished to stop the killing?", a: "They broke loose from their chains and madly rushed towards the tent.",
      p: [P("they broke loose", "loose", "free", "broke", "chain"), P("they rushed at the tent", "tent", "rush", "charge", "ran")] },
    { c: "c24", q: "Where did the king hide from the elephant?", a: "He climbed up the pipal tree.", p: [P("up the pipal tree", "pipal", "tree", "peepal")] },
    /* 25. The Mahout Is Saved */
    { c: "c25", q: "What did the mahout steal every day?", a: "The sweets from the food meant for the elephant.", p: [P("the sweets from the elephant’s food", "sweet")] },
    { c: "c25", q: "Who owned the elephant?", a: "Baldevji, a very wealthy man of Ayodhya.", p: [P("Baldevji", "baldevji", "baldev")] },
    { c: "c25", q: "How did Ghanshyam save the mahout?", a: "He assumed another form, entered the water, freed the mahout from the elephant’s trunk and pacified the elephant.",
      p: [P("he took another form", "another form", "second form", "two forms", "other form", "2 forms"), P("he freed the mahout and calmed the elephant", "free", "calm", "pacif", "saved", "rescue")] },
    /* 26. A New Set of Teeth */
    { c: "c26", q: "What did Ghanshyam’s pulled-out teeth turn into?", a: "Pearls.", p: [P("pearls", "pearl")] },
    { c: "c26", q: "Who picked up the pearls from Ghanshyam’s hand?", a: "A flock of swans from Manasarovar.", p: [P("swans", "swan"), P("from Manasarovar", "manasarovar", "mansarovar")] },
    { c: "c26", q: "What did Ghanshyam ask Suvasinibhabhi to prepare instead of rotis?", a: "Shiro.", p: [P("shiro", "shiro", "sheera", "shira")] },
    /* 27. A Feast for His Friends */
    { c: "c27", q: "What did Ghanshyam tie to a branch of the mango tree?", a: "His handkerchief.", p: [P("his handkerchief", "handkerchief", "hanky", "hankie", "hankerchief")] },
    { c: "c27", q: "Until when did the friends agree to play with Ghanshyam?", a: "Until sunset.", p: [P("until sunset", "sunset", "sun set", "evening", "dark")] },
    { c: "c27", q: "Who served food to Ghanshyam’s friends?", a: "The eight siddhis.", p: [P("the siddhis", "siddhi")] },
    /* 28. Thousands Are Fed and Humbled */
    { c: "c28", q: "Where did the band of bawas camp?", a: "On the banks of Khampa Pond.", p: [P("Khampa Pond", "khampa")] },
    { c: "c28", q: "How many bawas and sannyasis were in the band?", a: "A thousand.", p: [P("a thousand", "1000")] },
    { c: "c28", q: "Which village chief ran away to a neighbouring village?", a: "Motibhai Tarvadi.", p: [P("Motibhai Tarvadi", "motibhai", "tarvadi")] },
    { c: "c28", q: "What happened as Suvasinibhabhi drew grains out of the storage vessels?", a: "The more she took the more remained. She never reached the bottom.",
      p: [P("the more she took, the more remained", "more remained", "remained", "never empty", "never ran out", "not run out", "stayed full", "still full", "full", "bottom", "never finish", "kept coming")] },
    /* 29. Lakshmibai Sees a Miracle */
    { c: "c29", q: "Whose mother was the Lakshmibai in this prasang?", a: "Veniram’s mother.", p: [P("Veniram’s mother", "veni", "veniram")] },
    { c: "c29", q: "What did Ghanshyam and Veniram eat in Lakshmibai’s kitchen the first time?", a: "Makhan mixed with sugar.", p: [P("makhan", "makhan", "butter", "makkhan")] },
    { c: "c29", q: "Who did Lakshmibai find tied up when she brought the neighbours?", a: "Her own son, Veniram.", p: [P("her own son, Veniram", "veni", "veniram", "own son", "her son")],
      w: [W("Ghanshyam had freed himself and tied up Veniram instead.", "ghanshyam was tied")] },
    /* 30. The Importance of Ekadashi */
    { c: "c30", q: "What was the name of the mahant at the Hanuman Gadhi Mandir?", a: "Mohandas.", p: [P("Mohandas", "mohandas")] },
    { c: "c30", q: "What merit did the story say observing one Ekadashi brings?", a: "Merit equal to performing a thousand Ashwamedh Yagnas.", p: [P("a thousand", "1000"), P("Ashwamedh Yagnas", "ashwamedh", "ashvamedh", "yagna", "yajna")] },
    { c: "c30", q: "Where did the bawa find himself when he went into samadhi?", a: "In Yampuri, where the servants of Yam beat him.", p: [P("Yampuri", "yampuri", "yam puri", "hell", "yamlok")] },
    /* 31. Ghanshyam Is Given the Sacred Thread */
    { c: "c31", q: "Which priest fixed the day of Ghanshyam’s sacred thread ceremony?", a: "Harikrishna Upadhyay.", p: [P("Harikrishna Upadhyay", "harikrishna", "upadhyay")] },
    { c: "c31", q: "On what date was Ghanshyam’s sacred thread ceremony?", a: "Monday, 7 March 1789 CE (Fagan sud 10, Samvat 1845).", p: [P("7 March 1789", "7 march 1789", "march 7 1789", "fagan sud 10")] },
    { c: "c31", q: "Who chased Ghanshyam during the ceremonial run?", a: "His maternal uncle, Vashrambhai.", p: [P("Vashrambhai", "vashram", "maternal uncle", "uncle", "mama")] },
    { c: "c31", q: "How much money did Vashrambhai give Ghanshyam?", a: "Five rupees, which Ghanshyam handed to his father.", p: [P("five rupees", "5")] },
    /* 32. Ghanshyam Is Seen as Ramchandra */
    { c: "c32", q: "What was the name of the washerman who searched the lake for Ghanshyam?", a: "Manchha.", p: [P("Manchha", "manchha", "mancha")] },
    { c: "c32", q: "Where was Ghanshyam while his friends searched for him?", a: "Sitting at the bottom of the lake.", p: [P("at the bottom of the lake", "bottom", "lake bed", "bed of the lake", "floor", "underwater", "under the water")] },
    { c: "c32", q: "Whom did the people on the bank see as Ghanshyam walked on the water?", a: "Bhagwan Ramchandra.", p: [P("Bhagwan Ramchandra", "ram", "ramchandra", "rama", "shri ram")] },
    /* 33. Sailing on Stone Slabs */
    { c: "c33", q: "Why did Ghanshyam not take the boatman’s boat?", a: "The boatman wanted more money to reserve the whole boat, and Ghanshyam would only pay the normal fare.",
      p: [P("the boatman wanted more money", "more", "extra", "money", "fare", "pay", "price")] },
    { c: "c33", q: "On what did the family cross the River Saryu?", a: "On large stone slabs.", p: [P("stone slabs", "stone", "slab", "rock")] },
    { c: "c33", q: "In which month was the family travelling to Ayodhya?", a: "Chaitra.", p: [P("Chaitra", "chaitra", "chaitr")] },
    /* 34. Miracle Shown to Aunts */
    { c: "c34", q: "Which two sisters of Bhaktimata came to stay with her?", a: "Vasantabai and Chandanbai.", p: [P("Vasantabai", "vasantabai", "vasanta"), P("Chandanbai", "chandanbai", "chandanmasi", "chandan")] },
    { c: "c34", q: "Where did Bhaktimata say Ghanshyam had gone?", a: "To Firojpur.", p: [P("Firojpur", "firojpur", "firozpur")] },
    { c: "c34", q: "Whose morning bhajan did Chandanmasi sing while grinding?", a: "Tulsidas’s morning bhajan.", p: [P("Tulsidas", "tulsidas", "tulsi das")] },
    { c: "c34", q: "What did Ghanshyam stop by pressing his hand on its handle?", a: "The stone grinder.", p: [P("the grinder", "grinder", "grinding", "chakki", "mill")] },
    /* 35. Ghanshyam Eats All the Food */
    { c: "c35", q: "Which festival did Dharmadev celebrate at home with friends and relatives?", a: "Ram Navami.", p: [P("Ram Navami", "ram navami", "navami")] },
    { c: "c35", q: "What did Bhaktimata see when Ghanshyam led her back into the kitchen?", a: "All the utensils were as full as ever.", p: [P("everything was full again", "full", "all there", "still there", "untouched", "as before")] },
    /* 36. In Search of Gauri, the Cow */
    { c: "c36", q: "What were the names of Gomti’s two calves?", a: "Gauri and Kapila.", p: [P("Gauri", "gauri"), P("Kapila", "kapila")] },
    { c: "c36", q: "What animal did they meet in the jungle on the way home?", a: "A tiger.", p: [P("a tiger", "tiger")] },
    { c: "c36", q: "With which relative did they stay for the night?", a: "A relative called Oza.", p: [P("Oza", "oza", "ojha")] },
    /* 37. Walking on Water */
    { c: "c37", q: "What did the boys hold on to as they walked behind Ghanshyam?", a: "One another’s dhotis.", p: [P("each other’s dhotis", "dhoti")] },
    { c: "c37", q: "Who walked directly behind Ghanshyam across the water?", a: "Ichchharam.", p: [P("Ichchharam", "ichchharam", "ichharam", "icharam")] },
    /* 38. Thieves in a Fix */
    { c: "c38", q: "Which fruit did the two thieves try to steal?", a: "Jackfruits.", p: [P("jackfruits", "jackfruit", "jack fruit")] },
    { c: "c38", q: "What happened when the thieves touched the first jackfruit?", a: "Both their hands became stuck to the fruit.", p: [P("their hands got stuck", "stuck", "stick", "glued")] },
    { c: "c38", q: "What did Ghanshyam give each thief before he blessed them?", a: "A ripe jackfruit each.", p: [P("a jackfruit", "jackfruit", "jack fruit")] },
    /* 39. Darshan in Two Forms */
    { c: "c39", q: "Which festival were Dharmadev and Bhaktimata preparing for from the day of Dhanteras?", a: "The Annakut festival.", p: [P("Annakut", "annakut", "annkut")] },
    { c: "c39", q: "What did everyone see during the Annakut arti?", a: "Two forms of Ghanshyam: one by the side of Thakorji and one by the side of Dharmadev.",
      p: [P("two forms of Ghanshyam", "2", "two", "twin"), P("one by Thakorji", "thakorji", "murti"), P("one by Dharmadev", "dharmadev")] },
    { c: "c39", q: "Until what time did people have darshan of the annakut?", a: "Until 2 p.m.", p: [P("2 p.m.", "2")] },
    /* 40. The Priest’s Sight Is Restored */
    { c: "c40", q: "Who was asking Shankar Bhagwan for something inappropriate?", a: "Devibaksh.", p: [P("Devibaksh", "devibaksh", "devibax")] },
    { c: "c40", q: "What was the name of the blind Brahmin at the Vidyakund Mandir?", a: "Vrajvihari.", p: [P("Vrajvihari", "vrajvihari", "vraj vihari")] },
    { c: "c40", q: "What did Ghanshyam do for Vrajvihari?", a: "He restored his sight by placing his hand on his head and gazing into his eyes.", p: [P("he restored his sight", "sight", "see", "eyes", "vision", "blind")] },
    /* 41. Ghanshyam’s Daily Routine */
    { c: "c41", q: "At what time did Ghanshyam wake up every day?", a: "At 4 a.m.", p: [P("4 a.m.", "4")] },
    { c: "c41", q: "Who taught Ghanshyam the shastras?", a: "His father, Dharmadev.", p: [P("Dharmadev", "dharmadev")] },
    { c: "c41", q: "Where did Ghanshyam go for darshan during the evening arti?", a: "The Hanuman Gadhi Mandir.", p: [P("the Hanuman Gadhi Mandir", "hanuman gadhi", "gadhi")] },
    /* 42. Assembly of Scholars in Kashi */
    { c: "c42", q: "Why did Dharmadev go to Kashi?", a: "To bathe in the holy River Ganga after a lunar eclipse.", p: [P("to bathe in the River Ganga", "ganga", "ganges", "bath"), P("after the lunar eclipse", "eclipse")] },
    { c: "c42", q: "Where did the scholars of Kashi hold the debate?", a: "At the Gomath, on the banks of the River Ganga.", p: [P("the Gomath", "gomath")] },
    { c: "c42", q: "Who was the chairman of the debate?", a: "Dharmadev.", p: [P("Dharmadev", "dharmadev")] },
    /* 43. Bhaktimata and Dharmadev Pass Away */
    { c: "c43", q: "In which divine form did Ghanshyam appear to Bhaktimata?", a: "As Narayan with four arms.", p: [P("Narayan", "narayan"), P("with four arms", "4 arm")] },
    { c: "c43", q: "Which book did Dharmadev ask his sons to read to him?", a: "The Bhagvat.", p: [P("the Bhagvat", "bhagvat", "bhagwat", "bhagavat", "bhagavatam")] },
    { c: "c43", q: "How many avatars of God did Dharmadev see in the light from Ghanshyam?", a: "The 24 avatars of God.", p: [P("24", "24")] },
    /* 44. Ghanshyam Renounces Home */
    { c: "c44", q: "How many wrestlers did Ghanshyam throw to the ground?", a: "27 wrestlers.", p: [P("27", "27")] },
    { c: "c44", q: "To whom did the wrestlers’ parents and relatives complain?", a: "Rampratapbhai.", p: [P("Rampratapbhai", "rampratap", "elder brother")] },
    { c: "c44", q: "What did Ghanshyam take with him representing Vishnu?", a: "A Shaligram.", p: [P("a Shaligram", "shaligram", "shaligramji", "saligram")] },
    /* 45. On the Banks of the River Saryu */
    { c: "c45", q: "On what date did Ghanshyam reach the bank of the Saryu?", a: "The morning of 29 June 1792 CE (Ashadh sud 10, Samvat 1849).", p: [P("29 June 1792", "29 june 1792", "june 29 1792", "ashadh sud 10")] },
    { c: "c45", q: "Who sent the demon Kaushik to kill Ghanshyam?", a: "Kaliya, a leader of the asurs.", p: [P("Kaliya", "kaliya")] },
    { c: "c45", q: "What did Kaushik do to Ghanshyam?", a: "He came from behind and, with one blow, hurled Ghanshyam into the flood waters of the Saryu.",
      p: [P("he hurled Ghanshyam", "hurl", "push", "threw", "throw", "thrown", "pushed"), P("into the flooded Saryu", "saryu", "river", "water", "flood")] },
    /* 46. Ocean of Tears */
    { c: "c46", q: "At what time did Rampratapbhai return home after searching for Ghanshyam?", a: "Late at midnight.", p: [P("midnight", "midnight", "12")] },
    { c: "c46", q: "Who often woke up from their sleep crying, “Ghanshyam! Ghanshyam!”?", a: "Ichchharam and Suvasinibhabhi.", p: [P("Ichchharam", "ichchharam", "ichharam", "icharam"), P("Suvasinibhabhi", "suvasini", "bhabhi")] },
    { c: "c46", q: "Why did Suvasinibhabhi first think Ghanshyam was not in bed?", a: "She thought he had risen a little earlier than usual and gone to bathe early.", p: [P("he had gone to bathe early", "bath", "early", "river")] }
  ];
})();

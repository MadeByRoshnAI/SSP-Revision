/* "Complete the following" verses and "Complete the Swamini Vat" talks for the Mock Test,
   Kishore Satsang Prarambha (book id "prarambh-3").
   Source: the Kishore Satsang Prarambha book Roshni provided, copied as printed. Repeated refrain lines
   (such as "Jay Swãminãrãyan…" between verses, or "(Prabhu) vandu kar jodi") are left out of the text
   the answer is checked against. Roshni's rule: answers that are slightly off are accepted.
   Verses: c = chapter id, t = what it is from, v = the lines (one string per line).
   Vato: c = chapter id, ref = number in the Swamini Vato, v = the vat as printed, m = its meaning,
   x = the book's explanation, p = the points an explanatory note needs (l = label, k = accepted wordings). */
(function () {
  const P = (l, ...k) => ({ l, k });
  window.SSP_VERSES = window.SSP_VERSES || {};
  window.SSP_VERSES["prarambh-3"] = [
    /* 2. Dhun */
    { c: "c2", t: "Dhun", v: ["Swami ane Narayan.", "Akshar ane Purushottam.", "Atma ane Paramatma.", "Brahma ane Parabrahma."] },
    /* 3. Prarthana */
    { c: "c3", t: "Prarthana", v: ["Akshardhãmnã Dhãmi tame chho,", "Purushottam Parabrahma Hari chho,", "Bhaktajanonã bhavbhayhãri…", "Pragat Hari guru darshan ãpo,", "Prabhu tav nãmnã japiye jãpo,", "Tav murti nitya hradaye dhãri…"] },
    { c: "c3", t: "Prarthana", v: ["Sadbuddhi sadguna Prabhu ãpo,", "Abhay kar muj shir par sthãpo,", "Vighna sakalne sadya vidãri…"] },
    { c: "c3", t: "Prarthana", v: ["Shãstriji Mahãrãjnã guna nitya gãou,", "Yogiji Mahãrãjnã guna nitya gãou,", "Pramukh Swãminã guna nitya gãou,", "Mahant Swãminã guna nitya gãou,", "Tav charanomã shish namãou,", "Ãshish vachan dyo ãnandkãri…"] },
    /* 5. Daily Puja */
    { c: "c5", t: "Ahvan Mantra", v: ["Uttishtha Sahajãnanda Shri-Hare Purushottama;", "Gunãtitã’kshara brahmann-uttishtha krupayã guro.", "Ãgamyatãm hi pujãrtham ãgamyatãm mad-ãtmataha;", "Sãnnidhyãd darshanãd divyãt saubhãgyam vardhate mama."] },
    { c: "c5", t: "Punaragaman Mantra", v: ["Bhaktyaiva divya-bhãvena pujã te sam-anushthitã,", "Gachchhã’tha tvam mad-ãtmãnam Akshara-Purushottama."] },
    /* 9. Arti: Jay Sadguru Swami */
    { c: "c9", t: "Arti (Jay Sadguru Swãmi)", v: ["Jay Sadguru Swãmi, (Prabhu) Jay Sadguru Swãmi;", "Sahajãnand dayãlu, balavant Bahunãmi…", "Charan-saroj tamãra vandu kar jodi,", "Charane chitt dharyãthi, dukh nãkhyã todi…"] },
    { c: "c9", t: "Arti (Jay Sadguru Swãmi)", v: ["Nãrãyan sukh-dãtã, dvij-kul tanu dhãri,", "Pãmar patit uddhãryã, aganit narnãri…", "Nitya nitya nautam lilã kartã Avinãshi,", "Adsath tirath charane, koti Gayã Kãshi…"] },
    { c: "c9", t: "Arti (Jay Sadguru Swãmi)", v: ["Purushottam pragat nu je darshan karshe,", "Kãl karma thi chhuti, kutumb sahit tarshe…", "Ã avsar karunã nidhi, karunã bahu kidhi,", "Muktãnand kahe mukti, sugam kari sidhi…"] },
    /* 9. Arti: Jay Swaminarayan */
    { c: "c9", t: "Arti (Jay Swãminãrãyan)", v: ["Jay Swãminãrãyan, Jay Akshar-Purushottam,", "Akshar-Purushottam jay, darshan sarvottam…", "Mukta anant supujit, sundar sãkãram,", "Sarvopari karunãkar, mãnav tanudhãram…"] },
    { c: "c9", t: "Arti (Jay Swãminãrãyan)", v: ["Purushottam Parabrahma, Shri Hari Sahajãnand,", "Aksharbrahma anãdi, Gunãtitãnand…", "Prakat sadã sarvakartã, param muktidãtã,", "Dharma ekãntik sthãpak, bhakti paritrãtã…"] },
    { c: "c9", t: "Arti (Jay Swãminãrãyan)", v: ["Dãsbhãv divyatã saha, brahmarupe priti,", "Suhradbhãv alaukik, sthãpit shubh riti…", "Dhanya dhanya mama jivan, tav sharane sufalam,", "Yagnapurush pravartita, siddhãntam sukhadam…"] },
    /* 9. Stuti shlokas */
    { c: "c9", t: "Stuti shlokas 1 and 2", v: ["Antaryãmi parãtparam hita-karam, sarvopari Shri-Hari,", "Sãkãram Parabrahma sarva-sharanam, kartã dayã-sãgaram.", "Ãrãdhyam mama ishtadeva prakatam, sarvãvatãri Prabhu,", "Vande dukha-haram sadã sukha-karam, Shri Swãminãrãyanam."] },
    { c: "c9", t: "Stuti shlokas 3 and 4", v: ["Sãkshãd Aksharadhãma divya paramam, sevãratam murtimãn,", "Sarvãdhãra sadã sva-roma vivare, brahmãnda-koti-dharam.", "Bhakti dhyãna kathã sadaiva karanam, brahma-sthiti-dãyakam,", "Vande Aksharabrahma pãda-kamalam, Gunãtitãnandanam."] },
    { c: "c9", t: "Stuti shlokas 5 and 6", v: ["Shriman-nirguna-murti sundara tanu, adhyãtma-vãrtã-ratam,", "Dehãtita dashã akhanda bhajanam, shãntam kshamã-sãgaram.", "Ãgnã-pãlana-tatparam guna-grahi, nirdosha-murti swayam,", "Vande Prãgaji-Bhakta-pãda-kamalam, brahmaswarupam gurum."] },
    { c: "c9", t: "Stuti shlokas 7 and 8", v: ["Shuddhopãsana mandiram surachanam, siddhãnta-rakshãparam,", "Sansthã-sthãpana divya-kãrya-karanam, sevã-mayam jivanam.", "Nishthã nirbhayatã sukashta-sahanam, dhairyam kshamã-dhãranam,", "Shãstri Yagnapurushadãsa-charanam, vande pratãpi gurum."] },
    { c: "c9", t: "Stuti shlokas 9 and 10", v: ["Vãni amruta-purna harsha-karani, sanjivani mãdhuri,", "Divyam drushthi-pradãna divya hasanam, divyam shubham kirtanam.", "Brahmãnanda prasanna sneha-rasitam, divyam krupã-varshanam,", "Yogiji guru Jnãnajivana pade, bhãve sadã vandanam."] },
    { c: "c9", t: "Stuti shlokas 11 and 12", v: ["Vishve vaidika dharma marma mahimã, satsanga vistãrakam,", "Vãtsalyam karunã aho jana-jane, ãkarshanam adbhutam.", "Dãsatvam guru-bhakti nitya bhajanam, samvãditã sãdhutã,", "Nãrãyanaswarupa Swãmi Pramukham, vande gurum muktidam."] },
    { c: "c9", t: "Stuti shlokas 13 and 14", v: ["Divyam saumya-mukhãravinda saralam, netre ami-varshanam,", "Nirdosham mahimã-mayam suhrudayam, shãntam samam nishchalam.", "Nirmãnam mrudu divyabhãva satatam, vãni shubhã nirmalã,", "Vande Keshavajivanam mama gurum, Swãmi Mahantam sadã."] },
    /* 12. Thal */
    { c: "c12", t: "Thal", v: ["Jamo thãl Jivan jãu vãri; dhou kar-charan karo tyãri", "Beso melyã bãjothiyã dhãli, katorã kanchanni thãli,", "Jale bharyã chambu chokhãli…", "Kari kathã ghauni poli, meli ghrut sãkarmã boli,", "Kãdhyo ras kerino gholi…"] },
    { c: "c12", t: "Thal", v: ["Galyã sãtã ghebar fulvadi, dudhpãk mãlpuã kadhi,", "Puri pochi thai chhe ghi mã chadhi…", "Athãnã shãk sundar bhaji, lãvi chhu tarat kari tãji,", "Dahi bhãt sãkar chhe jhãjhi…"] },
    { c: "c12", t: "Thal", v: ["Chalu karo lãvu hu jal-jhãri, elãychi laving sopãri,", "pãn-bidi banãvi sãri…", "Mukhvãs man-gamtã laine, prasãdino thãl mune daine,", "Bhumãnand kahe rãji thaine…"] },
    /* 23. Kirtan */
    { c: "c23", t: "Kirtan", v: ["Bhãv dharine bolo jay jay,", "Akshar-Purushottam jay jay", "Shãstra sakalno sãr param e,", "Brahma ane Parabrahma jay jay"] },
    { c: "c23", t: "Kirtan", v: ["Mul Akshar je Brahma Anãdi,", "Gunãtitãnand jay jay", "Purushottam Parabrahma parãtpar,", "Shri Hari Sahajãnand jay jay"] },
    { c: "c23", t: "Kirtan", v: ["Nartanu dhãri pote pragatya,", "Swãmi ane Bhagwan jay jay", "Bhãve nãm ratan karvãthi,", "shãnti pãme man jay jay", "Mãte sarve bolo jay jay,", "Akshar-Purushottam jay jay"] }
  ];

  window.SSP_VATO = window.SSP_VATO || {};
  window.SSP_VATO["prarambh-3"] = [
    { c: "c16", ref: "1.153",
      v: "Swãminãrãyan nãmnã mantra jevo bijo koi mantra ãj baliyo nathi, ne e mantre kãlã nãgnu pan jher na chade, ne e mantre vishay udi jãy chhe, brahmarup thãy chhe ne kãl, karma, mãyãnu bandhan chhuti jãy chhe, evo bahu baliyo e mantra chhe. Mãte nirantar bhajan karvu",
      m: "Today, there is no mantra as powerful as the Swaminarayan mantra. It neutralizes even the poison of a black cobra and dispels the vishays. With it, one becomes brahmarup and is freed from the bondage of kal, karma and maya. That is how powerful the mantra is. Therefore, chant it always.",
      x: "A poisonous serpent bit the finger of Yogiji Maharaj in Gondal. Shastriji Maharaj had him taken to the Akshar Deri and all chanted the Swaminarayan mantra with total faith; he refused the treatment of the doctor sent by the Maharaja of Gondal. After about 12 hours the effect of the poison completely subsided, though the tip of Yogiji Maharaj’s left index finger withered slightly and became somewhat bent. We, too, must recite the Swaminarayan mantra with faith and devotion.",
      p: [P("no mantra is as powerful as the Swaminarayan mantra", "powerful", "no mantra", "mantra"), P("it removes even cobra poison and frees from kal, karma and maya", "poison", "cobra", "kal", "karma", "maya", "brahmarup", "vishay"),
        P("Yogiji Maharaj was bitten by a snake in Gondal", "snake", "cobra", "serpent", "bit"), P("he was taken to the Akshar Deri and all chanted the mantra", "akshar deri", "chant"), P("the poison subsided after about 12 hours", "12", "twelve", "subsided", "cured", "recovered")] },
    { c: "c16", ref: "1.276",
      v: "Koi Bhagwãn sambhãre teni sevã mãre karãvavi, tenã lugdã mãre dhovrãvavã, ne tene mãre bethã bethã khãvã devu chhe",
      m: "If someone remembers God, then I will arrange for his seva, have their clothes washed and give them food at home.",
      x: "If one worships God devoutly and with implicit faith in him, he will take care of everything. Balmukunddas Swami recited this vat in the mandir at Chalala, and some disciples doubted whether God would give them a meal if they only chanted. All sat chanting the Swaminarayan mantra and singing bhajans; at 11.30 a.m. there was still no food, but exactly at 12 noon a devotee travelling with his son’s bridegroom party to Amreli arrived with food for the sadhus. When we pray to God with full faith, he does not let us down.",
      p: [P("God looks after everything for one who remembers him", "remember", "faith", "take care", "look after", "food", "seva"),
        P("Balmukunddas Swami recited it in the mandir at Chalala", "balmukund", "chalala"), P("some disciples doubted and all chanted the mantra", "doubt", "chant", "bhajan", "pray"),
        P("at 12 noon a devotee arrived with food", "12", "noon", "arrived", "food", "bridegroom", "amreli"), P("God never lets down those with full faith", "faith", "let down", "never", "trust")] },
    { c: "c16", ref: "1.14",
      v: "Karod kãm bagãdine pan ek moksha sudhãrvo ne kadãpi karod kãm sudhãryã ne ek moksha bagãdyo, to temã shu karyu?",
      m: "Spoil ten million tasks but improve your moksha. But if ten million tasks are improved and moksha is spoilt, what has been achieved?",
      x: "A forgetful Patel went to town with a long list from his wife and the villagers. He bought the villagers’ things first, the cart filled up and he returned home, forgetting his own family’s purchases. If we think only of others and worldly tasks but forget our own moksha and worship of God, we are as foolish as this Patel. We should think of our own liberation even if it means less attention to worldly work.",
      p: [P("moksha matters more than ten million tasks", "moksha", "liberation", "ten million", "task", "karod"),
        P("a Patel went shopping with a list", "patel", "shopping", "town", "list", "market"), P("he bought the villagers’ things first", "villagers", "neighbours", "others", "cart"),
        P("he forgot his own family’s things", "forgot", "forget", "own"), P("we must not forget our own moksha", "moksha", "liberation", "foolish", "god", "worship")] },
    { c: "c16", ref: "1.22",
      v: "Bhagwãn to potãnã bhaktani rakshã karvãmã ja bethã chhe. Keni pethe? To jem pãpan ãnkhni rakshã kare chhe ne hãth kanthni rakshã kare chhe ne mãvtar chhokrãni rakshã kare chhe ne rãjã prajãni rakshãmã chhe, temaj Bhagwãn ãpani rakshãmã chhe",
      m: "God always protects his devotees. Just as the eyelids protect the eyes, the hands protect the neck, a mother protects her child and a king protects his subjects, God protects us.",
      x: "Naja Bhakta moved from Bhadli to Bhoyra and told the chieftain, Vasur Khachar, about Bhagwan Swaminarayan. The chieftain threatened to break his kneecaps if his God did not present himself the next day. Maharaj, who was in Visnagar, walked over a flooded river near Vadhwan and reached Bhoyra early in the morning. He sent the chieftain into samadhi and showed him the horrors of Hell; the chieftain begged forgiveness, became a satsangi and was told never to punish people so terribly. This was how Maharaj protected Naja Bhakta.",
      p: [P("God always protects his devotees", "protect", "rakshã", "raksha"), P("like eyelids protect the eyes and a mother her child", "eyelid", "eye", "mother", "child", "king", "neck"),
        P("Vasur Khachar threatened to break Naja Bhakta’s kneecaps", "naja", "vasur", "kneecap", "chieftain", "threat"),
        P("Maharaj came overnight from Visnagar to Bhoyra", "visnagar", "bhoyra", "overnight", "river", "arrived", "came"),
        P("the chieftain saw Hell in samadhi and became a satsangi", "samadhi", "hell", "forgive", "satsangi")] },
    { c: "c16", ref: "4.123",
      v: "Ketlãkne man ramãde chhe ne ketlãk manane ramãde chhe. Ã vãt nitya vichãrvã jevi chhe",
      m: "Some are controlled by the mind and some control the mind. This talk is worth contemplating daily.",
      x: "A Koli boy in Gadhada decided to offer the first ripe pumpkin from his father’s orchard to Bhagwan Swaminarayan. On the way he was tempted to eat it, and later thought no one would value a pumpkin, but each time he controlled his mind. Maharaj ate some, gave the rest as prasad and had the kothari give the boy 5 kg of sugar crystals. A Bania then brought a cartful of pumpkins hoping for more, but Maharaj told him to throw them in the river for the fish: the reward was for the boy’s self-control, and the Bania came with greed.",
      p: [P("some are controlled by the mind, some control it", "control", "mind"),
        P("a Koli boy took a pumpkin for Maharaj", "koli", "boy", "pumpkin"), P("he was tempted but controlled his mind", "tempt", "control", "resist", "mind"),
        P("Maharaj gave him 5 kg of sugar crystals", "sugar", "5 kg", "reward"), P("the greedy Bania’s cartful of pumpkins got nothing", "bania", "cart", "greed", "river", "fish", "nothing")] }
  ];
})();

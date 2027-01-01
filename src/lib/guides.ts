export type GuideTable = { caption?: string; headers: string[]; rows: string[][] };

export type GuideSection = { heading: string; paragraphs?: string[]; bullets?: string[]; table?: GuideTable };

export type Guide = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  urduTitle: string;
  published: string;
  updated: string;
  image: string;
  imageAlt: string;
  intro: string[];
  sections: GuideSection[];
  faq: { q: string; a: string }[];
  productIds: number[];
};

export const GUIDES: Guide[] = [
  {
    slug: "kalonji-ke-fayde",
    title: "Kalonji ke Fayde: Benefits, Uses and How to Eat Black Seed",
    metaTitle: "Kalonji (کلونجی) = Black Seed in Urdu: 7 Fayde & Daily Dose",
    description:
      "Black seed (nigella seeds) ko Urdu mein کلونجی kehte hain. Safe daily dose, shehad ke sath benefits, asli vs fake test & Pakistan price per kg.",
    urduTitle: "کلونجی کے فائدے",
    published: "2026-11-29",
    updated: "2026-12-30",
    image: "/products/kalonji.jpg",
    imageAlt: "Kalonji (کلونجی) black seeds, Nigella sativa",
    intro: [
      "Quick answer: nigella seeds ya black seed ko Urdu mein کلونجی (kalonji) kaha jata hai. Ise kala dana ya shuniz bhi kehte hain.",
      "Kalonji, also called black seed or Nigella sativa, has been part of desi kitchens and traditional remedies for centuries. You will find it on naan, in achar, and in many homes as a spoonful with honey in the morning.",
      "This guide covers what kalonji is, the benefits it is known for, simple ways to use it every day, and how to tell pure kalonji from the cheap mixed kind sold loose in markets.",
    ],
    sections: [
      {
        heading: "What is kalonji?",
        paragraphs: [
          "Kalonji seeds are small, matte black and slightly triangular. They come from the Nigella sativa plant and taste pungent and peppery, with a hint of onion and oregano. They are often confused with onion seeds or black sesame, but they are a different plant.",
          "The best kalonji is grown in Syria, Ethiopia and India. Syrian kalonji is prized for its stronger aroma and higher oil content.",
        ],
      },
      {
        heading: "Kalonji ke fayde: what it is known for",
        paragraphs: [
          "Most of kalonji's reputation comes from thymoquinone, the active compound in its oil. Research on black seed is ongoing, and these are the benefits it is most commonly associated with:",
        ],
        bullets: [
          "Rich in antioxidants, mainly thymoquinone, which helps the body handle everyday oxidative stress.",
          "Traditionally used to support digestion and reduce gas and bloating after heavy meals.",
          "A long tradition of use for immunity during seasonal changes, especially in winter.",
          "Often taken with honey as a morning tonic for general wellness.",
          "Adds flavour without extra salt or oil, which helps if you are cutting down on either.",
        ],
      },
      {
        heading: "How to eat kalonji every day",
        bullets: [
          "Sprinkle on naan, kulcha, paratha or homemade bread before baking.",
          "Temper (tarka) half a teaspoon in hot oil for daal, sabzi or aloo.",
          "Add to mango, lemon or mixed vegetable achar; it is a classic pickling spice.",
          "Mix a pinch of lightly crushed kalonji into a teaspoon of honey and take it in the morning.",
          "Add to salads, raita or yogurt for a peppery crunch.",
        ],
      },
      {
        heading: "How much kalonji per day?",
        paragraphs: [
          "For most adults, around half to one teaspoon of seeds a day as part of food is a common amount. More is not better: very large amounts can upset the stomach. If you are pregnant, take regular medication or have a medical condition, check with your doctor before using it as a supplement.",
        ],
        table: {
          caption: "Common daily uses and amounts of kalonji",
          headers: ["Goal / Use", "How to Prepare", "Common Amount"],
          rows: [
            ["Morning routine", "Lightly crushed seeds mixed into 1 tsp honey", "1/4 to 1/2 teaspoon"],
            ["Cooking & tarka", "Whole seeds tempered in hot oil for daal, sabzi or aloo", "1/2 teaspoon per dish"],
            ["Naan & baking", "Sprinkled whole over dough before baking", "1/2 to 1 teaspoon"],
            ["Achar (pickling)", "Mixed whole with saunf, methi dana and oil", "1 to 2 tablespoons per batch"],
          ],
        },
      },
      {
        heading: "How to check if kalonji is pure",
        bullets: [
          "Pure kalonji is uniformly black and matte, with no shiny or brown seeds mixed in.",
          "Rub a few seeds between your fingers: real kalonji releases a strong, peppery smell.",
          "There should be no dust, stones or husk at the bottom of the pack.",
          "Very cheap loose kalonji is often mixed with onion seed or old stock, so buy from a seller who states the origin.",
        ],
      },
      {
        heading: "How to store kalonji",
        paragraphs: [
          "Keep kalonji in an airtight glass jar away from heat and sunlight. Whole seeds stay fresh for about a year; crushed kalonji loses aroma within weeks, so crush only what you need.",
        ],
      },
    ],
    faq: [
      {
        q: "Nigella seeds (black seed) ko Urdu mein kya kehte hain?",
        a: "Nigella seeds (Nigella sativa) ya black seed ko Urdu mein کلونجی (kalonji) kehte hain. Ise kala dana aur shuniz bhi kaha jata hai.",
      },
      {
        q: "Can I eat kalonji with honey daily?",
        a: "Yes, many people take a pinch of kalonji with a teaspoon of honey in the morning as part of their routine. Keep the amount small and consistent.",
      },
      {
        q: "Is kalonji the same as onion seeds?",
        a: "No. Kalonji (Nigella sativa) is often sold as 'onion seeds' but it is a different plant. True onion seeds are rarely used in cooking.",
      },
      {
        q: "What is the price of kalonji in Pakistan?",
        a: "Prices change with the market. See today's rate on our Kalonji product page or the live price list.",
      },
      {
        q: "What is black seed oil called in Urdu?",
        a: "Black seed oil ko Urdu mein کلونجی کا تیل (kalonji ka tail) kehte hain, jo Nigella sativa ke beejon (kalonji) ko cold-press kar ke nikala jata hai.",
      },
    ],
    productIds: [12, 10, 9],
  },
  {
    slug: "sonf-ke-fayde",
    title: "Sonf ke Fayde: Fennel Seeds Benefits, Sonf Water and Uses",
    metaTitle: "Fennel Seeds in Urdu = سونف (Sonf): Water, Fayde & Price",
    description:
      "Fennel seeds ko Urdu mein سونف (sonf) kehte hain. Sonf water recipe for gas & bloating, hari sonf pehchan & live Pakistan rate (Rs 299/200g).",
    urduTitle: "سونف کے فائدے",
    published: "2026-11-29",
    updated: "2026-12-30",
    image: "/products/sonf.jpg",
    imageAlt: "Sonf (سونف) green fennel seeds",
    intro: [
      "Quick answer: fennel seeds ko Urdu mein سونف (sonf) kaha jata hai. Khanay ke baad hazmay aur fresh breath ke liye sab se zyada istemal hone wale beej hain.",
      "Sonf is the little green seed served after meals at almost every Pakistani restaurant and dastarkhwan. Behind that habit is a long tradition of using fennel seeds for digestion and fresh breath.",
      "Here is what sonf is good for, how to make sonf water at home, and how to choose sonf that is fresh, green and fragrant.",
    ],
    sections: [
      {
        heading: "What is sonf?",
        paragraphs: [
          "Sonf is the dried seed of the fennel plant. Good sonf is long, ridged and pale green, with a sweet, liquorice-like aroma. It is different from anise, which is smaller with a stronger taste, and from zeera (cumin), which is brown and earthy.",
        ],
      },
      {
        heading: "Sonf ke fayde: why people eat it",
        bullets: [
          "Traditionally chewed after meals to help digestion and reduce gas and bloating.",
          "Freshens breath naturally; that is why it is served with mishri after food.",
          "A good source of fibre and plant antioxidants.",
          "Sonf water is a popular light, caffeine-free drink, especially in summer.",
          "Adds natural sweetness and aroma to food without sugar.",
        ],
      },
      {
        heading: "How to make sonf ka pani (fennel water)",
        bullets: [
          "Add one teaspoon of sonf to a glass of water.",
          "Leave it overnight, or boil for 5 minutes and let it cool.",
          "Strain and drink in the morning or after meals.",
          "For extra flavour, add a little mishri or a few mint leaves.",
        ],
        table: {
          caption: "Daily ways to use sonf (fennel seeds) in Urdu households",
          headers: ["Goal / Use", "How to Prepare", "Common Amount"],
          rows: [
            ["After-meal digestion", "Chew whole green sonf (or with a pinch of mishri)", "1/2 teaspoon after meals"],
            ["Sonf ka pani (bloating & cooling)", "Soak overnight or simmer 5 minutes in 1 glass water", "1 teaspoon per glass daily"],
            ["Sonf chai / kahwa", "Boil lightly with green cardamom (elaichi) or tea leaves", "1/2 teaspoon per cup"],
            ["Cooking & achar masala", "Dry-roast lightly or add whole to nihari, pulao & achar", "1–2 teaspoons per dish"],
          ],
        },
      },
      {
        heading: "Sonf in cooking",
        bullets: [
          "Panch phoran and achar masala use sonf as a key ingredient.",
          "Kashmiri and nihari-style curries use ground sonf for a sweet aroma.",
          "Add to chai or green tea for a gentle, soothing taste.",
          "Roast lightly with til (sesame) and mishri for a homemade mukhwas.",
        ],
      },
      {
        heading: "How to choose good sonf",
        bullets: [
          "Choose bright green seeds; dull, yellow or grey sonf is old.",
          "It should smell sweet and strong as soon as you open the pack.",
          "Avoid sonf with stems, dust or broken pieces at the bottom.",
          "Store in an airtight jar away from sunlight so it stays green.",
        ],
      },
    ],
    faq: [
      {
        q: "Fennel seeds ko Urdu mein kya kehte hain?",
        a: "Fennel seeds ko Urdu mein سونف (sonf / saunf) kehte hain. Sonf k faiday mein hazma, gas aur pait ki garmi kam karna sab se mashhoor hain.",
      },
      {
        q: "Can I drink sonf water every day?",
        a: "Most people can enjoy a glass of sonf water daily as part of a normal diet. If you are pregnant or on medication, ask your doctor first.",
      },
      {
        q: "Is sonf good after meals?",
        a: "Yes, chewing half a teaspoon of sonf after meals is a common habit for digestion and fresh breath.",
      },
      {
        q: "What is the difference between sonf and zeera?",
        a: "Sonf (fennel) is green and sweet; zeera (cumin) is brown, smaller and earthy. They are used very differently in cooking.",
      },
    ],
    productIds: [10, 19, 12],
  },
  {
    slug: "chia-seeds-in-urdu",
    title: "Chia Seeds in Urdu: Benefits, How to Use and Chia Seeds for Weight Loss",
    metaTitle: "Chia Seeds in Urdu = چیا سیڈز (Not Tukh Malanga!) + Uses",
    description:
      "Chia seeds ko Urdu mein چیا سیڈز kehte hain — NOT tukh malanga! See the side-by-side table, soak time, weight loss recipe & today's Pakistan price.",
    urduTitle: "چیا سیڈز کے فائدے",
    published: "2026-11-29",
    updated: "2026-12-30",
    image: "/products/chia-seeds.jpg",
    imageAlt: "Chia seeds (چیا سیڈز) in a bowl",
    intro: [
      "Quick answer: chia seeds ko Urdu mein چیا سیڈز (chia seeds) hi kaha jata hai. Inka koi alag Urdu naam nahi hai, aur yeh تخم ملنگا (tukh malanga) se alag beej hain.",
      "Chia seeds have become one of the most searched health foods in Pakistan, often for weight loss and breakfast. They are tiny, grey-black seeds that swell into a soft gel when soaked.",
      "This guide explains what chia seeds are called in Urdu, their benefits, the right way to soak and eat them, and how they differ from tukh malanga.",
    ],
    sections: [
      {
        heading: "Chia seeds meaning in Urdu",
        paragraphs: [
          "In Urdu, chia seeds are usually just called چیا سیڈز (chia seeds). They are often confused with tukh malanga (تخم ملنگا, basil seeds), which look similar but are a different plant. Chia seeds are oval and grey with speckles; tukh malanga is smaller, round and jet black.",
        ],
        table: {
          caption: "Chia seeds vs Tukh Malanga at a glance",
          headers: ["Feature", "Chia Seeds (چیا سیڈز)", "Tukh Malanga (تخم ملنگا)"],
          rows: [
            ["Plant", "Salvia hispanica", "Sweet basil (Ocimum basilicum)"],
            ["Appearance", "Oval, grey-white-black speckles", "Smaller, elliptical, jet black"],
            ["Soaking time", "15–20 minutes (or overnight)", "3–5 minutes in cold water"],
            ["Traditional taseer", "Neutral", "Cooling (popular in summer falooda & Rooh Afza)"],
            ["Best nutrition strength", "Omega-3 (ALA), fibre & plant protein", "Digestive soluble fibre & quick hydration"],
          ],
        },
      },
      {
        heading: "Benefits of chia seeds",
        bullets: [
          "Very high in fibre, which keeps you full for longer and supports digestion.",
          "One of the best plant sources of omega-3 fatty acids (ALA).",
          "Contains plant protein, calcium, magnesium and phosphorus.",
          "Absorbs many times its weight in water, which helps with hydration.",
          "Mild taste, so it fits into almost any breakfast or drink.",
        ],
      },
      {
        heading: "How to eat chia seeds",
        bullets: [
          "Soak 1 tablespoon in a glass of water for 15–20 minutes before drinking.",
          "Make chia pudding: 3 tablespoons in a cup of milk, overnight in the fridge.",
          "Add to oats, yogurt, smoothies or lassi.",
          "Mix into roti or paratha dough for extra fibre.",
          "Always soak chia or eat it with plenty of liquid; do not eat large amounts dry.",
        ],
      },
      {
        heading: "Chia seeds for weight loss",
        paragraphs: [
          "Chia seeds do not burn fat on their own. What they do is add fibre and volume, so you feel full and are less likely to snack. A glass of chia water before breakfast, or chia with oats, can support a weight-loss plan that also includes a balanced diet and activity.",
        ],
        table: {
          caption: "How to use chia seeds in Urdu & daily weight-loss routine",
          headers: ["Routine", "How to Prepare", "Best Timing"],
          rows: [
            ["Morning chia water", "Soak 1 tbsp chia seeds in 1 glass water for 15–20 mins + lemon drops", "20–30 mins before breakfast"],
            ["Overnight chia oats", "Mix 2 tbsp chia with rolled oats and milk/yogurt in the fridge", "Morning breakfast"],
            ["Afternoon lassi / smoothie", "Blend 1 tbsp pre-soaked chia into lassi, mango or banana shake", "Mid-afternoon snack"],
          ],
        },
      },
      {
        heading: "How much chia per day?",
        paragraphs: [
          "One to two tablespoons a day is a common amount for adults. Increase slowly and drink enough water, because the high fibre can cause bloating if you start with too much.",
        ],
      },
    ],
    faq: [
      {
        q: "Chia seeds ko Urdu mein kya kehte hain?",
        a: "Urdu mein inhe چیا سیڈز (chia seeds) hi kaha jata hai. Inka koi alag Urdu naam nahi hai. Tukh malanga (تخم ملنگا) ek alag beej hai jo dekhne mein milta julta hai.",
      },
      {
        q: "Are chia seeds and tukh malanga the same?",
        a: "No. Chia seeds are oval and grey-speckled; tukh malanga (basil seeds) are smaller, round and fully black. Both swell in water but they are different plants.",
      },
      {
        q: "Can I eat chia seeds without soaking?",
        a: "Small amounts sprinkled on food are fine, but for drinks and larger amounts, soak them first so they do not swell in your throat or stomach.",
      },
      {
        q: "What is the price of chia seeds in Pakistan?",
        a: "See today's rate on our Chia Seeds product page or the live price list. Prices follow the market and are updated daily.",
      },
    ],
    productIds: [9, 11, 23],
  },
  {
    slug: "badam-ke-fayde",
    title: "Badam ke Fayde: Almond Benefits, Soaked Badam and How Many to Eat",
    metaTitle: "Badam (Almonds) Benefits in Urdu: بادام کے فائدے & Soaked Uses",
    description:
      "Badam (almonds) benefits & fayde: bheege badam (soaked almonds) kyun behtar hain, rozana kitne khayein, milk & halwa uses, aur fresh badam pehchan.",
    urduTitle: "بادام کے فائدے",
    published: "2026-12-01",
    updated: "2026-12-16",
    image: "/products/almonds.jpg",
    imageAlt: "Badam (بادام), whole almonds",
    intro: [
      "Quick answer: almonds ko Urdu mein بادام (badam) kehte hain. Rozana 5 se 8 bheege aur chhilkay utaray hue badam khana sehatmand fats, vitamin E aur dimagh o jismani tawanai ke liye behtareen maana jata hai.",
      "Badam is the dry fruit most Pakistani families reach for first: a handful for children before school, soaked almonds for elders in the morning, and crushed badam in milk, halwa and sheer khurma.",
      "This guide explains what almonds are good for, how many to eat, why so many people soak them overnight, and how to tell fresh, sweet badam from old or bitter stock.",
    ],
    sections: [
      {
        heading: "Badam ke fayde: what almonds are known for",
        bullets: [
          "A good source of plant protein and fibre, so a small handful keeps you full for longer.",
          "Rich in vitamin E and healthy monounsaturated fats.",
          "Contain magnesium, which the body needs for muscles, nerves and energy.",
          "A traditional 'brain food' for students in desi homes, mostly because they are a filling, nutritious snack.",
          "An easy, healthier swap for biscuits or namkeen between meals.",
        ],
      },
      {
        heading: "Soaked badam: why soak almonds overnight?",
        paragraphs: [
          "Soaking almonds in water overnight softens them and makes the skin easy to peel. Many people find soaked badam easier to chew and lighter on the stomach, which is why it is a common morning habit for children and elders.",
          "Soak 5 to 8 almonds in a small bowl of water at night, peel them in the morning and eat them on an empty stomach or with breakfast.",
        ],
      },
      {
        heading: "How many almonds per day?",
        paragraphs: [
          "For most adults, a small handful (about 8 to 12 almonds, roughly 20 to 30 grams) a day is a sensible amount. Almonds are high in calories, so a handful is enough. For children, 4 to 6 soaked almonds is common. Anyone with a nut allergy should avoid them completely.",
        ],
      },
      {
        heading: "Ways to use badam at home",
        bullets: [
          "Badam milk: blend soaked, peeled almonds with warm milk, a little sugar or honey and a pinch of elaichi.",
          "Add slivered almonds to sheer khurma, kheer, zarda and halwa.",
          "Roast lightly in a dry pan and mix with kishmish and akhrot for a winter snack.",
          "Grind into a paste to thicken korma and shahi gravies.",
          "Chop over oats or yogurt for breakfast.",
        ],
      },
      {
        heading: "How to choose good almonds",
        bullets: [
          "Kernels should be whole, evenly sized and light brown, without dark spots or holes.",
          "Taste one: fresh badam is sweet and crunchy. A bitter or stale taste means old or poorly stored stock.",
          "There should be no dust or broken pieces at the bottom of the pack.",
          "Kaghzi (paper-shell) and Mamra are the best-known varieties; Mamra is the most expensive.",
        ],
      },
      {
        heading: "How to store almonds",
        paragraphs: [
          "Keep almonds in an airtight jar away from heat and sunlight. In Pakistan's summer heat, the fridge keeps them fresh for months; at room temperature use them within a few weeks of opening.",
        ],
      },
    ],
    faq: [
      {
        q: "Are soaked almonds better than raw?",
        a: "Both are nutritious. Soaked almonds are softer and easier to digest for many people, which is why they are popular in the morning.",
      },
      {
        q: "Can I eat almonds in summer?",
        a: "Yes. Many people prefer soaked almonds in summer because they feel lighter. Keep the portion to a handful a day.",
      },
      {
        q: "What is the badam price in Pakistan today?",
        a: "Almond prices change with the market. See today's rate on our Almonds product page or the live price list.",
      },
    ],
    productIds: [1, 4, 6],
  },
  {
    slug: "akhrot-ke-fayde",
    title: "Akhrot ke Fayde: Walnut Benefits, How to Eat and Choose Akhrot",
    metaTitle: "Walnuts in Urdu = اخروٹ (Akhrot): Cap vs Giri & Daily Dose",
    description:
      "Walnuts ko Urdu mein اخروٹ (akhrot) kehte hain. Shell vs giri comparison, 2–4 nuts daily guide, fresh walnut check & live Pakistan price.",
    urduTitle: "اخروٹ کے فائدے",
    published: "2026-12-01",
    updated: "2026-12-30",
    image: "/products/walnuts.jpg",
    imageAlt: "Akhrot (اخروٹ), walnuts in shell",
    intro: [
      "Quick answer: walnuts ko Urdu mein اخروٹ (akhrot) kehte hain. Rozana 2 se 4 sabit akhrot (20–30g giri) khana plant omega-3, antioxidants aur sardiyon mein garmaish aur tawanai ke liye mufeed hai.",
      "Akhrot is the winter dry fruit in most Pakistani homes. Cracked by the fire, mixed into panjiri, or eaten with honey, walnuts are what many families buy first when the cold sets in.",
      "This guide covers what walnuts are good for, how many to eat, the difference between cap and without-cap akhrot, and how to avoid stale kernels.",
    ],
    sections: [
      {
        heading: "Akhrot ke fayde: what walnuts are known for",
        bullets: [
          "One of the few nuts rich in plant omega-3 (ALA), a fat the body cannot make on its own.",
          "Packed with antioxidants, mostly found in the thin brown skin of the kernel.",
          "A filling source of protein, fibre and healthy fats.",
          "Traditionally eaten in winter for warmth and energy.",
          "Often called 'brain food', partly because the kernel looks like a brain, and partly for its omega-3 content.",
        ],
      },
      {
        heading: "How many walnuts per day?",
        paragraphs: [
          "Around 2 to 4 whole walnuts (a small handful of kernels, about 20 to 30 grams) a day is a common amount for adults. Walnuts are rich and high in calories, so more is not better. Avoid them if you have a nut allergy.",
        ],
      },
      {
        heading: "Cap vs without-cap akhrot",
        paragraphs: [
          "Akhrot with cap is the whole walnut in its shell. It keeps longer, is cheaper per kilo, and many people enjoy cracking it fresh. Without-cap akhrot (giri or kernels) is already shelled: more convenient and ready for cooking, but it should be eaten sooner because the oils go stale faster once exposed to air.",
        ],
        table: {
          caption: "Comparing in-shell (cap) walnuts and shelled giri",
          headers: ["Factor", "With Cap (In-Shell)", "Without Cap (Giri / Kernels)"],
          rows: [
            ["Shelf life at home", "4–6 months in cool dry place", "4–6 weeks pantry (3–6 months refrigerated)"],
            ["Convenience", "Needs cracking", "Ready to eat or chop into halwa & panjiri"],
            ["Price per kg edible yield", "Cheaper upfront; shell adds weight", "Higher per kg; 100% edible kernel"],
            ["Best for", "Winter snacking & gifting", "Cooking, baking, panjiri & busy mornings"],
          ],
        },
      },
      {
        heading: "Ways to use akhrot",
        bullets: [
          "Eat 2 to 3 kernels with a teaspoon of honey on winter mornings.",
          "Add to panjiri, gajar ka halwa and pinni.",
          "Chop into oats, yogurt or salads.",
          "Mix with badam, kishmish and pista for a winter dry fruit mix.",
          "Grind with garlic and herbs for a quick walnut chutney.",
        ],
      },
      {
        heading: "How to tell fresh walnuts from stale",
        bullets: [
          "Fresh kernels are light golden to light brown; very dark kernels are often old.",
          "They should smell mild and nutty. A sharp, paint-like or bitter smell means the oil has gone rancid.",
          "In-shell walnuts should feel heavy for their size, with no cracks or holes.",
          "Kernels should snap cleanly, not bend or feel rubbery.",
        ],
      },
      {
        heading: "How to store akhrot",
        paragraphs: [
          "Keep in-shell walnuts in a cool, dry place. Store kernels in an airtight jar in the fridge; they keep for several months that way, compared with a few weeks on the shelf.",
        ],
      },
    ],
    faq: [
      {
        q: "Walnuts ko Urdu mein kya kehte hain?",
        a: "Walnuts ko Urdu mein اخروٹ (akhrot) kehte hain. Chilke wale ko akhrot with cap aur nikle hue maghaz ko akhrot giri kehte hain.",
      },
      {
        q: "Should walnuts be soaked?",
        a: "Soaking is optional. Some people soak 2 to 3 kernels overnight to soften them; dry walnuts are equally nutritious.",
      },
      {
        q: "Can walnuts be eaten in summer?",
        a: "Yes, in small amounts. They are traditionally a winter food in Pakistan, but a couple of kernels a day is fine all year.",
      },
      {
        q: "What is the akhrot price in Pakistan today?",
        a: "Walnut prices change with the season and crop. See today's rate on our Walnuts product page or the live price list.",
      },
    ],
    productIds: [4, 1, 3],
  },
  {
    slug: "alsi-ke-fayde",
    title: "Alsi ke Fayde: Flax Seed Benefits and How to Eat Alsi",
    metaTitle: "Alsi (Flax Seeds) in Urdu (السی): Benefits, Uses & Dose",
    description:
      "Flax seeds ko Urdu mein السی (alsi) kehte hain. Alsi seed benefits in urdu: ground vs whole comparison, daily miqdar, roti & pinni uses.",
    urduTitle: "السی کے فائدے",
    published: "2026-12-01",
    updated: "2026-12-22",
    image: "/products/flax-seeds.jpg",
    imageAlt: "Alsi (السی), flax seeds",
    intro: [
      "Quick answer: flax seeds ko Urdu mein السی (alsi) kaha jata hai. Omega-3 aur fibre ke liye sardiyon mein alsi pinni, roti aur dahi mein istemal hoti hai.",
      "Alsi, or flax seed, is a small brown seed that has been part of Punjabi winter food for generations, especially in alsi pinni and panjiri. Today it is also popular with people looking for an easy fibre and omega-3 boost.",
      "This guide explains what alsi is good for, why you should grind it, how much to eat, and simple ways to use it every day.",
    ],
    sections: [
      {
        heading: "Alsi ke fayde: what flax seeds are known for",
        bullets: [
          "One of the richest plant sources of omega-3 (ALA).",
          "High in fibre, which supports regular digestion.",
          "Contains lignans, plant compounds with antioxidant properties.",
          "Keeps you full, which helps if you are watching portions.",
          "A traditional winter food in Punjab, used in pinni and panjiri.",
        ],
      },
      {
        heading: "Whole or ground: which is better?",
        paragraphs: [
          "Ground alsi is better. Whole flax seeds often pass through the body undigested, so you miss most of the benefit. Lightly dry-roast the seeds, cool them, and grind a small batch at a time. Ground alsi goes stale quickly, so make only a week's worth and keep it in the fridge.",
        ],
        table: {
          caption: "Whole alsi vs ground alsi vs chia seeds",
          headers: ["Form", "Digestion & Absorption", "Storage & Best Use"],
          rows: [
            ["Ground Alsi (Pisi hui)", "Fully absorbed omega-3 & lignans", "Fridge for 1–2 weeks; mix in atta, dahi, oats & pinni"],
            ["Whole Alsi (Sabut)", "Often passes undigested unless chewed well", "Cool dark jar 6+ months; dry-roast & grind weekly"],
            ["Chia Seeds (Comparison)", "Can be eaten whole once soaked in water", "Pantry airtight jar; soaking drinks & breakfast bowls"],
          ],
        },
      },
      {
        heading: "How much alsi per day?",
        paragraphs: [
          "About 1 to 2 tablespoons of ground flax seed a day is a common amount for adults. Drink plenty of water, because it is high in fibre. If you are pregnant, take regular medication or have a digestive condition, check with your doctor first.",
        ],
      },
      {
        heading: "Easy ways to eat alsi",
        bullets: [
          "Mix a tablespoon of ground alsi into atta when kneading dough for roti or paratha.",
          "Stir into raita, yogurt or lassi.",
          "Sprinkle over oats or daliya.",
          "Use in alsi pinni and panjiri in winter.",
          "Add to smoothies or homemade granola.",
        ],
      },
      {
        heading: "How to choose and store flax seeds",
        bullets: [
          "Seeds should be shiny, evenly brown and free of dust or stones.",
          "Fresh alsi smells mild and nutty; a bitter, sharp smell means it is old.",
          "Store whole seeds in an airtight jar away from heat for several months.",
          "Keep ground alsi in the fridge and use it within a week or two.",
        ],
      },
    ],
    faq: [
      {
        q: "Flax seeds ko Urdu mein kya kehte hain?",
        a: "Flax seeds ko Urdu mein السی (alsi / alsi ke beej) kaha jata hai.",
      },
      {
        q: "Can alsi be eaten raw?",
        a: "Yes, but ground and lightly roasted alsi is easier to digest and tastes better. Whole raw seeds mostly pass through undigested.",
      },
      {
        q: "Is alsi the same as chia seeds?",
        a: "No. Both are high in fibre and omega-3, but chia seeds are smaller, can be eaten whole and form a gel in water. Alsi should be ground.",
      },
      {
        q: "What is the alsi price in Pakistan?",
        a: "See today's rate on our Flax Seeds product page or the live price list.",
      },
    ],
    productIds: [11, 9, 23],
  },
  {
    slug: "haldi-ke-fayde",
    title: "Haldi ke Fayde: Turmeric Benefits, Haldi Doodh and Pure Haldi",
    metaTitle: "Turmeric in Urdu (ہلدی): Haldi ke Fayde, Doodh & Purity",
    description:
      "Turmeric ko Urdu mein ہلدی (haldi) kehte hain. Haldi ke fayde, haldi doodh recipe with kali mirch, whole vs powder & pure haldi water test.",
    urduTitle: "ہلدی کے فائدے",
    published: "2026-12-01",
    updated: "2026-12-22",
    image: "/products/haldi-powder.jpg",
    imageAlt: "Haldi (ہلدی), turmeric powder",
    intro: [
      "Quick answer: turmeric ko Urdu mein ہلدی (haldi) kaha jata hai. Curcumin ke fayde hasil karne ke liye haldi doodh mein ek chutki kali mirch zaroor dalein.",
      "Haldi is in almost every Pakistani salan, and haldi doodh is the first thing many mothers make when someone catches a cold. It gives food its golden colour and has a long place in traditional home remedies.",
      "This guide covers what haldi is known for, how to make haldi doodh, whole vs powder, and how to avoid the adulterated haldi that is common in loose markets.",
    ],
    sections: [
      {
        heading: "Haldi ke fayde: what turmeric is known for",
        bullets: [
          "Contains curcumin, the compound behind its colour and most of its reputation.",
          "Curcumin is studied for its anti-inflammatory and antioxidant properties.",
          "Traditionally used in haldi doodh during colds and seasonal changes.",
          "Adds colour and an earthy flavour to food without artificial colouring.",
        ],
      },
      {
        heading: "Why add black pepper to haldi?",
        paragraphs: [
          "On its own the body absorbs very little curcumin. Black pepper contains piperine, which greatly improves how much curcumin the body takes in. That is why a pinch of kali mirch is often added to haldi doodh, and why haldi works well in salan cooked with oil and pepper.",
        ],
      },
      {
        heading: "How to make haldi doodh",
        bullets: [
          "Heat one glass of milk.",
          "Add a quarter to half a teaspoon of haldi powder and a small pinch of black pepper.",
          "Optional: a small piece of ginger or a pinch of cinnamon.",
          "Simmer for 2 to 3 minutes, then sweeten with a little honey once it cools slightly.",
        ],
        table: {
          caption: "Everyday uses of haldi (turmeric) and whole vs powder comparison",
          headers: ["Use / Form", "How to Use", "Key Tip"],
          rows: [
            ["Haldi Doodh (Golden Milk)", "1/4–1/2 tsp haldi simmered in 1 glass warm milk", "Always add a pinch of kali mirch (piperine) for absorption"],
            ["Daily Salan & Daal", "1/2–1 tsp added with spices in oil/ghee", "Healthy cooking fat helps absorb natural curcumin"],
            ["Whole Haldi (Sabut Gaanth)", "Store up to 12+ months; grind fresh as needed", "Best option to guarantee zero colour or starch fillers"],
          ],
        },
      },
      {
        heading: "Whole haldi or powder?",
        paragraphs: [
          "Whole haldi (gaanth) keeps its aroma for much longer, and grinding it yourself guarantees purity. Haldi powder is convenient for daily cooking; buy it in smaller packs from a source you trust so it stays fresh.",
        ],
      },
      {
        heading: "How to check if haldi is pure",
        bullets: [
          "Stir half a teaspoon into a glass of warm water. Pure haldi settles at the bottom and leaves the water lightly yellow; added colour streaks or tints the water strongly.",
          "Rub a pinch on your palm: pure haldi leaves a yellow stain that washes off with soap. An unusually bright, oily stain can mean added colour.",
          "Pure haldi smells earthy and warm; a dusty, flat smell often means fillers or old stock.",
          "Very cheap loose haldi is the most likely to be mixed with starch or colour.",
        ],
      },
      {
        heading: "How to store haldi",
        paragraphs: [
          "Keep haldi powder in an airtight, opaque container away from sunlight, which fades the colour and curcumin. Whole haldi keeps for a year or more in a dry jar.",
        ],
      },
    ],
    faq: [
      {
        q: "Turmeric ko Urdu mein kya kehte hain?",
        a: "Turmeric ko Urdu mein ہلدی (haldi) kaha jata hai — sabit haldi ko haldi ki gaanth aur pisi hui ko haldi powder kehte hain.",
      },
      {
        q: "Can I drink haldi doodh every day?",
        a: "Many people drink a glass of haldi doodh at night regularly. Keep the haldi to about half a teaspoon, and ask your doctor if you take blood thinners or have gallbladder problems.",
      },
      {
        q: "Is haldi good for the skin?",
        a: "Haldi is used in traditional ubtan and face masks. It can stain the skin briefly, and anyone with sensitive skin should do a patch test first.",
      },
      {
        q: "What is the haldi price in Pakistan?",
        a: "See today's rate on our Turmeric product page (powder or whole) or the live price list.",
      },
    ],
    productIds: [14, 17, 22],
  },
  {
    slug: "winter-dry-fruits-ke-fayde",
    title: "Winter Dry Fruits Guide: Badam, Akhrot, Pista, Kaju and Kishmish ke Fayde",
    metaTitle: "Dry Fruits Benefits & Fayde: Badam, Akhrot, Pista, Kaju Guide",
    description:
      "Winter dry fruits (خشک میوہ جات) benefits & fayde: badam, akhrot, pista, kaju aur kishmish rozana kitne khayein aur fresh kaise chunein.",
    urduTitle: "خشک میوہ جات کے فائدے",
    published: "2026-11-29",
    updated: "2026-12-16",
    image: "/categories/dry-fruits.jpg",
    imageAlt: "Dry fruits: almonds, walnuts, pistachios, cashews and raisins",
    intro: [
      "Quick answer: sardiyon ke mashhoor خشک میوہ جات (dry fruits) mein badam, akhrot, pista, kaju aur kishmish shamil hain. Rozana ek chhoti mutthi (lagbhag 30g) sada aur bina namak meva khana sehatmand aur balanced miqdar hai.",
      "When winter arrives in Pakistan, dry fruits come out in every home: badam for the children, akhrot by the heater, and a plate of mixed meva for guests. They are warming, filling and packed with nutrition.",
      "Here is what each dry fruit is good for, how much to eat in a day, and how to tell good quality from old or adulterated stock.",
    ],
    sections: [
      {
        heading: "Badam (almonds)",
        paragraphs: [
          "Almonds are rich in vitamin E, healthy monounsaturated fats, protein and magnesium. Soaked badam, peeled in the morning, is a long-standing tradition for children and students. 5 to 8 almonds a day is a good everyday amount.",
        ],
      },
      {
        heading: "Akhrot (walnuts)",
        paragraphs: [
          "Walnuts are one of the few nuts with significant omega-3 (ALA), along with antioxidants. They are especially popular in winter. 2 to 4 walnut halves a day is plenty. Fresh walnut kernels are light golden; dark, bitter kernels are old.",
        ],
      },
      {
        heading: "Pista (pistachios)",
        paragraphs: [
          "Pistachios are high in protein and fibre and contain lutein and zeaxanthin, which are linked to eye health. A small handful (around 20–30 pistachios) is a satisfying snack. Good pista is green inside and opens easily.",
        ],
      },
      {
        heading: "Kaju (cashews)",
        paragraphs: [
          "Cashews are creamy and mild, and a good source of magnesium, zinc and iron. They are used in korma and halwa as well as for snacking. Whole, white, unbroken kaju is the better grade.",
        ],
      },
      {
        heading: "Kishmish (raisins)",
        paragraphs: [
          "Raisins give natural sugar for quick energy, plus iron and fibre. Soaked kishmish is a common home remedy for energy in winter. Because they are sweet, a small handful is enough.",
        ],
      },
      {
        heading: "How many dry fruits should you eat a day?",
        paragraphs: [
          "Dry fruits are nutritious but calorie-dense. For most adults, one small handful of mixed nuts (about 30 grams) a day is a healthy amount. Children need less. Choose plain, unsalted and unfried dry fruits for daily eating.",
        ],
        table: {
          caption: "Daily dry fruit portions and key nutrition",
          headers: ["Dry Fruit", "Urdu Name", "Key Highlight", "Daily Portion (Adult)"],
          rows: [
            ["Almonds", "بادام (Badam)", "Vitamin E, magnesium, protein", "6–10 almonds (often soaked)"],
            ["Walnuts", "اخروٹ (Akhrot)", "Plant Omega-3 (ALA), antioxidants", "2–4 walnut halves"],
            ["Pistachios", "پستہ (Pista)", "Fibre, protein, lutein", "15–25 roasted/unsalted pistachios"],
            ["Cashews", "کاجو (Kaju)", "Magnesium, zinc, creamy energy", "8–12 whole kernels"],
            ["Raisins", "کشمش (Kishmish)", "Iron, natural quick energy", "1 tablespoon (15–20g)"],
          ],
        },
      },
      {
        heading: "How to buy good quality dry fruits",
        bullets: [
          "Check colour: kernels should be even and bright, not dark or spotted.",
          "Smell them: a sour or oily smell means old stock.",
          "Avoid very cheap mixed packs, which often hide broken or old pieces.",
          "Buy from sellers who state the origin and pack in sealed, moisture-proof pouches.",
          "Store in airtight jars; keep walnuts and pistachios in the fridge in hot weather.",
        ],
      },
    ],
    faq: [
      {
        q: "Should almonds be soaked?",
        a: "Soaking almonds overnight and peeling them makes them softer and easier to digest. Both soaked and raw almonds are nutritious.",
      },
      {
        q: "Are dry fruits good in winter?",
        a: "Yes. Dry fruits are warming, energy-dense and nutritious, which is why they are a winter tradition in Pakistan. Eat them in moderation.",
      },
      {
        q: "What is the price of dry fruits in Pakistan today?",
        a: "Our live price list shows today's rates for almonds, cashews, pistachios, walnuts and raisins, updated from the market.",
      },
    ],
    productIds: [1, 4, 3, 2, 6],
  },
  {
    slug: "ispaghol-chilka-ke-fayde",
    title: "Ispaghol Chilka ke Fayde: Psyllium Husk Benefits and How to Take It",
    metaTitle: "Ispaghol Chilka Benefits (اسپغول کے فائدے) – Psyllium Uses",
    description:
      "Ispaghol chilka (isabgol, psyllium husk) benefits & fayde: pani, milk ya dahi ke sath kaise lein, sahi waqt, dose aur ehtiyaat.",
    urduTitle: "اسپغول کے فائدے",
    published: "2026-11-29",
    updated: "2026-12-20",
    image: "/products/ispaghol.jpg",
    imageAlt: "Ispaghol chilka (اسپغول چھلکا) psyllium husk",
    intro: [
      "Quick answer: psyllium husk ko Urdu mein اسپغول چھلکا (ispaghol chilka) kehte hain. Qabz (constipation) ke liye 1 se 2 chamach pani ya neem-garam doodh mein foran pee lein, aur pait kharab ho to dahi (yogurt) ke sath lein.",
      "Ispaghol chilka, or psyllium husk, is a natural fibre found in almost every Pakistani home medicine cabinet. It is best known for keeping digestion regular.",
      "Here is how ispaghol works, the right way to take it, and the precautions to follow.",
    ],
    sections: [
      {
        heading: "What is ispaghol chilka?",
        paragraphs: [
          "Ispaghol chilka is the husk of the Plantago ovata seed. It is almost pure soluble fibre. When mixed with water it forms a soft gel, which is what makes it useful for digestion.",
        ],
      },
      {
        heading: "Ispaghol ke fayde",
        bullets: [
          "Widely used to relieve occasional constipation and keep bowel movements regular.",
          "Soluble fibre that helps you feel full, useful alongside a weight-management plan.",
          "Soluble fibre like psyllium is associated with healthy cholesterol levels.",
          "Taken with yogurt as a traditional remedy for an upset stomach.",
        ],
      },
      {
        heading: "How to take ispaghol",
        bullets: [
          "Mix 1 to 2 teaspoons in a full glass of water or milk and drink immediately, before it thickens.",
          "Follow with another glass of water.",
          "Many people take it at night before bed, or 30 minutes before a meal.",
          "For an upset stomach, mix with a bowl of yogurt (dahi).",
        ],
        table: {
          caption: "Traditional ways to take ispaghol chilka",
          headers: ["Goal", "Mix With", "Dose & Timing"],
          rows: [
            ["Relieving constipation (qabz)", "Full glass of lukewarm water or warm milk", "1–2 tsp before bed, drink immediately + 1 glass water"],
            ["Settling loose stomach", "Fresh plain yogurt (dahi)", "1 tsp stirred well, eaten without extra water"],
            ["Appetite & fibre support", "Full glass of room-temperature water", "1 tsp 30 minutes before meals"],
          ],
        },
      },
      {
        heading: "Precautions",
        bullets: [
          "Always take ispaghol with plenty of water; taking it dry can cause choking or blockage.",
          "Take medicines at least 2 hours apart from ispaghol, as fibre can affect absorption.",
          "Start with a small amount; too much at once can cause gas or bloating.",
          "If you have ongoing digestive problems, see a doctor rather than relying on ispaghol long term.",
        ],
      },
    ],
    faq: [
      {
        q: "What is psyllium husk called in Urdu?",
        a: "Psyllium husk ko Urdu mein اسپغول چھلکا (ispaghol chilka / isabgol) kehte hain.",
      },
      {
        q: "Can I take ispaghol every day?",
        a: "Many people take psyllium daily as a fibre supplement. Use a moderate amount with plenty of water, and ask your doctor if you have a medical condition.",
      },
      {
        q: "Is ispaghol good with milk or water?",
        a: "Both work. Water is the most common; warm milk at night is a popular alternative. Drink it quickly before it thickens.",
      },
      {
        q: "What is the price of ispaghol chilka in Pakistan?",
        a: "See today's rate on our Ispaghol Chilka product page or the live price list.",
      },
    ],
    productIds: [24, 23, 9],
  },
  {
    slug: "tukh-malanga-vs-chia-seeds",
    title: "Chia Seeds vs Tukh Malanga in Urdu: Differences, Benefits and Uses",
    metaTitle: "Chia Seeds vs Tukh Malanga Benefits & Uses in Urdu (Pakistan)",
    description:
      "Chia seeds vs tukh malanga (sabja) ka farq in Urdu: kaun sa weight loss aur garmi ke liye behtar hai, soak timing, taseer, aur nutrition.",
    urduTitle: "چیا سیڈز بمقابلہ تخم ملنگا",
    published: "2026-12-16",
    updated: "2026-12-16",
    image: "/products/chia-seeds.jpg",
    imageAlt: "Chia seeds (چیا سیڈز) and black edible seeds comparison",
    intro: [
      "Quick answer: chia seeds (چیا سیڈز) aur tukh malanga (تخم ملنگا / basil seeds) ek hi cheez nahi hain. Chia oval aur grey-speckled beej hain jo omega-3 aur protein se bharpoor hain, jabke tukh malanga chhote kale beej hain jo 5 minute mein phool kar thandak dete hain.",
      "Many shoppers in Pakistan buy tukh malanga thinking it is chia, or ask which seed works better for weight loss, digestion and summer heat.",
      "This guide gives a side-by-side comparison so you can pick the right seed for your kitchen and routine.",
    ],
    sections: [
      {
        heading: "Side-by-side comparison: Chia Seeds vs Tukh Malanga",
        table: {
          caption: "Key differences between chia seeds and tukh malanga",
          headers: ["Point", "Chia Seeds (چیا سیڈز)", "Tukh Malanga (تخم ملنگا)"],
          rows: [
            ["Botanical family", "Salvia hispanica (mint family)", "Ocimum basilicum (sweet basil)"],
            ["Dry appearance", "Oval, grey, brown & white speckles", "Tiny, teardrop-shaped, solid jet black"],
            ["Soak time in water", "15 to 20 minutes", "3 to 5 minutes"],
            ["Swollen texture", "Dense gel throughout", "Translucent white halo around black core"],
            ["Omega-3 & protein", "High plant Omega-3 (ALA) & protein", "Lower fat/protein; very high soluble fibre"],
            ["Popular uses in Pakistan", "Oats, smoothies, breakfast water, pudding", "Lemon water, Rooh Afza, falooda, sharbat"],
          ],
        },
      },
      {
        heading: "Which one should you choose?",
        bullets: [
          "Choose chia seeds for omega-3 fatty acids, plant protein, overnight oats, smoothies and longer fullness.",
          "Choose tukh malanga for quick summer cooling drinks, shikanjabeen, falooda and fast hydration in 3–5 minutes.",
          "Both provide helpful soluble fibre for digestion when soaked properly before drinking.",
        ],
      },
      {
        heading: "Safe soaking rule for both seeds",
        paragraphs: [
          "Never swallow a dry spoonful of either seed and chase it with water. Both expand rapidly when wet, so always soak 1 tablespoon in a full glass of water, milk or yogurt until fully gelled.",
        ],
      },
    ],
    faq: [
      {
        q: "Are chia seeds called tukh malanga in Urdu?",
        a: "No. Tukh malanga is basil seed (sabja). Chia seeds are called chia seeds (چیا سیڈز) in Urdu and come from a different plant.",
      },
      {
        q: "Which is better for weight loss: chia or tukh malanga?",
        a: "Both keep you full with soluble fibre, though chia adds more omega-3 and protein for breakfast bowls while tukh malanga makes a low-calorie summer drink.",
      },
      {
        q: "Where can I buy pure imported chia seeds in Pakistan?",
        a: "Nadeem Traders stocks cleaned, sealed chia seeds with daily market rates on our Chia Seeds page and nationwide Cash on Delivery.",
      },
    ],
    productIds: [9, 11, 24],
  },
  {
    slug: "asli-haldi-kalonji-dry-fruits-pehchan",
    title: "Asli vs Nakli Spices & Dry Fruits: How to Check Purity at Home",
    metaTitle: "Pure Haldi, Kalonji & Dry Fruits Purity Test: Benefits & Guide",
    description:
      "Asli haldi, kalonji, badam aur akhrot ki pehchan ghar par kaise karein: water test for turmeric, onion-seed vs kalonji, and fresh walnut checks.",
    urduTitle: "اصلی مصالحے اور خشک میوہ جات کی پہچان",
    published: "2026-12-16",
    updated: "2026-12-16",
    image: "/products/haldi-powder.jpg",
    imageAlt: "Pure turmeric powder (ہلدی) and spices purity test",
    intro: [
      "Quick answer: asli haldi garam pani mein neeche baith kar halka peela rang deti hai (chamkeela rang ya tezi se ghulna milawat ki nishani hai). Asli kalonji beej matte black aur tikona hota hai jisay masalne par teekhi khushbu aati hai.",
      "Loose open-sack spices and dry fruits are often mixed with artificial colour, starch, onion seed, or last season's rancid stock. Simple 30-second checks at home catch most common adulteration.",
    ],
    sections: [
      {
        heading: "Home purity tests for kitchen staples",
        table: {
          caption: "30-second kitchen checks for purity and freshness",
          headers: ["Ingredient", "How Pure Stock Behaves", "Warning Sign of Adulteration / Old Stock"],
          rows: [
            ["Haldi (Turmeric)", "Settles in warm water with pale yellow tint; warm earthy smell", "Bright neon streaks in water or flat dusty odour"],
            ["Kalonji (Black Seed)", "Matte triangular black seed; strong oregano-pepper aroma when crushed", "Shiny, smooth, odourless or mixed with brown/chaff dust"],
            ["Badam (Almonds)", "Even light-brown kernel; sweet, crisp snap", "Shrivelled dark surface, powdery bottom dust, bitter taste"],
            ["Akhrot (Walnuts)", "Light golden kernel; clean nut snap; mild aroma", "Dark oily giri, rubbery bend, or sharp paint-like smell"],
            ["Zeera (Cumin)", "Whole seeds sink and keep shape when rubbed in wet palm", "Turns muddy, releases dark grey tint, or smells grassy"],
          ],
        },
      },
      {
        heading: "Why sealed origin-labelled packs matter",
        bullets: [
          "Open sacks in damp weather absorb humidity and develop musty off-flavours quickly.",
          "Look for clear origin details (for example Changa Manga turmeric, Syrian kalonji, Iranian pistachio) and food-grade sealed pouches.",
          "Buy whole spices (sabut haldi, sabut kali mirch, sabut zeera) when you want maximum aroma and easy visual verification.",
        ],
      },
    ],
    faq: [
      {
        q: "How do I test if turmeric (haldi) has artificial colour?",
        a: "Drop half a teaspoon into a glass of warm water without stirring fast. Pure haldi settles cleanly at the bottom leaving a pale yellow tint; bright streaks usually mean added dye.",
      },
      {
        q: "How can I tell kalonji apart from onion seed?",
        a: "Rub 4–5 seeds between your fingers. True Nigella sativa (kalonji) has a crisp peppery-oregano aroma and matte triangular grains.",
      },
      {
        q: "How does Nadeem Traders prevent adulteration?",
        a: "We source batch-graded stock through Faisalabad's Grain Market, state the origin on product pages, and seal packs in moisture-barrier pouches before PostEx or local dispatch.",
      },
    ],
    productIds: [14, 12, 19],
  },
  {
    slug: "dry-fruits-taseer-guide",
    title: "Dry Fruits & Seeds Taseer Guide: Garm vs Thandi Taseer in Pakistan",
    metaTitle: "Dry Fruits Taseer (Garm vs Thandi) Benefits & Uses in Pakistan",
    description:
      "Kaun se dry fruits aur beej garm ya thandi taseer rakhte hain: badam, akhrot, kaju, kishmish, ispaghol aur chia seeds ke uses aur garmi mein khane ka tarika.",
    urduTitle: "خشک میوہ جات اور بیجوں کی تاثیر",
    published: "2026-12-16",
    updated: "2027-01-02",
    image: "/categories/dry-fruits.jpg",
    imageAlt: "Assorted dry fruits and edible seeds from Pakistan",
    intro: [
      "Quick answer: akhrot, pista, kaju aur alsi garm taseer mein shumar hote hain aur sardiyon mein pasand kiye jate hain, jabke ispaghol chilka aur bheege hue badam (chhilkay utar kar) halka aur muatadil ya thandak dene wala asar rakhte hain.",
      "Understanding traditional taseer (warming vs cooling nature) helps Pakistani households adjust portions between winter chills and 40°C summers.",
    ],
    sections: [
      {
        heading: "Warming vs neutral/cooling staples at a glance",
        table: {
          caption: "Traditional taseer & seasonal way to eat common dry fruits and seeds",
          headers: ["Item", "Urdu Name", "Traditional Taseer", "Best Seasonal Preparation"],
          rows: [
            ["Almonds", "بادام", "Mildly warm dry; lighter when soaked", "Soak overnight and peel in summer; eat dry or with milk in winter"],
            ["Walnuts", "اخروٹ", "Warm", "2–4 halves in winter mornings or in panjiri"],
            ["Pistachios & Cashews", "پستہ / کاجو", "Warm", "Keep portions small (15–20g) in warm months"],
            ["Flax Seeds", "السی", "Warm", "Roasted ground alsi in pinni, roti, or winter yogurt"],
            ["Sonf (Fennel)", "سونف", "Cooling / soothing", "Chew after meals year-round or brew cooling summer kahwa"],
            ["Chia Seeds", "چیا سیڈز", "Cooling / hydrating (when soaked)", "Soak 1 tbsp in water or nimbu pani 15–20 min before drinking"],
            ["Ispaghol Chilka", "اسپغول چھلکا", "Cooling", "Water, lassi, or dahi year-round for gentle digestion"],
          ],
        },
      },
      {
        heading: "How to eat dry fruits safely in summer",
        bullets: [
          "Soak almonds (5–8 kernels) or raisins (1 tbsp) overnight in clean water before eating in the morning.",
          "Cut warm nuts (walnuts, cashews) down to small garnish portions rather than large winter bowls.",
          "Pair meals with cooling herbs and fibres like sonf or ispaghol in yogurt when weather heats up.",
        ],
      },
    ],
    faq: [
      {
        q: "Can we eat badam (almonds) in hot summer weather?",
        a: "Yes. Soak 5 to 8 almonds overnight, peel off the thin brown skin in the morning, and eat them with breakfast — this is the traditional Pakistani summer method.",
      },
      {
        q: "Which seeds have a cooling taseer?",
        a: "Sonf (fennel seeds), tukh malanga (basil seeds), and ispaghol chilka are traditionally considered cooling and gentle in summer.",
      },
      {
        q: "What is the taseer of chia seeds in Urdu (chia vs tukh malanga)?",
        a: "Soaked chia seeds (چیا سیڈز) are considered neutral to mildly cooling (thandak dene wale) because they hold water and hydrate the body, though tukh malanga (basil seeds) is traditionally known as the stronger summer cooler in desi homes.",
      },
      {
        q: "Do soaked dry fruits still provide full nutrition?",
        a: "Yes. Soaking softens the texture and makes almonds or raisins easier to chew and digest without losing their core minerals and healthy fats.",
      },
    ],
    productIds: [1, 4, 10, 9],
  },
  {
    slug: "pumpkin-seeds-in-urdu",
    title: "Pumpkin Seeds in Urdu (کدو کے بیج): Benefits, Uses & Daily Dose",
    metaTitle: "Pumpkin Seeds in Urdu = کدو کے بیج (Kaddu ke Beej) & Price",
    description:
      "Pumpkin seeds ko Urdu mein کدو کے بیج (maghaz kaddu) kehte hain. Daily portion for zinc, sleep & men's health, roasting tips & Pakistan rate.",
    urduTitle: "کدو کے بیج کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-30",
    image: "/products/pumpkin-seeds.jpg",
    imageAlt: "Pumpkin seeds (کدو کے بیج), green pepitas",
    intro: [
      "Quick answer: pumpkin seeds ko Urdu mein کدو کے بیج (kaddu ke beej) kaha jata hai. Yeh zinc, magnesium aur plant protein se bharpoor hain; rozana 1 se 2 tablespoons (15–30g) khana sehatmand aur munasib miqdar hai.",
      "Green, flat pumpkin seeds (pepitas) have become a daily staple in Pakistan for smoothies, breakfast bowls, trail mixes and traditional seed blends.",
    ],
    sections: [
      {
        heading: "Pumpkin seeds meaning in Urdu",
        paragraphs: [
          "In Urdu, pumpkin seeds are called کدو کے بیج (kaddu ke beej) or مغز کدو (maghaz kaddu). Shelled green kernels are sold as pepitas or peeled pumpkin seeds, ready to eat straight from the pouch.",
        ],
        table: {
          caption: "Pumpkin seeds quick guide",
          headers: ["Topic", "Details"],
          rows: [
            ["Urdu name", "کدو کے بیج (Kaddu ke beej) / مغز کدو"],
            ["Key nutrients", "Zinc, magnesium, iron, plant protein, healthy fats"],
            ["Daily adult portion", "1–2 tablespoons (15–30 grams)"],
            ["Best ways to eat", "Lightly dry-roasted, over oats/yogurt, salads, or mixed seeds"],
          ],
        },
      },
      {
        heading: "Key benefits of pumpkin seeds",
        bullets: [
          "Rich in zinc, supporting immunity and everyday skin and hair health.",
          "High in magnesium, which plays a role in sleep quality, muscles and energy.",
          "Contains plant protein and fibre to help keep you full between meals.",
          "Traditionally eaten alongside sunflower and flax seeds as a nutrient-dense snack.",
        ],
      },
    ],
    faq: [
      {
        q: "Pumpkin seeds ko Urdu mein kya kehte hain?",
        a: "Urdu mein pumpkin seeds ko کدو کے بیج (kaddu ke beej) ya مغز کدو (maghaz kaddu) kaha jata hai.",
      },
      {
        q: "How many pumpkin seeds should I eat per day?",
        a: "One to two tablespoons (about 15 to 30 grams) of plain or lightly roasted pumpkin seeds daily is a sensible amount for most adults.",
      },
      {
        q: "What is the price of pumpkin seeds in Pakistan?",
        a: "Check today's pack and per-kg rate on our Pumpkin Seeds product page or the live daily price list with Cash on Delivery nationwide.",
      },
    ],
    productIds: [8, 7, 9],
  },
  {
    slug: "sunflower-seeds-in-urdu",
    title: "Sunflower Seeds in Urdu (سورج مکھی کے بیج): Benefits & Uses",
    metaTitle: "Sunflower Seeds in Urdu (سورج مکھی): Benefits & Daily Use",
    description:
      "Sunflower seeds ko Urdu mein سورج مکھی کے بیج (surajmukhi) kehte hain. Vitamin E benefits, how to eat daily, roasted vs raw & Pakistan rate.",
    urduTitle: "سورج مکھی کے بیج کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-19",
    image: "/products/sunflower-seeds.jpg",
    imageAlt: "Sunflower seeds (سورج مکھی کے بیج) kernels",
    intro: [
      "Quick answer: sunflower seeds ko Urdu mein سورج مکھی کے بیج (surajmukhi ke beej) kaha jata hai. Yeh vitamin E, selenium aur healthy fats ka behtareen zariya hain; rozana 1 mutthi (20–30g) khana kaafi hota hai.",
      "Mild, nutty and crunchy, shelled sunflower seeds are one of the easiest everyday seeds to add to snacks, baking, salads and breakfast.",
    ],
    sections: [
      {
        heading: "How to use sunflower seeds every day",
        table: {
          caption: "Everyday ways to use sunflower seeds",
          headers: ["Use", "How to Prepare", "Common Amount"],
          rows: [
            ["Daily snack", "Dry-roast plain kernels for 2–3 minutes with a pinch of salt", "1 small handful (20–30g)"],
            ["Breakfast bowls", "Sprinkle over rolled oats, dahi or chia pudding", "1 tablespoon"],
            ["Seed mix", "Combine with pumpkin seeds, flax seeds and almonds", "1–2 tablespoons"],
            ["Roti & baking", "Fold into multigrain dough, granola or homemade crackers", "2 tablespoons per batch"],
          ],
        },
      },
      {
        heading: "Storage & freshness tips",
        paragraphs: [
          "Because sunflower seeds contain healthy natural oils, store opened packs in an airtight jar away from sunlight and heat. In summer, refrigeration keeps them crunchy for months without turning rancid.",
        ],
      },
    ],
    faq: [
      {
        q: "Sunflower seeds ko Urdu mein kya kehte hain?",
        a: "Sunflower seeds ko Urdu mein سورج مکھی کے بیج (surajmukhi ke beej) kaha jata hai.",
      },
      {
        q: "Should sunflower seeds be eaten raw or roasted?",
        a: "Both are nutritious. Raw unsalted kernels suit smoothies and oats, while lightly dry-roasted kernels make a crunchy snack.",
      },
      {
        q: "What is the price of sunflower seeds in Pakistan?",
        a: "See live market prices per pack and per kg on our Sunflower Seeds product page or daily price list.",
      },
    ],
    productIds: [7, 8, 11],
  },
  {
    slug: "cumin-seeds-in-urdu",
    title: "Cumin Seeds in Urdu (زیرہ): Zeera Benefits, Water & Kitchen Uses",
    metaTitle: "Cumin Seeds in Urdu = زیرہ (Safaid vs Kala Zeera & Water)",
    description:
      "Cumin seeds ko Urdu mein زیرہ (zeera/jeera) kehte hain. Safaid vs kala (shahi) zeera table, zeera water recipe & live Pakistan price per kg.",
    urduTitle: "زیرہ کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-30",
    image: "/products/zeera.jpg",
    imageAlt: "Cumin seeds (زیرہ), whole white zeera",
    intro: [
      "Quick answer: cumin seeds ko Urdu mein زیرہ (zeera ya jeera) kaha jata hai. Khanay mein khushbu aur tarka lagane ke ilawa, zeera hazmay (digestion) aur gas kam karne ke liye zeera pani ke taur par istemal hota hai.",
      "Whole cumin is foundational in Pakistani cooking — from daal tarka and pulao to raita and garam masala blends.",
    ],
    sections: [
      {
        heading: "Safaid zeera vs kala (shahi) zeera",
        table: {
          caption: "Difference between white cumin and black/shahi cumin",
          headers: ["Type", "Urdu Name", "Aroma & Flavour", "Best Dishes"],
          rows: [
            ["White cumin", "سفید زیرہ (Safaid zeera)", "Warm, earthy, strong everyday aroma", "Daal tarka, zeera rice, salan, raita, chaat masala"],
            ["Black / Shahi cumin", "کالا / شاہی زیرہ", "Thinner, darker, sweeter smoky aroma", "Biryani, yakhni pulao, korma, nihari"],
          ],
        },
      },
      {
        heading: "How to make zeera water (pani)",
        bullets: [
          "Soak 1 teaspoon of whole safaid zeera in a glass of water overnight, or boil for 5 minutes.",
          "Strain and drink lukewarm in the morning after breakfast or heavy meals.",
          "To test pure zeera at home, rub a pinch between wet palms — pure cumin keeps its colour and aroma without turning muddy.",
        ],
      },
    ],
    faq: [
      {
        q: "Cumin seeds ko Urdu mein kya kehte hain?",
        a: "Cumin seeds ko Urdu mein زیرہ (zeera ya jeera) kaha jata hai.",
      },
      {
        q: "Is whole cumin better than cumin powder?",
        a: "Whole cumin keeps its essential oils and aroma far longer. Lightly dry-roasting and grinding small batches at home gives the strongest flavour for raita and curries.",
      },
      {
        q: "What is the zeera price per kg in Pakistan today?",
        a: "Check today's wholesale-linked rate on our Cumin Seeds page or live daily price list.",
      },
    ],
    productIds: [19, 10, 18],
  },
  {
    slug: "cloves-in-urdu",
    title: "Cloves in Urdu (لونگ): Laung ke Fayde, Benefits & Daily Uses",
    metaTitle: "Cloves in Urdu = لونگ (Laung): Water Test, Fayde & Price",
    description:
      "Cloves ko Urdu mein لونگ (laung) kehte hain — whole vs powder uses, water freshness test, tooth & throat comfort & Pakistan rate (Rs 599/100g).",
    urduTitle: "لونگ کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-30",
    image: "/products/cloves.jpg",
    imageAlt: "Cloves (لونگ), whole aromatic laung buds",
    intro: [
      "Quick answer: cloves ko Urdu mein لونگ (laung) kaha jata hai. Yeh garma garam khushbudar sabut masala hai jo biryani, pulao, chai aur kahwa mein istemal hota hai; eugenol ki wajah se dant aur galay ke aaram ke liye bhi mashhoor hai.",
      "Fresh whole cloves should look plump and dark reddish-brown with the small round flower head intact.",
    ],
    sections: [
      {
        heading: "Laung uses & simple kitchen amounts",
        table: {
          caption: "Everyday uses of whole cloves (laung)",
          headers: ["Use", "How to Use", "Amount"],
          rows: [
            ["Biryani, pulao & korma", "Add whole to hot oil or yakhni potli", "2–4 whole cloves"],
            ["Winter kahwa / masala chai", "Simmer with elaichi, ginger and cinnamon", "1–2 cloves per cup"],
            ["Traditional breath & tooth comfort", "Hold lightly against tooth or chew briefly (do not overdo)", "1 whole clove"],
          ],
        },
      },
      {
        heading: "How to test if cloves are fresh & high-oil",
        bullets: [
          "Drop a clove in water: oil-rich, fresh cloves sink or float upright vertically rather than lying flat.",
          "Press the head gently with your fingernail — fresh laung releases a faint oily sheen and strong sweet-spicy scent.",
        ],
      },
    ],
    faq: [
      {
        q: "Cloves ko Urdu mein kya kehte hain?",
        a: "Cloves ko Urdu mein لونگ (laung) kaha jata hai.",
      },
      {
        q: "Clove powder ko Urdu mein kya kehte hain?",
        a: "Clove powder ko Urdu mein پسی ہوئی لونگ (pisi hui laung / laung powder) kaha jata hai. Sabut laung ko ghar par halka pees kar istemal karne se khushbu aur tail dono zyada mehfooz rehte hain.",
      },
      {
        q: "How do I know if cloves are pure and fresh?",
        a: "Good cloves keep their round top bud intact, smell strongly aromatic, and sink or stand vertically in a glass of water.",
      },
      {
        q: "What is the price of cloves (laung) in Pakistan?",
        a: "See live pack and per-kg rates on our Cloves product page or daily price list.",
      },
    ],
    productIds: [22, 20, 17],
  },
  {
    slug: "cardamom-in-urdu",
    title: "Cardamom in Urdu (الائچی): Sabz vs Bari Elaichi Benefits & Uses",
    metaTitle: "Cardamom in Urdu = الائچی (Sabz vs Bari Elaichi Difference)",
    description:
      "Cardamom ko Urdu mein الائچی (elaichi) kehte hain. Sabz/choti vs bari/kali elaichi table, chai & biryani uses & today's Pakistan elaichi price.",
    urduTitle: "الائچی کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-30",
    image: "/products/green-cardamom.jpg",
    imageAlt: "Green cardamom (سبز الائچی) pods",
    intro: [
      "Quick answer: cardamom ko Urdu mein الائچی (elaichi) kaha jata hai. Sabz / choti elaichi (green cardamom) chai, kheer aur mithaiyon mein istemal hoti hai, jabke bari / kali elaichi (black cardamom) biryani, nihari aur yakhni ko smoky khushbu deti hai.",
      "Knowing which cardamom pod to use changes the entire aroma of Pakistani sweets, tea and slow-cooked meat dishes.",
    ],
    sections: [
      {
        heading: "Green (Sabz) vs Black (Bari) Cardamom",
        table: {
          caption: "Comparing green cardamom and black cardamom",
          headers: ["Feature", "Green Cardamom (سبز الائچی)", "Black Cardamom (بڑی / کالی الائچی)"],
          rows: [
            ["Common Urdu names", "Sabz elaichi, choti elaichi", "Bari elaichi, kali elaichi, moti elaichi"],
            ["Flavour profile", "Sweet, floral, citrusy, cooling", "Bold, smoky, earthy, camphor-like"],
            ["Best dishes", "Chai, kheer, sheer khurma, halwa, pulao", "Nihari, paya, biryani, karahi, garam masala"],
            ["Typical origin", "Guatemala / India", "India / Nepal"],
          ],
        },
      },
      {
        heading: "Tips for buying & storing elaichi",
        bullets: [
          "For green cardamom, choose plump bright-green pods rather than pale yellowish or split dry pods.",
          "Store in an airtight glass jar away from stove heat so the volatile aroma lasts for months.",
        ],
      },
    ],
    faq: [
      {
        q: "Cardamom ko Urdu mein kya kehte hain?",
        a: "Cardamom ko Urdu mein الائچی (elaichi) kaha jata hai — green ko سبز / چھوٹی الائچی aur black ko بڑی / کالی الائچی kehte hain.",
      },
      {
        q: "Can I substitute black cardamom for green cardamom?",
        a: "No — black cardamom is strongly smoky and meant for savoury meat gravies, while green cardamom is sweet and floral for chai and desserts.",
      },
      {
        q: "What is the price of green and black cardamom in Pakistan?",
        a: "Both are updated daily on our Green Cardamom, Black Cardamom and live price list pages with Cash on Delivery.",
      },
    ],
    productIds: [20, 21, 22],
  },
  {
    slug: "black-pepper-in-urdu",
    title: "Black Pepper in Urdu (کالی مرچ): Kali Mirch Benefits & Uses",
    metaTitle: "Black Pepper in Urdu = کالی مرچ: Whole vs Powder & Price",
    description:
      "Black pepper ko Urdu mein کالی مرچ (kali mirch) kehte hain. Whole vs powder aroma guide, pure sink test, haldi pairing & today's Pakistan price.",
    urduTitle: "کالی مرچ کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-30",
    image: "/products/black-pepper.jpg",
    imageAlt: "Whole black peppercorns (کالی مرچ)",
    intro: [
      "Quick answer: black pepper ko Urdu mein کالی مرچ (kali mirch) kaha jata hai. Ismein mojood piperine hazmay ko behtar banane aur haldi ke curcumin ko jism mein jazb karne mein madad karta hai.",
      "Freshly cracked whole black peppercorns deliver much brighter warmth and aroma than stale pre-ground pepper.",
    ],
    sections: [
      {
        heading: "Whole vs ground kali mirch",
        table: {
          caption: "Comparing whole peppercorns and ground black pepper",
          headers: ["Format", "Aroma Retention", "Purity Check", "Best Use"],
          rows: [
            ["Whole (Sabut)", "12–18 months in airtight jar", "Easy to verify heavy sinking peppercorns", "Yakhni, pulao, karahi, fresh pepper mill"],
            ["Powder (Pisi hui)", "2–4 months once opened", "Buy from sealed origin-labelled pack", "Soups, omelettes, raita, finishing dishes"],
          ],
        },
      },
      {
        heading: "How to check if black pepper is pure",
        bullets: [
          "Drop a few whole peppercorns into water: dense, pure black pepper sinks while light filler seeds float.",
          "Crush one berry — real kali mirch releases a sharp, warm peppery aroma immediately.",
        ],
      },
    ],
    faq: [
      {
        q: "Black pepper ko Urdu mein kya kehte hain?",
        a: "Black pepper ko Urdu mein کالی مرچ (kali mirch) kaha jata hai.",
      },
      {
        q: "Why add a pinch of black pepper to haldi doodh?",
        a: "Black pepper contains piperine, which significantly improves how well the body absorbs curcumin from turmeric (haldi).",
      },
      {
        q: "What is the kali mirch price in Pakistan today?",
        a: "Check live rates for whole and powdered packs on our Black Pepper page or daily price list.",
      },
    ],
    productIds: [17, 14, 22],
  },
  {
    slug: "raisins-in-urdu",
    title: "Raisins in Urdu (کشمش): Kishmish ke Fayde, Soaked Uses & Price",
    metaTitle: "Raisins in Urdu = کشمش (Kishmish): Benefits, Soaked & Price",
    description:
      "Raisins ko Urdu mein کشمش (kishmish / kashmish) kehte hain. Bheegi kishmish ke fayde, kishmish vs munakka farq, uses & today's Pakistan rate.",
    urduTitle: "کشمش کے فائدے",
    published: "2026-12-19",
    updated: "2027-01-02",
    image: "/products/kishmish.jpg",
    imageAlt: "Golden Afghan raisins (کشمش)",
    intro: [
      "Quick answer: raisins ko Urdu mein کشمش (kishmish — aksar log kashmish bhi likhte hain) kaha jata hai. Yeh iron, fibre aur qudrati tawanai ka aasan zariya hain; subah 1 tablespoon bheegi hui kishmish khana hazmay aur energy ke liye maqbool desi aadat hai.",
      "Sweet golden Afghan kishmish is used daily across Pakistan in snacks, kheer, zarda, pulao and dry-fruit mixes.",
    ],
    sections: [
      {
        heading: "How to eat kishmish & daily portions",
        table: {
          caption: "Common ways to enjoy kishmish (raisins)",
          headers: ["Method", "How to Prepare", "Portion"],
          rows: [
            ["Soaked morning raisins", "Soak in clean water overnight; eat raisins and drink water", "1 tablespoon (15–20g)"],
            ["Winter dry-fruit mix", "Combine with badam, akhrot and pista", "1 small handful total"],
            ["Desserts & rice", "Rinse well and add to kheer, zarda, halwa or pulao", "2–3 tablespoons per pot"],
          ],
        },
      },
      {
        heading: "Choosing clean, fresh raisins",
        bullets: [
          "Good kishmish feels soft, slightly plump and evenly golden-amber — not hard, overly sticky or dusty.",
          "Golden/green Afghan kishmish is usually seedless and sweet for snacks and desserts, while munakka (larger dark brown raisins) has seeds inside.",
          "People managing blood sugar should keep portions modest because dried grapes carry concentrated natural sugars.",
        ],
      },
    ],
    faq: [
      {
        q: "Raisins ko Urdu mein kya kehte hain?",
        a: "Raisins ko Urdu mein کشمش (kishmish ya kashmish) kaha jata hai.",
      },
      {
        q: "Kishmish aur munakka mein kya farq hai?",
        a: "Kishmish (golden/green raisins) choti, narm aur aam taur par baghair beej ke hoti hai — kheer, zarda aur snacks ke liye best. Munakka bari, gehri bhoori aur beej wali kishmish hoti hai jo sardiyon mein bhego kar khayi jati hai.",
      },
      {
        q: "Are soaked raisins better than dry?",
        a: "Both provide iron and natural energy. Soaking overnight softens the skin and makes them easier to digest for many people.",
      },
      {
        q: "What is the kishmish price in Pakistan today?",
        a: "See live Afghan kishmish pack and per-kg rates on our Kishmish product page or daily price list.",
      },
    ],
    productIds: [6, 1, 4],
  },
  {
    slug: "pistachio-in-urdu",
    title: "Pistachio in Urdu (پستہ): Pista ke Fayde, Roasted vs Giri & Price",
    metaTitle: "Pistachio in Urdu (پستہ): Pista Benefits, Uses & Price",
    description:
      "Pistachio ko Urdu mein پستہ (pista) kehte hain. Pista benefits, protein & eye health, salted shell vs unsalted giri & today's Pakistan price.",
    urduTitle: "پستہ کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-19",
    image: "/products/pista.jpg",
    imageAlt: "Iranian pistachios (پستہ) in shell",
    intro: [
      "Quick answer: pistachio ko Urdu mein پستہ (pista) kaha jata hai. Yeh protein, fibre aur lutein se bharpoor dry fruit hai; rozana 15 se 25 dane (lagbhag 20–30g) khana sehatmand aur balanced miqdar hai.",
      "Iranian pistachios are prized in Pakistan for their naturally open shells, rich green kernels and crisp roasted flavour.",
    ],
    sections: [
      {
        heading: "In-shell roasted pista vs pista giri (kernels)",
        table: {
          caption: "Comparing in-shell pistachio and shelled kernels",
          headers: ["Type", "Taste & Texture", "Best For"],
          rows: [
            ["In-shell roasted pista", "Crisp, lightly salted, naturally open shell", "Evening snacking and serving guests"],
            ["Unsalted pista giri (kernels)", "Clean green kernel, ready to slice or blend", "Kheer, kulfi, halwa, sheer khurma & baking"],
          ],
        },
      },
      {
        heading: "How to spot fresh quality pistachios",
        bullets: [
          "Naturally open cream shells with vibrant green-yellow kernels inside mean fresh crop.",
          "Avoid stale or damp-smelling stock; store opened packs airtight (refrigerated in warm summer months).",
        ],
      },
    ],
    faq: [
      {
        q: "Pistachio ko Urdu mein kya kehte hain?",
        a: "Pistachio ko Urdu mein پستہ (pista) kaha jata hai.",
      },
      {
        q: "How many pistachios can I eat daily?",
        a: "Around 15 to 25 pistachios (20–30 grams) per day is a common serving for adults. Choose lightly salted or unsalted packs for everyday eating.",
      },
      {
        q: "What is the 200g and 1kg pista price in Pakistan?",
        a: "Check live Iranian pistachio prices on our Pistachios product page or daily price list updated from Faisalabad's grain market.",
      },
    ],
    productIds: [3, 1, 2],
  },
  {
    slug: "cashew-in-urdu",
    title: "Cashew in Urdu (کاجو): Kaju ke Fayde, Raw vs Roasted & Price",
    metaTitle: "Cashew in Urdu = کاجو (Kaju): Raw vs Roasted & Live Price",
    description:
      "Cashew ko Urdu mein کاجو (kaju) kehte hain. Raw vs roasted comparison, 8–12 nuts daily dose, korma paste tip & live Pakistan kaju price.",
    urduTitle: "کاجو کے فائدے",
    published: "2026-12-19",
    updated: "2026-12-30",
    image: "/products/cashews.jpg",
    imageAlt: "Whole creamy cashews (کاجو)",
    intro: [
      "Quick answer: cashew ko Urdu mein کاجو (kaju) kaha jata hai. Yeh magnesium, zinc aur iron ka creamy dry fruit hai; rozana 8 se 12 sabit kaju (lagbhag 20–30g) khana sehatmand aur munasib miqdar hai.",
      "Whole white cashews are loved across Pakistan both as a rich snack and ground into silky gravies for shahi korma, pulao and halwa.",
    ],
    sections: [
      {
        heading: "Raw vs roasted kaju: which to buy?",
        table: {
          caption: "Comparing raw and roasted cashews",
          headers: ["Type", "Flavour", "Best Uses"],
          rows: [
            ["Raw whole kaju", "Creamy, mildly sweet, soft snap", "Korma paste, kheer, halwa, soaking & daily eating"],
            ["Roasted kaju", "Toasty, crisp, savoury crunch", "Tea-time snacking and serving guests"],
          ],
        },
      },
      {
        heading: "Choosing & storing fresh cashews",
        bullets: [
          "Look for whole, unbroken ivory-white kernels with no yellow spots, insect holes or sour oil odour.",
          "Keep airtight in a cool cupboard or fridge in hot weather so kaju stays crunchy.",
        ],
      },
    ],
    faq: [
      {
        q: "Cashew ko Urdu mein kya kehte hain?",
        a: "Cashew ko Urdu mein کاجو (kaju) kaha jata hai.",
      },
      {
        q: "How many cashews should I eat per day?",
        a: "About 8 to 12 whole cashews (20–30 grams) daily is a sensible portion for most adults. Avoid if you have a tree-nut allergy.",
      },
      {
        q: "What is the kaju price in Pakistan today?",
        a: "See live raw and roasted cashew rates on our Cashews product page or daily price list.",
      },
    ],
    productIds: [2, 3, 1],
  },
  {
    slug: "red-chilli-in-urdu",
    title: "Red Chilli in Urdu (لال مرچ): Gol Mirch, Dara Mirch & Powder Guide",
    metaTitle: "Red Chilli in Urdu = لال مرچ (Dara Mirch, Gol & Powder)",
    description:
      "Red chilli ko Urdu mein لال مرچ, flakes ko دڑا مرچ (dara mirch) aur button chilli ko گول مرچ kehte hain. Differences, colour test & Pakistan price.",
    urduTitle: "لال مرچ، گول مرچ اور دڑا مرچ",
    published: "2026-12-20",
    updated: "2026-12-30",
    image: "/products/gol-mirch.jpg",
    imageAlt: "Round red chilli (گول مرچ) and Sindh red chillies",
    intro: [
      "Quick answer: red chilli ko Urdu mein لال مرچ (lal mirch) kaha jata hai. Round button chillies ko گول مرچ (gol mirch) aur crushed chilli flakes ko دڑا مرچ / کٹی لال مرچ (dara mirch) kehte hain.",
      "Kunri and Sindh chillies are prized across Pakistan for natural crimson colour, clean heat and unmistakable aroma in daal, karahi, achaar and tarka.",
    ],
    sections: [
      {
        heading: "Gol mirch vs dara mirch vs lal mirch powder",
        table: {
          caption: "Comparing Pakistani red chilli varieties",
          headers: ["Type", "Urdu Name", "Best Dishes & Uses"],
          rows: [
            ["Round Red Chilli (Button)", "گول مرچ (Gol Mirch)", "Daal tarka, kadhi pakora, achar and whole-spice tempering"],
            ["Chilli Flakes (Crushed)", "دڑا مرچ (Dara Mirch)", "Karahi, nihari, chaat, pizza and dry spice rubs"],
            ["Red Chilli Powder", "پسی لال مرچ (Lal Mirch)", "Daily handi, salan, biryani, korma and marinades"],
          ],
        },
      },
      {
        heading: "How to spot pure, colour-free lal mirch",
        bullets: [
          "Stir half a teaspoon of chilli powder into water: pure chilli settles slowly, while artificial red dye streaks immediately.",
          "Buy whole gol mirch or sun-dried pods with bright brick-red skin and intact seeds for maximum aroma.",
          "Store in an airtight glass jar away from stove steam so colour stays fresh without clumping.",
        ],
      },
    ],
    faq: [
      {
        q: "Round red chilli (button chilli) ko Urdu mein kya kehte hain?",
        a: "Round red chilli ko Urdu mein گول مرچ یا گول لال مرچ (gol mirch) kehte hain. Yeh daal aur kadhi ke tarkay ke liye sab se zyada istemal hoti hai.",
      },
      {
        q: "Chilli flakes ko Urdu mein kya kehte hain?",
        a: "Chilli flakes ko Urdu mein دڑا مرچ یا کٹی ہوئی لال مرچ (dara mirch / kutti lal mirch) kaha jata hai.",
      },
      {
        q: "What is the price of gol mirch and lal mirch in Pakistan today?",
        a: "Check live rates on our Round Red Chilli, Red Chilli and Chilli Flakes product pages or today's price list.",
      },
    ],
    productIds: [16, 13, 15],
  },
  {
    slug: "garam-masala-in-urdu",
    title: "Garam Masala (گرم مصالحہ): Whole vs Powder Ingredients & Uses",
    metaTitle: "Garam Masala (گرم مصالحہ): Whole vs Powder & Ingredients",
    description:
      "Sabut garam masala aur pisa garam masala ka farq, essential ingredients list (zeera, laung, elaichi, darchini, kali mirch), storage & Pakistan price.",
    urduTitle: "گرم مصالحہ کی پہچان اور استعمال",
    published: "2026-12-20",
    updated: "2026-12-20",
    image: "/products/garam-masala.jpg",
    imageAlt: "Whole garam masala (ثابت گرم مصالحہ) spice blend",
    intro: [
      "Quick answer: garam masala ko Urdu mein گرم مصالحہ hi kaha jata hai. Yeh sabut masalon (zeera, laung, kali mirch, sabz/bari elaichi, darchini aur tez patta) ka khushboodar blend hota hai.",
      "Fresh whole garam masala (sabut) goes into hot oil or rice stock, while freshly ground garam masala powder is sprinkled at the very end of cooking to keep its aroma strong.",
    ],
    sections: [
      {
        heading: "Whole (sabut) vs powder garam masala",
        table: {
          caption: "When to use whole vs ground garam masala",
          headers: ["Form", "When to Add", "Best Dishes"],
          rows: [
            ["Whole (ثابت)", "Start of cooking in hot oil/ghee or whole in yakhni", "Pulao, biryani, nihari, korma and daal tarka"],
            ["Powder (پسا ہوا)", "Last 2 minutes of cooking, off high heat", "Karahi, kofta, keema, halwa puri chana and daily salan"],
          ],
        },
      },
      {
        heading: "Why fresh grinding matters",
        bullets: [
          "Pre-ground commercial masala often includes excess fillers or stale dhania powder; whole blends let you verify every spice.",
          "Lightly dry-roast whole spices for 1–2 minutes before grinding in small monthly batches for restaurant-level fragrance.",
        ],
      },
    ],
    faq: [
      {
        q: "What spices are in Pakistani whole garam masala?",
        a: "Classic Pakistani garam masala combines zeera (cumin), kali mirch (black pepper), laung (cloves), bari and sabz elaichi (black and green cardamom), darchini (cinnamon) and tez patta (bay leaf).",
      },
      {
        q: "Should I buy whole or ground garam masala?",
        a: "Whole garam masala stays aromatic up to 12 months and works best for rice and yakhni; powder is convenient for finishing curries and karahi.",
      },
      {
        q: "What is the garam masala price in Pakistan today?",
        a: "See live prices for both whole and powder garam masala on our Garam Masala product page or daily price list.",
      },
    ],
    productIds: [18, 17, 22],
  },
  {
    slug: "oats-in-urdu",
    title: "Oats in Urdu (جئی): Jai Benefits, Weight Loss Uses & Daliya Difference",
    metaTitle: "Oats in Urdu = جئی (Jai, NOT Jau/Daliya!) & Weight Loss",
    description:
      "Oats ko Urdu mein جئی (jai) kehte hain — different from jau (barley) & wheat daliya! Comparison table, 5-min recipe & Pakistan price.",
    urduTitle: "جئی (اوٹس) کے فائدے",
    published: "2026-12-20",
    updated: "2026-12-30",
    image: "/products/oats.jpg",
    imageAlt: "Rolled oats (جئی) healthy breakfast cereal",
    intro: [
      "Quick answer: oats ko Urdu mein جئی (jai) kaha jata hai. Yeh jau (جَو / barley) aur gandum ke daliya se alag anaj hai jo beta-glucan soluble fibre se bharpoor hota hai.",
      "Rolled oats cook in just 5 minutes with milk or water and keep you full through busy mornings, making them a staple for heart health and weight management in Pakistan.",
    ],
    sections: [
      {
        heading: "Oats (jai) vs jau (barley) vs daliya",
        table: {
          caption: "Difference between oats, barley and wheat daliya",
          headers: ["Grain", "Urdu Name", "Cooking Time & Best Use"],
          rows: [
            ["Rolled Oats", "جئی (Jai)", "5 minutes; quick porridge, overnight oats, smoothies and pancakes"],
            ["Barley", "جَو (Jau)", "20–30 minutes; traditional talbina and summer cooling porridge"],
            ["Cracked Wheat", "دلیہ (Daliya)", "15–20 minutes; sweet milk daliya or savoury vegetable khichdi"],
          ],
        },
      },
      {
        heading: "Easy Pakistani breakfast ideas with oats",
        bullets: [
          "Cook 4 tablespoons rolled oats in milk with sliced badam, kishmish and a pinch of elaichi.",
          "Make savoury masala oats with onion, tomato, green chilli, haldi and a pinch of zeera.",
          "Blend dry oats into chilla or paratha dough to increase morning fibre.",
        ],
      },
    ],
    faq: [
      {
        q: "Oats ko Urdu mein kya kehte hain?",
        a: "Oats ko Urdu mein جئی (jai) kaha jata hai. Aksar log ghalti se ise jau (barley) samajhte hain, jabke dono alag anaj hain.",
      },
      {
        q: "Are oats good for weight loss and cholesterol?",
        a: "Yes. Oats are rich in beta-glucan soluble fibre, which supports healthy cholesterol levels and keeps you full longer than refined flour breakfasts.",
      },
      {
        q: "What is the price of oats in Pakistan today?",
        a: "See live pack and per-kg rates on our Oats product page or daily price list.",
      },
    ],
    productIds: [23, 24, 9],
  },
];

export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}

// The next guide in list order (so every guide is linked from at least one other), then those sharing the most products.
export function relatedGuides(slug: string, count = 3): Guide[] {
  const idx = GUIDES.findIndex((g) => g.slug === slug);
  const self = GUIDES[idx];
  if (!self) return GUIDES.slice(0, count);
  const others = [...GUIDES.slice(idx + 1), ...GUIDES.slice(0, idx)];
  const overlap = (g: Guide) => g.productIds.filter((id) => self.productIds.includes(id)).length;
  const [next, ...rest] = others;
  const byOverlap = rest
    .map((g, order) => ({ g, order, score: overlap(g) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((x) => x.g);
  return [next, ...byOverlap].slice(0, count);
}

export function guidesForProducts(productIds: number[]): Guide[] {
  return GUIDES.filter((g) => g.productIds.some((id) => productIds.includes(id)));
}

// Product id -> guide, for "Read the guide" links on product pages.
export function guideForProduct(productId: number) {
  return GUIDES.find((g) => g.productIds[0] === productId) ?? null;
}

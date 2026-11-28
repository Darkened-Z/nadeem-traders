export type GuideSection = { heading: string; paragraphs?: string[]; bullets?: string[] };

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
    metaTitle: "Kalonji ke Fayde (کلونجی کے فائدے) – Benefits & Uses",
    description:
      "Kalonji (black seed, Nigella sativa) benefits, daily uses, how much to eat, kalonji with honey, and how to spot pure kalonji. A practical guide for Pakistani kitchens.",
    urduTitle: "کلونجی کے فائدے",
    published: "2026-11-29",
    updated: "2026-11-29",
    image: "/products/kalonji.jpg",
    imageAlt: "Kalonji (کلونجی) black seeds, Nigella sativa",
    intro: [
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
    ],
    productIds: [12, 10, 9],
  },
  {
    slug: "sonf-ke-fayde",
    title: "Sonf ke Fayde: Fennel Seeds Benefits, Sonf Water and Uses",
    metaTitle: "Sonf ke Fayde (سونف کے فائدے) – Fennel Seeds Benefits",
    description:
      "Sonf (fennel seeds) benefits for digestion and fresh breath, how to make sonf ka pani, sonf in cooking, and how to choose good quality green sonf in Pakistan.",
    urduTitle: "سونف کے فائدے",
    published: "2026-11-29",
    updated: "2026-11-29",
    image: "/products/sonf.jpg",
    imageAlt: "Sonf (سونف) green fennel seeds",
    intro: [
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
    metaTitle: "Chia Seeds in Urdu (چیا سیڈز) – Benefits & How to Use",
    description:
      "Chia seeds meaning in Urdu, benefits, how to soak them, chia water for weight loss, daily amount, and the difference between chia and tukh malanga.",
    urduTitle: "چیا سیڈز کے فائدے",
    published: "2026-11-29",
    updated: "2026-11-29",
    image: "/products/chia-seeds.jpg",
    imageAlt: "Chia seeds (چیا سیڈز) in a bowl",
    intro: [
      "Chia seeds have become one of the most searched health foods in Pakistan, often for weight loss and breakfast. They are tiny, grey-black seeds that swell into a soft gel when soaked.",
      "This guide explains what chia seeds are called in Urdu, their benefits, the right way to soak and eat them, and how they differ from tukh malanga.",
    ],
    sections: [
      {
        heading: "Chia seeds meaning in Urdu",
        paragraphs: [
          "In Urdu, chia seeds are usually just called چیا سیڈز (chia seeds). They are often confused with tukh malanga (تخم ملنگا, basil seeds), which look similar but are a different plant. Chia seeds are oval and grey with speckles; tukh malanga is smaller, round and jet black.",
        ],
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
    slug: "winter-dry-fruits-ke-fayde",
    title: "Winter Dry Fruits Guide: Badam, Akhrot, Pista, Kaju and Kishmish ke Fayde",
    metaTitle: "Dry Fruits ke Fayde – Badam, Akhrot, Pista, Kaju Guide",
    description:
      "Benefits of almonds, walnuts, pistachios, cashews and raisins, how many to eat a day, soaked badam, and how to buy good quality dry fruits in Pakistan this winter.",
    urduTitle: "خشک میوہ جات کے فائدے",
    published: "2026-11-29",
    updated: "2026-11-29",
    image: "/categories/dry-fruits.jpg",
    imageAlt: "Dry fruits: almonds, walnuts, pistachios, cashews and raisins",
    intro: [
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
    metaTitle: "Ispaghol ke Fayde (اسپغول) – Psyllium Husk Benefits & Use",
    description:
      "Ispaghol chilka (psyllium husk) benefits for digestion, how to take it with water or yogurt, the right time and amount, and important precautions.",
    urduTitle: "اسپغول کے فائدے",
    published: "2026-11-29",
    updated: "2026-11-29",
    image: "/products/ispaghol.jpg",
    imageAlt: "Ispaghol chilka (اسپغول چھلکا) psyllium husk",
    intro: [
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
];

export function getGuide(slug: string) {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}

// Product id -> guide, for "Read the guide" links on product pages.
export function guideForProduct(productId: number) {
  return GUIDES.find((g) => g.productIds[0] === productId) ?? null;
}

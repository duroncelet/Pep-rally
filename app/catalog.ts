export type RallyConcept = {
  slug: string;
  title: string;
  category: string;
  forWhom: string;
  promise: string;
  inputs: string[];
  outcome: string[];
  guardrail: string;
  maker: string;
  status: "working" | "idea";
  href?: string;
  accent: "coral" | "green" | "blue" | "yellow";
  monogram: string;
  // Flat $10 per Rally, ruled by Kelly Nov 15, 2026. A Rally with no
  // priceCents renders "Price to be decided" and cannot open a checkout;
  // every listed Rally is priced, and tests/catalog-pricing.test.mjs
  // enforces it.
  priceCents?: number;
  sourceNote?: string;
};

export const rallyConcepts: RallyConcept[] = [
  {
    slug: "study-sprint",
    title: "Study Sprint",
    category: "Study",
    forWhom: "Students studying for nursing, NCLEX, LSAT or any test with their own materials",
    promise: "Turn question-and-answer notes into flashcards, a quiz game and a reusable offline mini-app.",
    inputs: ["Study questions and answers", "Deck name"],
    outcome: ["Interactive flashcards and shuffled quizzes", "Correct answers, streaks and elapsed time", "Replay missed questions", "An offline game in a single HTML file"],
    guardrail: "Use your own verified study notes. The examples are original terminology exercises, not official exam material or medical guidance. Do not add patient identifiers.",
    maker: "Pep Rally",
    status: "working",
    href: "/rally/study-sprint",
    accent: "yellow",
    monogram: "SS",
    priceCents: 1000,
  },
  {
    slug: "clinical-rotation-pocket-prep",
    title: "Clinical Rotation Pocket Prep",
    category: "Study",
    forWhom: "Nursing students heading into clinicals",
    promise: "Build a de-identified shift-prep checklist from the unit, learning goals, and instructor requirements.",
    inputs: ["Unit type", "Learning goals", "Instructor checklist"],
    outcome: ["Pre-shift prep list", "Questions to ask", "Post-shift reflection", "Reusable skills log", "A designed PDF packet to keep and print"],
    guardrail: "No patient names, identifiers, medical records, diagnosis, or treatment recommendations.",
    maker: "A clinical instructor or recent nursing graduate",
    status: "working",
    accent: "green",
    monogram: "CR",
    priceCents: 1000,
  },
  {
    slug: "etsy-profit-pricing-desk",
    title: "Etsy Profit & Pricing Desk",
    category: "Sell",
    forWhom: "Small product sellers who are tired of mystery margins",
    promise: "Turn materials, labor, packaging, fees, and shipping into a price you can explain—and profit scenarios you can compare.",
    inputs: ["Materials and labor", "Packaging and shipping", "Marketplace fees and target margin"],
    outcome: ["True unit cost", "Three price scenarios", "Break-even quantity", "Shareable pricing worksheet", "A designed PDF packet to keep and share"],
    guardrail: "The seller chooses the final price; fee assumptions stay visible and editable.",
    maker: "An experienced Etsy seller or bookkeeper",
    status: "working",
    accent: "coral",
    monogram: "EP",
    priceCents: 1000,
  },
  {
    slug: "travel-proposal-studio",
    title: "Travel Proposal Studio",
    category: "Plan",
    forWhom: "Independent travel advisers building client options",
    promise: "Turn a client brief into three clear stay-and-itinerary directions with tradeoffs, links, and a client-ready proposal.",
    inputs: ["Destination and dates", "Budget and traveler preferences", "Advisor hotel and activity shortlist"],
    outcome: ["Three comparable directions", "Hotel and activity shortlist", "Client decision page", "Proposal and follow-up draft", "Your own proposal link to send the client"],
    guardrail: "Live price and availability must be rechecked before booking; the adviser approves every recommendation.",
    maker: "A travel adviser",
    status: "working",
    accent: "blue",
    monogram: "TP",
    priceCents: 1000,
  },
  {
    slug: "farmers-market-morning-board",
    title: "Farmers Market Morning Board",
    category: "Work",
    forWhom: "Small growers preparing for market day",
    promise: "Combine the forecast, harvest list, preorders, inventory, and stand plan into one morning pack list.",
    inputs: ["Harvest-ready crops", "Preorders and inventory", "Market location and forecast"],
    outcome: ["Harvest quantities", "Packing checklist", "Stand layout", "Weather-aware market notes", "A designed PDF packet: the printed morning board"],
    guardrail: "The grower confirms food-safety, harvest, and pricing decisions.",
    maker: "A market gardener or farmstand operator",
    status: "working",
    accent: "green",
    monogram: "FM",
    priceCents: 1000,
  },
  {
    slug: "iep-meeting-organizer",
    title: "IEP Meeting Organizer",
    category: "School",
    forWhom: "Families and educators preparing for an IEP meeting",
    promise: "Organize goals, observations, questions, and documents into a calm meeting agenda and follow-up record.",
    inputs: ["Existing goals and documents", "Recent observations", "Questions and priorities"],
    outcome: ["Meeting agenda", "Question list", "Evidence organizer", "Decision and follow-up log", "A designed PDF packet to bring to the meeting"],
    guardrail: "Organization support—not legal, educational, or eligibility advice. The family and school make decisions together.",
    maker: "A special educator or experienced parent advocate",
    status: "working",
    accent: "yellow",
    monogram: "IE",
    priceCents: 1000,
  },
  {
    slug: "roommate-move-out-splitter",
    title: "Roommate Move-Out Splitter",
    category: "Home",
    forWhom: "Roommates trying to leave without a final group-chat war",
    promise: "Split shared tasks and costs, collect condition photos, and create a final agreement everyone can review.",
    inputs: ["Roommates and shared items", "Bills, deposits, and chores", "Condition photos and deadlines"],
    outcome: ["Task assignments", "Expense split", "Deposit evidence folder", "Final sign-off summary", "A designed PDF packet: the signed agreement"],
    guardrail: "Everyone reviews the split before any payment request or message is sent.",
    maker: "Someone who has survived a complicated move",
    status: "working",
    accent: "coral",
    monogram: "RM",
    priceCents: 1000,
  },
  {
    slug: "home-project-bid-compare",
    title: "Home Project Bid Compare",
    category: "Home",
    forWhom: "Homeowners comparing estimates that never use the same language",
    promise: "Normalize contractor bids into the same scope, allowances, exclusions, timing, and payment schedule.",
    inputs: ["Two or more estimates", "Must-haves and budget", "Questions for each contractor"],
    outcome: ["Side-by-side scope", "Missing-item flags", "Question list", "Decision record", "Your shared decision page + PDF record + Excel worksheet"],
    guardrail: "The homeowner verifies licenses, insurance, contract terms, and the final hiring decision.",
    maker: "A homeowner, contractor, or project manager",
    status: "working",
    accent: "blue",
    monogram: "HB",
    priceCents: 1000,
  },
  {
    slug: "festival-planner",
    title: "Festival Planner",
    category: "Plan",
    forWhom: "Festival groups planning the weekend together",
    promise: "Pick your artists and days, plan outfits, pack once, and split the group costs — one page for the whole crew.",
    inputs: ["Festival, artists, and days", "Outfit ideas by day", "Group members and shared costs"],
    outcome: ["Artist wishlist by day", "Outfit plan per day", "Packing list", "Group cost split", "Your own festival page + a PDF packet to keep"],
    guardrail: "Lineups and set times change; the festival's official schedule is the source of truth. No schedule or conflict flags until set times are published.",
    maker: "A festival regular",
    status: "working",
    accent: "yellow",
    monogram: "FP",
    priceCents: 1000,
  },
  {
    slug: "wedding-seating",
    title: "Wedding Seating Rally",
    category: "Plan",
    forWhom: "Couples and wedding planners organizing reception tables",
    promise: "Turn your guest list into a seating chart, print place cards, and give guests an easy way to find their table.",
    inputs: ["Guest names and private meal notes", "Tables and their capacities", "Who should sit together or apart"],
    outcome: ["Editable seating chart with conflict warnings", "Printable place cards", "Private venue and catering CSV", "Downloadable guest-only find-your-seat mini-app"],
    guardrail: "Confirm the venue layout and meal requirements before sharing. Guest exports show names and table assignments only; meal notes and preferences stay private.",
    maker: "Pep Rally",
    status: "working",
    href: "/rally/wedding-seating",
    accent: "coral",
    monogram: "WS",
    priceCents: 1000,
  },
];

export const findConcept = (slug: string) => rallyConcepts.find((item) => item.slug === slug);

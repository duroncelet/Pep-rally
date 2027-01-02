export const originals = [
  {
    slug: "bachelorette-blueprint",
    title: "The Bachelorette Blueprint",
    eyebrow: "THE ONE-STOP PARTY PLANNER",
    image: "/rallies/bachelorette-pool.jpg",
    price: "Free",
    appHref: "/rally/bachelorette",
    blurb: "Find places to stay, eat and go out, see who owes what, and share one Trip HQ with everyone.",
    included: ["Local places to stay, eat and go out", "Guest list and RSVPs", "Budget and split bills", "Itinerary with booking links", "Private group chat and packing list", "Trip HQ link, editable mini-app and PDF packet"],
    inputs: ["Destination and dates", "Guest list", "Lodging comfort amounts you collect", "Bride’s vibe and must-haves"],
    outputs: ["A realistic shared budget", "Places to stay with booking links", "A day-by-day itinerary", "Your own trip HQ site + a PDF packet to keep"],
    permissions: ["Your saved party plan", "Links you choose to open", "No bank or payment credentials stored by the Rally"],
    color: "coral",
    version: "Free planner · updated January 2027",
  },
  {
    slug: "garden-planner",
    title: "The Little Garden Planner",
    eyebrow: "A FREE WEATHER-AWARE GARDEN PLAN",
    image: "/rallies/lush-garden.jpg",
    price: "Free",
    appHref: "/rally/garden",
    blurb: "Turn your actual space, sunlight, setup, location, and favorite crops into a garden plan you can use all season.",
    included: ["Rows, beds, pots, or indoor", "Visual growing layout", "Live seven-day weather", "Weather-aware care tasks", "Garden journal", "Garden page link + PDF packet + customization prompts"],
    inputs: ["Location", "Growing setup and dimensions", "Daily sunlight", "Crops you actually want to eat"],
    outputs: ["A visual growing layout", "Crop assignments with room to adjust", "Weather-aware care list", "Your own garden page + a PDF packet to keep"],
    permissions: ["Approximate location for weather", "Your saved garden plan", "No precise location shared publicly"],
    color: "green",
    version: "Free planner",
  },
] as const;

export const findOriginal = (slug: string) => originals.find((item) => item.slug === slug);

import type { OutcomeDocument } from "./outcome-document";

// Part 1B, step B5: sample outcomes — finished examples the visitor opens
// first, clicks through, and replaces with her own details. Bachelorette +
// Garden first; the rest follow the same shape.
//
// These are explicitly labeled SAMPLES, rendered with a sample banner on the
// public page. Names are fictional first names; links may point to real venues. Any costs
// or booking statuses are illustrative, never a real person's trip or price quote.
export type SampleOutcome = { rallySlug: string; document: OutcomeDocument };

const bacheloretteSample: OutcomeDocument = {
  title: "Ari’s Bachelorette",
  subtitle: "New Orleans · April 29 to May 2, 2027 · 5 friends",
  sections: [
    { heading:"Before you book", paragraphs:["Jazz Fest is happening that weekend. Check hotel prices first, reserve dinner early and leave extra time to get around. If the festival isn’t part of the plan, compare other dates."] },
    { heading: "The weekend", columns: ["Day", "Time", "Plan", "Est. each (USD)", "Status"], rows: [
      ["Thu, Apr 29", "4 PM", "Hotel Peter & Paul — A historic hotel in the Marigny. Look at room options for the group.", "$200.00", "Idea"],
      ["Thu, Apr 29", "7:30 PM", "Welcome dinner near Frenchmen Street — Keep the first night easy.", "$45.00", "Idea"],
      ["Fri, Apr 30", "1 PM", "New Orleans Museum of Art — Spend an afternoon in City Park.", "$30.00", "Idea"],
      ["Fri, Apr 30", "7 PM", "Bar Brine — A Bywater dinner with plant-friendly options.", "$55.00", "Shortlisted"],
      ["Fri, Apr 30", "Evening", "Snug Harbor Jazz Bistro — Pick a show and see if there are seats together.", "$45.00", "Idea"],
      ["Sat, May 1", "Flexible", "The Mardi Gras School of Cooking — Make Louisiana classics together, or keep the afternoon open.", "$75.00", "Idea"],
      ["Sun, May 2", "10 AM", "Brunch and head home", "$30.00", "Idea"],
    ] },
    { heading: "Check or book", paragraphs:["These links go to real places, but the dates, costs and availability in this sample are not confirmed."], columns:["Place","Website"], rows:[
      ["Hotel Peter & Paul","https://ash.world/hotels/peter-and-paul/rooms"],
      ["New Orleans Museum of Art","https://noma.org/visit/visitor-information/"],
      ["Bar Brine","https://www.yousneakypickle.com/contact-us-reservations/"],
      ["Snug Harbor Jazz Bistro","https://snugjazz.com/"],
      ["The Mardi Gras School of Cooking","https://www.neworleans.com/listing/the-mardi-gras-school-of-cooking/32836/"],
      ["Jazz Fest official dates","https://www.nojazzfest.com/faq/"],
    ] },
    { heading: "What it’ll cost", paragraphs:["Example budget: $500 per person, or $2,500 for five people. This is a planning estimate, not a live quote. Leave room for rides, fees and surprises."] },
    { heading: "What to pack", paragraphs:["April and May are usually warm in New Orleans. Pack for sunny afternoons and bring a light layer for dinner. Check the forecast closer to the trip."] },
    { heading: "Stay shortlist", paragraphs:["Hotel Peter & Paul · Considering. Compare the room total and cancellation terms before booking."] },
    { heading: "Packing", paragraphs: ["☐ Comfortable shoes", "☐ Light layer", "☐ Dinner outfit", "☐ Sunscreen", "☐ Phone charger"] },
    { heading: "Group and RSVP", columns: ["Guest", "RSVP"], rows: [["Ari", "Yes"], ["Dana", "Yes"], ["Lee", "Yes"], ["Jo", "Maybe"], ["Priya", "Yes"]] },
    { heading: "Suggested repayments", paragraphs: ["Example only: Dana pays Lee $60. Jo pays Dana $25. Check each real bill before sending money."] },
  ],
};

const gardenSample: OutcomeDocument = {
  title: "The Portland Garden",
  subtitle: "Portland · 6-8 hours · 2 plots",
  sections: [
    { heading: "This week", paragraphs: ["Example: rain likely Thursday, so hold off watering until you check the soil.", "Water the seedlings — This week", "Thin the lettuce — This week"] },
    { heading: "Bed 1", paragraphs: ["Raised bed · 8 × 4 ft. Crop groups, not plant counts. Check variety spacing before planting."], grid: { columns: 2, cells: ["Tomatoes", "Lettuce", "Open", "Open"] } },
    { heading: "Bed 2", paragraphs: ["In-ground · 6 × 4 ft. Crop groups, not plant counts. Check variety spacing before planting."], grid: { columns: 2, cells: ["Beans", "Herbs", "Open", "Open"] } },
    { heading: "My planting calendar", paragraphs: [
      "Zone: 8b. Last frost: 2027-04-10. First frost: 2027-11-01.",
      "Source: gardener-recorded. These are gardener-recorded dates, not guarantees or an automatic local lookup.",
      "Tomatoes: outdoor target 2027-05-10; planted not recorded; packet harvest range 60–80 days.",
      "Lettuce: outdoor target 2027-04-15; planted 2027-04-12; packet harvest range 45–60 days.",
    ] },
    { heading: "Care board", paragraphs: ["To do: Water the seedlings - This week", "To do: Thin the lettuce - This week", "Done: Mulch Bed 1 - Last week"] },
    { heading: "Forecast note", paragraphs: ["Sample weather guidance for Portland. This is an illustration, not a current forecast. The live United States planner checks the National Weather Service.", "Forecasts change; refresh in the live garden before making a weather-dependent decision."] },
  ],
};

// Reserved slugs. They contain hyphens and exceed 12 characters, so they can
// never collide with a generated outcome slug (12 chars, no hyphens).
export const SAMPLE_OUTCOMES: Record<string, SampleOutcome> = {
  "sample-bachelorette-blueprint": { rallySlug: "bachelorette-blueprint", document: bacheloretteSample },
  "sample-garden-planner": { rallySlug: "garden-planner", document: gardenSample },
};

export function findSampleOutcome(slug: string): SampleOutcome | null {
  return SAMPLE_OUTCOMES[slug] ?? null;
}

export function sampleOutcomeHref(rallySlug: string): string | null {
  const slug = `sample-${rallySlug}`;
  return SAMPLE_OUTCOMES[slug] ? `/s/${slug}` : null;
}

import type { RallyConcept } from "./catalog";
import type { WorkingResult } from "./rally-results";
import type { OutcomeDocument } from "./outcome-document";

// Part 1B, step A6: the PDF-first Rallies. Per the outcome-model rule, these
// Rallies lead with the designed packet — the document you hand someone, file
// away, or print — while the mini-site stays secondary or private.
export const PDF_FIRST_SLUGS = [
  "iep-meeting-organizer",
  "roommate-move-out-splitter",
  "etsy-profit-pricing-desk",
  "clinical-rotation-pocket-prep",
  "farmers-market-morning-board",
  "home-project-bid-compare",
] as const;

// Festival Planner is mini-site-first, but ships a packet like Bachelorette
// (Part 1B, C1) — so it gets the PDF button without joining PDF_FIRST_SLUGS.
export const PACKET_SLUGS = [...PDF_FIRST_SLUGS, "festival-planner"] as const;

// PDF-only structural extras. The IEP's generated letter and one-pager already
// come from iepSections; adding another blank draft here would duplicate them.
function pdfExtras(slug: string): OutcomeDocument["sections"] {
  if (slug === "roommate-move-out-splitter") {
    return [{
      heading: "Sign-off",
      paragraphs: [
        "By signing, each roommate confirms they reviewed the amounts and condition notes above. Check the entered deductions and proceeds together before signing.",
        "Name: ______________________  Signature: ______________________  Date: __________",
        "Name: ______________________  Signature: ______________________  Date: __________",
        "Name: ______________________  Signature: ______________________  Date: __________",
        "Name: ______________________  Signature: ______________________  Date: __________",
      ],
    }];
  }
  return [];
}

// The packet mirrors the on-screen working result exactly: same headline,
// same summary, same sections in the same order, plus the guardrail the
// workspace already shows as "Before you use it". A buyer comparing the PDF
// against the screen sees the same outcome.
export function marketOutcomeDocument(concept: RallyConcept, result: WorkingResult): OutcomeDocument {
  return {
    title: result.headline,
    subtitle: result.summary,
    sections: [
      ...result.sections.map((section) => ({
        heading: section.title,
        paragraphs: [...(section.intro ? [section.intro] : []), ...section.items],
      })),
      ...pdfExtras(concept.slug),
      { heading: "Before using it", paragraphs: [concept.guardrail] },
    ],
  };
}

// Mini-site-first catalog Rallies: the outcome is shared with a client or a
// partner over days and weeks, so the workspace offers a shareable link.
// (The free originals share from their own workspaces; the PDF-first
// Rallies lead with the packet instead — see Part 1B A6.)
// Moved here from the B4 twin module (market-outcome-document.ts) when the
// two consolidated: one marketOutcomeDocument, one home for the slug sets.
export const SHAREABLE_MARKET_SLUGS: ReadonlySet<string> = new Set([
  "travel-proposal-studio",
  "home-project-bid-compare",
  "festival-planner",
]);

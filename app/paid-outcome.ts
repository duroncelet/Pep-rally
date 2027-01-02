import { findConcept } from './catalog.ts';
import { marketOutcomeDocument } from './market-outcome-pdf.ts';
import { validateOutcomeDocument, type OutcomeDocument } from './outcome-document.ts';
import { createWorkingResult, type WorkingResult } from './rally-results.ts';
import { iepSections, iepHeadline, type IepInput } from './iep-organizer.ts';
import { roommateSections, roommateHeadline, type RoommateMoveOutInput } from './roommate-move-out.ts';
import { etsySections, etsyHeadline, type EtsyPricingInput } from './etsy-pricing.ts';
import { clinicalSections, clinicalHeadline, type ClinicalPrepInput } from './clinical-prep.ts';
import { farmersSections, farmersHeadline, type FarmersMarketInput } from './farmers-market-board.ts';
import { bidCompareSections, bidCompareHeadline, type BidInput } from './bid-compare.ts';

type BidAnswers = { bids: BidInput[]; mustHaves: string; questions: string };
const record = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));

// Paid artifacts are rebuilt from buyer inputs on the server. A browser-supplied
// document is never the source of a paid PDF or public share.
export function paidOutcomeFromInput(slug: string, value: unknown): OutcomeDocument | null {
  // The wedding preview has only local exports. It must never fall through to a generic paid document.
  if (slug === "wedding-seating") return null;
  const concept = findConcept(slug);
  if (!concept || !concept.priceCents || !record(value)) return null;
  try {
    let result: WorkingResult;
    switch (slug) {
      case 'iep-meeting-organizer': {
        if (!Array.isArray(value.goals) || !Array.isArray(value.evidence) || !Array.isArray(value.decisions)) return null;
        const input = value as IepInput;
        result = { ...iepHeadline(input), sections: iepSections(input) };
        break;
      }
      case 'roommate-move-out-splitter': {
        if (!Array.isArray(value.roommates) || !Array.isArray(value.deductions) || !Array.isArray(value.sharedItems)) return null;
        const input = value as RoommateMoveOutInput;
        result = { ...roommateHeadline(input), sections: roommateSections(input) };
        break;
      }
      case 'etsy-profit-pricing-desk': {
        if (!Array.isArray(value.materials) || !Array.isArray(value.otherCosts) || !record(value.fees)) return null;
        const input = value as EtsyPricingInput;
        result = { ...etsyHeadline(input), sections: etsySections(input) };
        break;
      }
      case 'clinical-rotation-pocket-prep': {
        if (!Array.isArray(value.skills) || !Array.isArray(value.patientSlots) || !Array.isArray(value.clinicalWeekdays)) return null;
        const input = value as ClinicalPrepInput;
        result = { ...clinicalHeadline(input), sections: clinicalSections(input) };
        break;
      }
      case 'farmers-market-morning-board': {
        if (!Array.isArray(value.crops) || !Array.isArray(value.preorders) || !Array.isArray(value.conditions)) return null;
        const input = value as FarmersMarketInput;
        result = { ...farmersHeadline(input), sections: farmersSections(input) };
        break;
      }
      case 'home-project-bid-compare': {
        if (!Array.isArray(value.bids) || typeof value.mustHaves !== 'string' || typeof value.questions !== 'string') return null;
        const input = value as BidAnswers;
        result = { ...bidCompareHeadline(input.bids), sections: bidCompareSections(input.bids, input.mustHaves, input.questions) };
        break;
      }
      default: {
        if (!concept.inputs.every((item) => typeof value[item] === 'string')) return null;
        result = createWorkingResult(concept, value as Record<string, string>);
      }
    }
    const doc = marketOutcomeDocument(concept, result);
    return validateOutcomeDocument(doc) ? doc : null;
  } catch {
    return null;
  }
}

export function outcomeForShare(slug: string, title: string, clientDocument: OutcomeDocument, input: unknown): OutcomeDocument | null {
  const concept = findConcept(slug);
  if (!concept?.priceCents) return clientDocument;
  const computed = paidOutcomeFromInput(slug, input);
  return computed ? { ...computed, title } : null;
}

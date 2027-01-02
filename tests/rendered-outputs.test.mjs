import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { PDFDocument } from 'pdf-lib';
import { findConcept, rallyConcepts } from '../app/catalog.ts';
import { originals } from '../app/originals.ts';
import { createWorkingResult } from '../app/rally-results.ts';
import { marketOutcomeDocument, PACKET_SLUGS } from '../app/market-outcome-pdf.ts';
import { renderOutcomePdf, validatePdfDocument } from '../app/outcome-pdf.ts';
import { validateOutcomeDocument } from '../app/outcome-document.ts';
import { OUTCOME_RALLY_SLUGS, publicOutcomeFromRow } from '../app/saved-outcomes.ts';
import { iepSections, iepHeadline } from '../app/iep-organizer.ts';
import { roommateSections, roommateHeadline } from '../app/roommate-move-out.ts';
import { etsySections, etsyHeadline, ETSY_POLICY_FEES } from '../app/etsy-pricing.ts';
import { clinicalSections, clinicalHeadline } from '../app/clinical-prep.ts';
import { farmersSections, farmersHeadline } from '../app/farmers-market-board.ts';
import { bidCompareSections, bidCompareHeadline } from '../app/bid-compare.ts';
import { buildWeekendDocument, buildPacketDocument } from '../app/rally/bachelorette/packet.ts';
import { buildGardenPacket, buildGardenDashboard } from '../app/rally/garden/packet.ts';

// Part 1B, step D3 follow-up: one rendered-output test per Rally. The PDF checks read
// the text the renderer actually drew (the content streams are Flate-coded
// and the text is hex-encoded, so this test inflates and decodes them),
// and the shared-link checks read through the real migration SQL with a
// signed-out lookup. A6/B1–B5/C1 already test each artifact in isolation;
// this file closes the loop per Rally: computed Part 4 modules for six paid
// workspaces, extracted packet builders for both free originals, and the
// generic path only for Travel/Festival. Shared links use their real documents.
//
// Sample answers are invented buyer inputs; none is a real listing or price.
const samples = {
  'travel-proposal-studio': {
    'Destination and dates': 'Lisbon, June 12-19, two travelers',
    'Budget and traveler preferences': '$4,000 total, walkable neighborhoods, one food experience',
    'Advisor hotel and activity shortlist': 'Chiado apartment, Alfama walking tour, day trip to Sintra',
  },
  'festival-planner': {
    'Festival, artists, and days': 'Desert Bloom Festival; Friday: The Wanderers, June Park; Saturday: Glass Tide',
    'Outfit ideas by day': 'Friday: linen shirt, boots; Saturday: vintage tee, denim shorts',
    'Group members and shared costs': 'Maya, Jordan, Sam; house $900, tickets $450 each',
  },
};

const PACKET_MARKET = ['iep-meeting-organizer', 'roommate-move-out-splitter', 'etsy-profit-pricing-desk', 'clinical-rotation-pocket-prep', 'farmers-market-morning-board', 'home-project-bid-compare', 'festival-planner'];
const SITE_MARKET = ['travel-proposal-studio', 'home-project-bid-compare', 'festival-planner'];
const ORIGINALS = ['bachelorette-blueprint', 'garden-planner'];
// Wedding Seating's local CSV and interactive guest HTML are exercised in wedding-seating.test.mjs.
const PORTABLE_ONLY = ['wedding-seating'];
const DELISTED = ['nclex-study-sprint', 'care-circle-coordinator', 'flashcard-shop-studio'];

function marketDoc(slug) {
  const concept = findConcept(slug);
  assert.ok(concept, `catalog is missing ${slug}`);
  return marketOutcomeDocument(concept, createWorkingResult(concept, samples[slug]));
}

const iepInput = { studentName: 'A.J.', meetingDate: '2026-12-15', goals: [{ goal: 'Reading fluency', progress: '92 words per minute' }], evidence: [{ date: '2026-11-10', observation: 'Read confidently at home', source: 'Home' }], questions: ['Which supports helped?'], priorities: 'Reading support', decisions: [{ decision: 'Send progress notes', owner: 'School team', due: '2027-01-05' }] };
const roommateInput = { roommates: [{ name: 'Ana' }, { name: 'Bo' }], leaseStructure: 'joint', departingName: '', depositCents: 240000, deductions: [{ label: 'Carpet cleaning', cents: 12000, chargedTo: '__shared__' }], monthlyRentCents: null, moveOutDate: '2026-11-15', stateDeadlineDays: 21, sharedItems: [{ item: 'Couch', disposition: 'sell-split', owner: '', proceedsCents: 20000 }], rooms: [{ room: 'Kitchen', note: 'One chipped tile', photoTaken: true }], tasks: [{ task: 'Return keys', assignee: 'Ana', done: false }], acknowledged: [] };
const etsyInput = { productName: 'Stoneware mug', materials: [{ label: 'Clay and glaze', cents: 500 }], laborHours: 0.5, laborRateCents: 1600, packagingCents: 100, otherCosts: [], shippingCostCents: 300, shippingChargedCents: 0, currentPriceCents: 2400, targetMarginPct: 30, monthlyFixedCents: 10000, fees: ETSY_POLICY_FEES };
const clinicalInput = { unitType: 'Medical-surgical', rotationStart: '2026-11-16', rotationEnd: '2026-12-11', clinicalWeekdays: [1, 3, 5], graduationDate: '2027-05-15', learningGoals: ['IV insertion'], instructorRequirements: 'Bring the signed checklist', skills: [{ skill: 'IV insertion', required: true, done: false }], sterileProcedureDone: false, medCardsDone: false, patientSlots: [{ label: 'Patient A', focusMeds: true, focusLabs: false, focusCarePlan: true, note: 'De-identified prep' }], packedItems: [] };
const farmersInput = { marketDate: '2026-11-21', openTime: '08:00', setupMinutes: 60, loadMinutes: 45, conditions: ['rain'], crops: [{ crop: 'Tomatoes', unit: 'lb', broughtLastWeek: 60, soldLastWeek: 40, extraBuffer: 5, priceCents: 450 }], preorders: [{ label: 'Rosa', crop: 'Tomatoes', qty: 5 }], standZones: [{ zone: 'Front table', items: 'Tomatoes' }], packedItems: [], customPackItems: [] };
const bids = [
  { name: 'Acme Builders', quotedCents: 1400000, items: [{ label: 'Framing', cents: 400000 }], allowances: [], exclusions: [{ label: 'Demo', estimatedCents: 500000 }], depositCents: 100000, weeks: 6 },
  { name: 'Bright Homes', quotedCents: 1600000, items: [{ label: 'Framing', cents: 420000 }, { label: 'Tile', cents: 240000 }], allowances: [], exclusions: [], depositCents: 100000, weeks: 7 },
];
const iepToday = new Date(2026, 11, 10);

function computedDoc(slug) {
  const computed = {
    'iep-meeting-organizer': () => ({ ...iepHeadline(iepInput, iepToday), sections: iepSections(iepInput, iepToday) }),
    'roommate-move-out-splitter': () => ({ ...roommateHeadline(roommateInput), sections: roommateSections(roommateInput) }),
    'etsy-profit-pricing-desk': () => ({ ...etsyHeadline(etsyInput), sections: etsySections(etsyInput) }),
    'clinical-rotation-pocket-prep': () => ({ ...clinicalHeadline(clinicalInput, new Date(2026, 10, 16)), sections: clinicalSections(clinicalInput, new Date(2026, 10, 16)) }),
    'farmers-market-morning-board': () => ({ ...farmersHeadline(farmersInput), sections: farmersSections(farmersInput) }),
    'home-project-bid-compare': () => ({ ...bidCompareHeadline(bids), sections: bidCompareSections(bids, 'Tile, Permit', 'Are permits included?') }),
  }[slug];
  assert.ok(computed, `missing computed fixture for ${slug}`);
  return marketOutcomeDocument(findConcept(slug), computed());
}

const bacheloretteState = { brideName: 'Maya', city: 'Austin, Texas', startDate: '2027-05-14', endDate: '2027-05-16', vibe: 'Poolside & playful', brideTraits: 'Loves dancing', mustAvoid: 'No surprise fees', guests: [{ id: 'ana', name: 'Ana', rsvp: 'Yes', paid: 100 }, { id: 'maya', name: 'Maya', rsvp: 'Yes', paid: 0 }], events: [{ day: 1, time: '7:00 PM', title: 'Welcome dinner', status: 'Booked', estimatedCost: 45 }], stayOptions: [{ name: 'South Congress House', status: 'Top choice', total: 800, url: 'https://example.com/stay', cancellation: 'Confirm cancellation window' }], packing: ['Walking shoes'], packedItems: ['Walking shoes'], expenses: [{ label: 'Lodging', amount: 800, paidBy: 'Ana' }], bills: [], fundHolder: '', perPerson: 450, contributionTarget: 100, shareBalances: true };
const gardenState = { growingProfile: { zone: '7b', lastFrost: '2027-04-10', firstFrost: '2027-10-20', source: 'Local extension' }, timings: { Tomatoes: { outdoor: '2027-05-01', planted: '', minDays: 60, maxDays: 80 } }, plots: [{ id: 'bed-1', name: 'Raised bed 1', kind: 'Raised bed', length: 8, width: 4, zones: ['Tomatoes', 'Basil', '', ''] }, { id: 'bed-2', name: 'Raised bed 2', kind: 'Raised bed', length: 8, width: 4, zones: ['Lettuce', '', '', ''] }], location: 'Portland, Oregon', space: 'Raised beds', sun: '6–8 hours', watering: 'Hand watering', goal: 'Fresh food', crops: ['Tomatoes', 'Basil', 'Lettuce'], tasks: [{ text: 'Check soil', done: false, timing: 'This week' }], weatherActions: ['Water only if the soil is dry'], weather: { place: { name: 'Portland', region: 'Oregon' }, source: 'Open-Meteo', fetchedAt: '2026-11-11' } };

// The text pdf-lib actually drew: inflate every Flate stream (length-based,
// so binary data cannot truncate a match), then decode the hex and literal
// strings the Tj operators carry. Metadata streams are inflated too, but
// their XML tags are not hex strings, so only drawn text is collected.
function extractPdfText(bytes) {
  const buf = Buffer.from(bytes);
  const latin = buf.toString('latin1');
  const streams = [];
  let idx = 0;
  while (true) {
    const s = latin.indexOf('stream\n', idx);
    if (s === -1) break;
    const dictStart = latin.lastIndexOf('<<', s);
    const lenMatch = /\/Length (\d+)/.exec(latin.slice(dictStart, s));
    const dataStart = s + 'stream\n'.length;
    if (lenMatch) {
      try { streams.push(inflateSync(buf.subarray(dataStart, dataStart + Number(lenMatch[1]))).toString('latin1')); } catch { /* not a flate stream */ }
    }
    idx = dataStart;
  }
  const text = streams.join('\n');
  const pieces = [];
  for (const m of text.matchAll(/<([0-9A-Fa-f\s]+)>/g)) {
    const hex = m[1].replace(/\s/g, '');
    if (hex.length % 2 === 0 && hex.length > 0) pieces.push(Buffer.from(hex, 'hex').toString('latin1'));
  }
  for (const m of text.matchAll(/\((?:[^()\\]|\\.)*\)/g)) {
    pieces.push(m[0].slice(1, -1).replace(/\\([()\\])/g, '$1'));
  }
  return pieces.join('\n');
}

// Mirrors printable() in app/outcome-pdf.ts (not exported): the renderer
// folds smart punctuation and symbols to ASCII before drawing, so needles
// must be compared in their printed form.
function printable(value) {
  return value.normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[‐-―]/g, '-').replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"').replace(/…/g, '...')
    .replace(/·/g, ' | ').replace(/×/g, 'x').replace(/°/g, ' degrees')
    .replace(/☐/g, '[ ]').replace(/☑/g, '[x]').replace(/✓/g, 'done')
    .replace(/[^\x20-\x7E\n]/g, '?');
}

// The renderer's line wrapper splits on whitespace and rejoins with single
// spaces, so double spaces in a source string (sign-off lines, table joins)
// become single spaces in the drawn text. Needles go through the same fold.
function drawn(value) {
  return printable(value).replace(/\s+/g, ' ').trim();
}

async function assertPdfMatchesOutcome(slug, doc) {
  assert.equal(validateOutcomeDocument(doc), true, `${slug} doc fails outcome validation`);
  assert.equal(validatePdfDocument(doc), true, `${slug} doc fails PDF validation`);
  const bytes = await renderOutcomePdf(doc, new Date('2026-11-11T12:00:00Z'));
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), '%PDF-');
  const loaded = await PDFDocument.load(bytes);
  assert.ok(loaded.getPageCount() >= 1);
  assert.equal(loaded.getTitle(), doc.title);
  const text = extractPdfText(bytes);
  // Every section heading is drawn whole; every paragraph, row, and grid
  // cell is drawn from its start, so the first 30 printed characters of
  // each one must appear in the drawn text. (The subtitle is not checked:
  // long subtitles wrap across lines.)
  for (const section of doc.sections) {
    assert.ok(text.includes(drawn(section.heading)), `${slug} PDF is missing heading: ${section.heading}`);
    for (const paragraph of section.paragraphs || []) {
      const needle = drawn(paragraph).slice(0, 30);
      assert.ok(text.includes(needle), `${slug} PDF is missing paragraph start: ${needle}`);
    }
    if (section.columns?.length) {
      const needle = drawn(section.columns.join('  |  ')).slice(0, 30);
      assert.ok(text.includes(needle), `${slug} PDF is missing table header: ${needle}`);
    }
    for (const row of section.rows || []) {
      const needle = drawn(row.join('  |  ')).slice(0, 30);
      assert.ok(text.includes(needle), `${slug} PDF is missing row start: ${needle}`);
    }
    for (const cell of section.grid?.cells || []) {
      assert.ok(text.includes(drawn(cell || 'Open')), `${slug} PDF is missing grid cell: ${cell}`);
    }
  }
}

function assertSharedLinkRenders(slug, doc) {
  assert.equal(validateOutcomeDocument(doc), true, `${slug} doc fails outcome validation`);
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../drizzle/0013_saved_outcomes.sql', import.meta.url), 'utf8'));
  const insert = db.prepare('INSERT INTO saved_outcomes (id, owner_user_id, rally_slug, title, document, slug, is_public, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const now = new Date().toISOString();
  insert.run('public-row', 'user-1', slug, doc.title, JSON.stringify(doc), 'abcdefghjklm', 1, now, now);
  insert.run('private-row', 'user-1', slug, doc.title, JSON.stringify(doc), 'abcdefghjkln', 0, now, now);
  const bySlug = db.prepare('SELECT document, is_public AS isPublic FROM saved_outcomes WHERE slug = ?');
  // The signed-out read: a public row renders the saved document verbatim.
  assert.deepEqual(publicOutcomeFromRow(bySlug.get('abcdefghjklm')), doc);
  // The same document, never opted in, renders nothing.
  assert.equal(publicOutcomeFromRow(bySlug.get('abcdefghjkln')), null);
}

test('every packet Rally renders buyer-facing computed or extracted output into drawn PDF text', async () => {
  assert.deepEqual([...PACKET_SLUGS].sort(), [...PACKET_MARKET].sort(), 'PACKET_SLUGS drifted from the D3 packet list');
  for (const slug of PACKET_MARKET) await assertPdfMatchesOutcome(slug, slug === 'festival-planner' ? marketDoc(slug) : computedDoc(slug));
  await assertPdfMatchesOutcome('bachelorette-blueprint', buildPacketDocument(bacheloretteState));
  await assertPdfMatchesOutcome('garden-planner', buildGardenPacket(gardenState));
});

test('computed and generic mini-site documents render at a public link, never a private one', () => {
  for (const slug of SITE_MARKET) assertSharedLinkRenders(slug, slug === 'home-project-bid-compare' ? computedDoc(slug) : marketDoc(slug));
  assertSharedLinkRenders('bachelorette-blueprint', buildWeekendDocument(bacheloretteState));
  assertSharedLinkRenders('garden-planner', buildGardenDashboard(gardenState));
});

test('buyer-facing packets contain the calculated and personalized result, not a generic stand-in', () => {
  const etsy = computedDoc('etsy-profit-pricing-desk');
  assert.match(JSON.stringify(etsy), /Stoneware mug/);
  assert.match(JSON.stringify(etsy), /\$\d+\.\d{2}/);
  const iep = computedDoc('iep-meeting-organizer');
  assert.equal(iep.sections.filter((section) => section.heading === 'Parent Agenda (one-pager)').length, 1);
  assert.equal(iep.sections.filter((section) => section.heading === 'Follow-up letter').length, 1);
  assert.equal(iep.sections.filter((section) => section.heading === 'Follow-up letter draft').length, 0);
  assert.match(JSON.stringify(iep), /Send progress notes/);
  const roommate = computedDoc('roommate-move-out-splitter');
  assert.match(JSON.stringify(roommate), /Refundable after deductions: \$2,280\.00/);
  assert.match(JSON.stringify(roommate), /Check the entered deductions and proceeds together before signing/);
  assert.ok(buildPacketDocument(bacheloretteState).sections.some((section) => section.heading === 'Budget and contributions'));
  assert.ok(buildGardenPacket(gardenState).sections.some((section) => section.heading === 'Season plan'));
});

test('drawn PDF text includes Etsy computed price and Bachelorette budget, not just headings', async () => {
  const etsyText = extractPdfText(await renderOutcomePdf(computedDoc('etsy-profit-pricing-desk')));
  assert.ok(etsyText.includes('$28.85'), 'computed Etsy target price did not reach the PDF');
  const partyText = extractPdfText(await renderOutcomePdf(buildPacketDocument(bacheloretteState)));
  assert.ok(partyText.includes('Budget and contributions'), 'Bachelorette budget section did not reach the PDF');
  assert.ok(partyText.includes('$900.00'), 'Bachelorette computed group budget did not reach the PDF');
});

test('free Rally pages call the same extracted builders that the PDF tests exercise', () => {
  const bachelorettePage = readFileSync(new URL('../app/rally/bachelorette/page.tsx', import.meta.url), 'utf8');
  const gardenPage = readFileSync(new URL('../app/rally/garden/page.tsx', import.meta.url), 'utf8');
  assert.ok(bachelorettePage.includes('buildWeekendDocument(packetState)'));
  assert.ok(bachelorettePage.includes('buildPacketDocument(packetState)'));
  assert.ok(gardenPage.includes('buildGardenPacket(packetState)'));
  assert.ok(gardenPage.includes('buildGardenDashboard(packetState)'));
});

test('the rendered-output matrix covers every live Rally and none of the delisted ones', () => {
  const live = new Set([...rallyConcepts.map((c) => c.slug), ...originals.map((o) => o.slug)].filter((slug) => !DELISTED.includes(slug)));
  const covered = new Set([...PACKET_MARKET, ...SITE_MARKET, ...ORIGINALS, ...PORTABLE_ONLY]);
  assert.deepEqual([...covered].sort(), [...live].sort(), 'a live Rally has no rendered-output test, or the matrix lists one that does not exist');
  for (const slug of DELISTED) assert.equal(covered.has(slug), false, `${slug} is delisted and must not appear in the matrix`);
  for (const slug of live) assert.equal(OUTCOME_RALLY_SLUGS.has(slug), !PORTABLE_ONLY.includes(slug), `${slug} hosted outcome support does not match its artifact contract`);
});

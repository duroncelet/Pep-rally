import test from 'node:test';
import assert from 'node:assert/strict';
import { outcomeForShare, paidOutcomeFromInput } from '../app/paid-outcome.ts';

const forged = { title: 'A forged paid outcome', subtitle: 'Unverified claim', sections: [{ heading: 'Claim', paragraphs: ['Pay me again'] }] };
const festivalInput = {
  'Festival, artists, and days': 'Sample festival, Friday',
  'Outfit ideas by day': 'Example outfit',
  'Group members and shared costs': 'Alex and Sam, $300 each',
};

test('paid share uses server-generated Rally output, never browser document content', () => {
  const result = outcomeForShare('festival-planner', 'Our weekend', forged, festivalInput);
  assert.ok(result);
  assert.equal(result.title, 'Our weekend');
  assert.notEqual(result.subtitle, forged.subtitle);
  assert.ok(!JSON.stringify(result).includes('Pay me again'));
  assert.ok(JSON.stringify(result).includes('Sample festival'));
});

test('paid documents fail closed without valid Rally inputs', () => {
  assert.equal(paidOutcomeFromInput('festival-planner', undefined), null);
  assert.equal(outcomeForShare('festival-planner', 'Our weekend', forged, {}), null);
  assert.equal(outcomeForShare('home-project-bid-compare', 'Our bids', forged, { bids: forged }), null);
});

test('free share preserves the free Rally document', () => {
  assert.equal(outcomeForShare('garden-planner', 'Our garden', forged, undefined), forged);
});

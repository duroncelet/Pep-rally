import test from 'node:test';
import assert from 'node:assert/strict';
import { refreshPreview, mergeItinerary, tripBasis } from '../app/rally/bachelorette/refresh-plan.ts';

let seq=0;
const id=()=>String(++seq);
const trip={city:'Austin, Texas',startDate:'2027-07-09',endDate:'2027-07-11',vibe:'Other',brideTraits:'vegan and cozy',mustAvoid:'no clubs',perPerson:450,count:5};

test('refresh uses the current destination, dates and custom preferences rather than the old trip',()=>{
  const a=refreshPreview(trip,'Organizer',id);
  const b=refreshPreview({...trip,city:'Las Vegas, Nevada',startDate:'2027-01-06',endDate:'2027-01-09'},'Organizer',id);
  assert.ok(a.some(e=>/Austin|Barton Springs/i.test(e.title+' '+e.note+' '+e.bookingUrl)));
  assert.ok(b.some(e=>/Las Vegas|Park MGM|Crossroads|Omega Mart/i.test(e.title+' '+e.note+' '+e.bookingUrl)));
  assert.ok(!b.some(e=>/Austin|Barton Springs/i.test(e.title+' '+e.note+' '+e.bookingUrl)));
  assert.equal(Math.max(...b.map(e=>e.day)),4);
  assert.notEqual(tripBasis(trip),tripBasis({...trip,city:'Las Vegas, Nevada'}));
  assert.notEqual(tripBasis(trip),tripBasis({...trip,perPerson:500}));
  assert.equal(tripBasis(trip),tripBasis({...trip,city:' austin, texas '}));
});

test('preview never changes the existing plan; replacement preserves booked and shortlisted activities',()=>{
  const current=refreshPreview(trip,'Organizer',id);
  current[0].status='Booked';current[1].status='Shortlisted';
  const before=structuredClone(current);
  const newIdeas=refreshPreview({...trip,city:'Las Vegas, Nevada'},'Organizer',id);
  const append=mergeItinerary(current,newIdeas,false);
  assert.ok(current.every(e=>append.some(a=>a.id===e.id)));
  const replace=mergeItinerary(current,newIdeas,true);
  assert.ok(replace.includes(current[0])&&replace.includes(current[1]));
  assert.ok(current.filter(e=>e.status==='Idea').every(e=>!replace.some(a=>a.id===e.id)));
  assert.deepEqual(current,before);
  const duplicate=mergeItinerary(current,current,false);
  assert.deepEqual(duplicate,current);
});

test('short trips and invalid inputs are handled without inventing extra days',()=>{
  assert.equal(Math.max(...refreshPreview({...trip,endDate:trip.startDate},'Organizer',id).map(e=>e.day)),1);
  assert.equal(Math.max(...refreshPreview({...trip,endDate:'2027-07-10'},'Organizer',id).map(e=>e.day)),2);
  assert.throws(()=>refreshPreview({...trip,endDate:'2027-07-01'},'Organizer',id),/valid dates/);
  assert.throws(()=>refreshPreview({...trip,count:0},'Organizer',id),/guests/);
});

test('trip editing guards publication while leaving the existing share link intact',async()=>{
  const {readFile}=await import('node:fs/promises');
  const page=await readFile(new URL('../app/rally/bachelorette/page.tsx',import.meta.url),'utf8');
  const share=await readFile(new URL('../app/ShareOutcome.tsx',import.meta.url),'utf8');
  assert.match(page,/reviewedBasis!==currentBasis/);
  assert.match(page,/version: 7, reviewedBasis/);
  assert.match(page,/blockedReason=\{itineraryChanged\?/);
  assert.match(share,/if\(blockedReason\)return;/);
  assert.match(share,/disabled=\{busy\|\|Boolean\(blockedReason\)\}/);
  assert.match(share,/onClick=\{copy\}/);
});

test('lodging nights follow date edits, including returning to the original reviewed dates',async()=>{
 const {lodgingNights}=await import('../app/rally/bachelorette/refresh-plan.ts');
 assert.equal(lodgingNights('2027-04-29','2027-05-02'),3);
 assert.equal(lodgingNights('2027-04-08','2027-04-12'),4);
 assert.equal(lodgingNights('2027-04-29','2027-05-02'),3);
 assert.equal(lodgingNights('2027-04-29','2027-04-29'),1);
 assert.equal(lodgingNights('2027-04-29','2027-04-28'),null);
});

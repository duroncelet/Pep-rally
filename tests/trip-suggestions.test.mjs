import test from 'node:test';
import assert from 'node:assert/strict';
import { destinationMatches, preferenceActivity, shortlistIdeas } from '../app/rally/bachelorette/recommendations.ts';

test('typing a partial city has local options even before live lookup', () => {
  assert.equal(destinationMatches('p')[0],undefined);
  assert.equal(destinationMatches('palm')[0].label,'Palm Springs, California, United States');
  assert.equal(destinationMatches('Los An')[0].name,'Los Angeles');
  assert.equal(destinationMatches('Palm Springs, FL').length,0);
});
test('known destinations have sourced stays, dining and activities; arbitrary cities get useful searches',()=>{
  const p=shortlistIdeas('Palm Springs, California, United States','Other','Pottery. No nightlife.',6,'2027-05-14','2027-05-16');
  assert.deepEqual(p.map(x=>x.heading),['Where to stay','Where to eat','What to do']);
  assert.ok(p.every(x=>x.items.some(y=>y.named&&y.url.startsWith('https://'))));
  assert.match(p[2].items[0].title,/creative/);
  const b=new URL(p[0].items.find(y=>y.url.includes('airbnb')).url);
  assert.equal(b.searchParams.get('adults'),'6');
  assert.equal(b.searchParams.get('checkin'),'2027-05-14');
  assert.equal(b.searchParams.get('checkout'),'2027-05-16');
  assert.match(b.pathname,/Palm-Springs--California/);
  assert.equal(new URL(p[0].items.find(y=>y.url.includes('expedia')).url).searchParams.get('startDate'),'2027-05-14');
  const arbitrary=shortlistIdeas('Boise, Idaho','Other','Vegetarian dinners',14,'','');
  assert.ok(arbitrary.every(x=>x.items.length>1&&x.items.every(y=>!y.named&&decodeURIComponent(y.url).includes('Boise'))));
  assert.match(arbitrary[0].items[0].title,/room blocks/);
  assert.match(arbitrary[1].items[0].title,/Plant-based/);
  assert.ok(shortlistIdeas("Palm Springs, CA","Poolside & playful","",6,"","").find(x=>x.kind==="nightlife").items.some(i=>i.title==="Bootlegger Tiki"));
  assert.ok(!shortlistIdeas('Nashville, Indiana','Other','',3,'','').flatMap(x=>x.items).some(y=>y.named));
  assert.doesNotThrow(()=>shortlistIdeas('constructor','Other','',3,'',''));
});
test('custom notes use known categories without transmitting the raw note to providers',()=>{
  assert.match(preferenceActivity('Other','No clubs. Loves hiking.').title,/Nature/);
  const r=shortlistIdeas('Austin','Other','Kelly personal secret wants pottery and no clubs.',6,'','');
  assert.doesNotMatch(r.flatMap(x=>x.items.map(y=>y.url)).join(' '),/Kelly|secret|clubs/i);
});

test('AUS includes Austin in Texas, Austin in Minnesota and the airport',()=>{
  const labels = destinationMatches('AUS');
  assert.ok(labels.some(x=>x.label==='Austin, Texas, United States'));
  assert.ok(labels.some(x=>x.label==='Austin, Minnesota, United States'));
  assert.equal(labels.find(x=>x.name.includes('Airport')).tripCity,'Austin, Texas, United States');
});

test('Louisville has specific classy options and cozy goth picks are not nightclub defaults',()=>{
  const louisville=shortlistIdeas('Louisville, Kentucky','Other','classy and chic',5,'2027-04-28','2027-04-30');
  const names=louisville.flatMap(g=>g.items.filter(i=>i.named).map(i=>i.title));
  assert.deepEqual(names,['Hotel Genevieve','21c Museum Hotel Louisville','Mayan Café','SEVEN Cocktails + Bourbon','21c Louisville galleries','Old Forester distillery tour','Private Bourbon Trail day with Mint Julep']);
  const goth=shortlistIdeas('Austin, Texas','Other','cozy and goth; no clubs',5,'','');
  assert.ok(goth.some(g=>g.items.some(i=>/moody art/i.test(i.title))));
  assert.ok(!goth.some(g=>g.kind==='nightlife'));
});

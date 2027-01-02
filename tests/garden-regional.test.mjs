import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestedCaliforniaRegion,regionalPlanting} from '../app/rally/garden/regional-calendar.ts';
import {qualifiedWeatherCandidates} from '../app/rally/garden/weather-location.ts';
import {makePlots} from '../app/rally/garden/plots.ts';
import {readFile} from 'node:fs/promises';

test('Southern California winter guidance distinguishes cool crops from warm transplants without guessing frost dates',()=>{
 assert.equal(suggestedCaliforniaRegion('Los Angeles, California'),'South Coast');
 assert.equal(suggestedCaliforniaRegion('Culver City, CA, United States'),'South Coast');
 assert.equal(suggestedCaliforniaRegion('Los Angeles, Chile'),null);
 assert.equal(suggestedCaliforniaRegion('Los Angeles'),null);
 assert.equal(suggestedCaliforniaRegion('Palm Springs, California'),'Desert Valleys');
 assert.equal(regionalPlanting('South Coast','Lettuce','2027-01-01').inSeason,true);
 assert.equal(regionalPlanting('South Coast','Tomatoes','2027-01-01').inSeason,false);
 assert.equal(regionalPlanting('South Coast','Tomatoes','2027-07-15').inSeason,true);
 assert.equal(regionalPlanting('South Coast','Tomatoes','2027-07-16').inSeason,false);
 assert.equal(regionalPlanting('Desert Valleys','Tomatoes','2027-01-01').inSeason,true);
 assert.match(regionalPlanting('South Coast','Peppers','2027-04-01').method,/transplants/);
 assert.equal(regionalPlanting('South Coast','Herbs','2027-01-01'),null);
 assert.equal(regionalPlanting('South Coast','Lettuce','2027-02-30'),null);
});
test('qualified city inputs resolve the intended location and never substitute a foreign one',()=>{
 const candidates=[{name:'Los Angeles',admin1:'California',country:'United States'},{name:'Los Ángeles',admin1:'Biobio',country:'Chile'}];
 assert.deepEqual(qualifiedWeatherCandidates('Los Angeles, California',candidates),[candidates[0]]);
 assert.deepEqual(qualifiedWeatherCandidates('Los Angeles, CA, USA',candidates),[candidates[0]]);
 assert.deepEqual(qualifiedWeatherCandidates('Los Angeles, Chile',candidates),[candidates[1]]);
 assert.deepEqual(qualifiedWeatherCandidates('Los Angeles',candidates),candidates);
 assert.deepEqual(qualifiedWeatherCandidates('Los Angeles, Texas',candidates),[]);
});
test('containers default to one growing position, and the map comes before share controls',async()=>{
 const pots=makePlots('Pots / containers',2,8,4,['Lettuce','Herbs']);
 assert.deepEqual(pots.map(p=>[p.length,p.width,p.rows,p.columns,p.zones.length]),[[1,1,1,1,1],[1,1,1,1,1]]);
 const page=await readFile(new URL('../app/rally/garden/page.tsx',import.meta.url),'utf8');
 assert.ok(page.indexOf('<PlotEditor plots=')<page.indexOf('<ShareOutcome onSignInRequired='));
 assert.match(page,/What can I plant now\?/);
});

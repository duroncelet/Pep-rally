import test from 'node:test';
import assert from 'node:assert/strict';
import {GET} from '../app/api/garden-weather/route.ts';
import {gardenWeatherActions,weatherRequestGate} from '../app/rally/garden/weather.ts';
import {gardenGridForecast} from '../app/rally/garden/nws-garden.ts';
const daily={time:['2026-11-11'],temperature_2m_max:[20],temperature_2m_min:[10],precipitation_sum:[0],precipitation_probability_max:[90],wind_speed_10m_max:[5]};
const start=()=>new Date(Math.floor(Date.now()/3600000)*3600000).toISOString();
const g=(value,uom,when=start(),span="P8D")=>({uom,values:[{value,validTime:when+"/"+span}]});
const fixture=()=>({temperature:g(20,"wmoUnit:degC"),apparentTemperature:g(19,"wmoUnit:degC"),quantitativePrecipitation:g(16,"wmoUnit:mm"),probabilityOfPrecipitation:g(90,"wmoUnit:percent"),windSpeed:g(10,"wmoUnit:km_h-1")});
const point={properties:{forecastGridData:"https://api.weather.gov/gridpoints/LOX/155,45",timeZone:"America/Los_Angeles"}};
test('likely rain with low rain total never produces dry-week advice',()=>{
 const actions=gardenWeatherActions(daily).join(' ');
 assert.match(actions,/Rain is possible/);assert.doesNotMatch(actions,/Dry week|Little rain|more frequent watering/);
 assert.match(gardenWeatherActions({...daily,precipitation_probability_max:[10]}).join(' '),/Little rain/);
 assert.doesNotMatch(gardenWeatherActions({...daily,precipitation_sum:[null],precipitation_probability_max:[10]}).join(' '),/Little rain|Conditions look moderate/);
});
test('changing location immediately rejects old responses and newer requests supersede older ones',()=>{
 const gate=weatherRequestGate();const old=gate.begin();assert.equal(old(),true);
 gate.invalidate();assert.equal(old(),false);const current=gate.begin();const refresh=gate.begin();assert.equal(current(),false);assert.equal(refresh(),true);gate.invalidate();assert.equal(refresh(),false);
});
test('grid estimates use actual units, local dates and missing values remain unknown',()=>{
 const now=Date.parse("2027-01-01T23:30:00Z"),when="2027-01-01T00:00:00Z";
 const data=gardenGridForecast({temperature:g(20,"wmoUnit:degC",when),quantitativePrecipitation:g(192,"wmoUnit:mm",when),probabilityOfPrecipitation:g(90,"wmoUnit:percent",when),windSpeed:g(10,"wmoUnit:km_h-1",when)}, "America/Los_Angeles",now);
 assert.equal(data.daily.time[0],"2027-01-01");assert.equal(data.daily.time.length,7);assert.equal(data.daily.temperature_2m_min[0],20);assert.equal(data.daily.precipitation_sum[0],8.5);
 assert.equal(data.current.apparent_temperature,null);
 const missing=gardenGridForecast({temperature:g(20,"wmoUnit:degC",when),probabilityOfPrecipitation:g(10,"wmoUnit:percent",when)}, "America/Los_Angeles",now);
 assert.equal(missing.daily.precipitation_sum[0],null);assert.equal(missing.daily.wind_speed_10m_max[0],null);
 assert.doesNotMatch(gardenWeatherActions(missing.daily).join(' '),/Little rain|Conditions look moderate/);
 assert.throws(()=>gardenGridForecast({temperature:g(68,"wmoUnit:degF",when)},"America/Los_Angeles",now));
});
test('qualified U.S. city uses offline coordinates and the official NWS grid without a paid provider',async()=>{
 const original=globalThis.fetch,called=[];
 try{
  globalThis.fetch=async url=>{called.push(String(url));return Response.json(called.length===1?point:{properties:fixture()});};
  const r=await GET(new Request('https://example.com/api/garden-weather?location=Los%20Angeles%2C%20California'));
  assert.equal(r.status,200);const d=await r.json();assert.equal(d.source,"National Weather Service");assert.equal(d.place.name,"Los Angeles");assert.ok(d.daily.time.length);
  assert.equal(called.length,2);assert.ok(called.every(url=>url.startsWith("https://api.weather.gov/")));
 }finally{globalThis.fetch=original;}
});
test('ambiguous weather locations need explicit choice; non-U.S. destinations remain usable without live forecast',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>{throw new Error('should not make an external request');};
  const response=await GET(new Request('https://example.com/api/garden-weather?location=Springfield'));
  assert.equal(response.status,200);assert.ok((await response.json()).choices.length>=2);
  const paris=await GET(new Request('https://example.com/api/garden-weather?location=Paris%2C%20France'));
  assert.equal(paris.status,422);assert.match((await paris.json()).error,/journal still work/);
 }finally{globalThis.fetch=original;}
});
test('U.S. postal codes use approximate Census areas and then NWS, not private addresses',async()=>{
 const original=globalThis.fetch,called=[];
 try{
  globalThis.fetch=async url=>{called.push(String(url));if(called.length===1)return Response.json({features:[{attributes:{ZCTA5:"10001",CENTLAT:"40.75",CENTLON:"-73.99"}}]});return Response.json(called.length===2?point:{properties:fixture()});};
  const r=await GET(new Request('https://example.com/api/garden-weather?location=10001'));
  assert.equal(r.status,200);assert.equal((await r.json()).place.name,"ZIP 10001 area");
  assert.match(called[0],/tigerweb\.geo\.census\.gov/);assert.match(called[1],/api\.weather\.gov\/points\/40\.7500,-73\.9900/);
 }finally{globalThis.fetch=original;}
});
test('timeouts, incomplete data and unexpected grid links fail honestly',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>{throw new Error('timeout');};
  const timeout=await GET(new Request('https://example.com/api/garden-weather?location=Austin%2C%20Texas'));assert.equal(timeout.status,503);assert.match((await timeout.json()).error,/journal still work/);
  let n=0;globalThis.fetch=async()=>Response.json(n++?{properties:{}}:point);
  assert.equal((await GET(new Request('https://example.com/api/garden-weather?location=Austin%2C%20Texas'))).status,502);
  globalThis.fetch=async()=>Response.json({properties:{forecastGridData:"https://example.com/",timeZone:"America/Los_Angeles"}});
  assert.equal((await GET(new Request('https://example.com/api/garden-weather?location=Austin%2C%20Texas'))).status,502);
 }finally{globalThis.fetch=original;}
});

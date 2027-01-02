import test from "node:test";
import assert from "node:assert/strict";
import { canCheckForecast, tripNormals, forecastForTrip } from "../app/rally/bachelorette/trip-weather.ts";
import { GET } from "../app/api/party-weather/route.ts";

test("Palm Springs April uses the station normals, not current weather",()=>{
  const [{month,high,low,tip}]=tripNormals("Palm Springs, CA","2027-04-09","2027-04-12");
  assert.deepEqual([month,high,low],["April",87,59]);
  assert.match(tip,/light layer/);
  assert.equal(tripNormals("Palm Springs, FL","2027-04-09","2027-04-12").length,0);
  assert.deepEqual(tripNormals("Palm Springs","2027-03-30","2027-04-03").map(x=>x.month),["March","April"]);
  assert.equal(canCheckForecast("2027-04-09","2027-04-12","2026-12-15"),false);
});
test("the live window and displayed periods are restricted to trip dates",()=>{
  assert.equal(canCheckForecast("2027-04-09","2027-04-12","2027-04-02"),true);
  assert.equal(canCheckForecast("2027-04-09","2027-04-12","2027-04-01"),false);
  assert.equal(canCheckForecast("2027-04-09","2027-04-12","2027-04-13"),false);
  assert.deepEqual(forecastForTrip([{date:"2027-04-08"},{date:"2027-04-09"},{date:"2027-04-11"}],"2027-04-09","2027-04-10","2027-04-08"),[{date:"2027-04-09"}]);
});
test("a picked city uses its coordinates, not a second ambiguous geocode",async()=>{
  const original=globalThis.fetch; const called=[];
  try {
    globalThis.fetch=async url=>{
      called.push(String(url));
      if(called.length===1)return Response.json({properties:{forecast:"https://api.weather.gov/gridpoints/SGX/90,50/forecast"}});
      return Response.json({properties:{updateTime:"2027-04-02T10:00:00Z",periods:[]}});
    };
    const r=await GET(new Request("https://peprally.fun/api/party-weather?city=Palm+Springs&lat=33.83&lon=-116.55"));
    assert.equal(r.status,200);
    assert.match(called[0],/^https:\/\/api\.weather\.gov\/points\/33\.83,-116\.55$/);
    assert.equal((await GET(new Request("https://peprally.fun/api/party-weather?city=Anywhere&lat=Infinity&lon=9"))).status,400);
  }finally{globalThis.fetch=original;}
});

test("a new U.S. city with selected coordinates uses nearby official station normals without a paid API",()=>{
 const city="Sacramento, California, United States";
 const place={label:city,name:"Sacramento",country:"United States",latitude:38.58,longitude:-121.49};
 const [normal]=tripNormals(city,"2027-07-16","2027-07-18",place);
 assert.equal(normal.month,"July");assert.ok(normal.high>=90&&normal.high<=96);assert.ok(normal.low>=55&&normal.low<=65);
 assert.match(normal.station,/SACRAMENTO/);assert.match(normal.source,/stations=USW/);
 assert.ok(normal.miles<=10);
 assert.equal(tripNormals("Sacramento, California","2027-07-16","2027-07-18",place).length,0);
 assert.equal(tripNormals(city,"2027-02-31","2027-03-01",place).length,0);
 assert.equal(tripNormals("Paris, France","2027-07-16","2027-07-18",{...place,label:"Paris, France",country:"France"}).length,0);
});

test("international destinations use attributed regional daily averages without confusing similarly named cities",()=>{
 const city="Paris, Île-de-France, France";
 const place={label:city,name:"Paris",country:"France",latitude:48.8566,longitude:2.3522};
 const [normal]=tripNormals(city,"2027-01-08","2027-01-10",place);
 assert.equal(normal.month,"January");
 assert.ok(normal.high>=38&&normal.high<=48);
 assert.ok(normal.low>=28&&normal.low<=39);
 assert.equal(normal.regional,true);
 assert.match(normal.dataset,/NASA POWER\/MERRA-2/);
 assert.match(normal.source,/temporal\/daily\/point/);
 assert.equal(tripNormals("Paris, Texas, United States","2027-01-08","2027-01-10").length,0);
 assert.equal(tripNormals("Paris","2027-01-08","2027-01-10").length,0);
 assert.equal(tripNormals(city,"2027-01-08","2027-01-10",{...place,latitude:38.58,longitude:-121.49}).length,0);
 const [cancun]=tripNormals("Cancun, Mexico","2027-04-08","2027-04-12");
 assert.ok(cancun.high>75&&cancun.high<95);
 assert.ok(cancun.low>60&&cancun.low<cancun.high);
 assert.deepEqual(tripNormals("Paris, France","2027-01-31","2027-03-03").map(n=>n.month),["January","February","March"]);
});

test("international lookup is a bounded, fully offline monthly catalog",async()=>{
 const {default:data}=await import("../app/rally/bachelorette/international-climate.json",{with:{type:"json"}});
 assert.equal(data.length,12);
 for(const city of data) {
   assert.equal(city.period,"1991–2020");
   assert.equal(city.values.length,12);
   assert.ok(city.values.every(([high,low])=>low<=high&&low>-90&&high<150));
   assert.equal(new URL(city.source).hostname,"power.larc.nasa.gov");
 }
});

test("unselected city forecast resolves from the offline catalog without external geocoding",async()=>{
 const original=globalThis.fetch;const urls=[];
 try {
  globalThis.fetch=async url=>{urls.push(String(url));return Response.json(urls.length===1?{properties:{forecast:"https://api.weather.gov/gridpoints/LOX/155,45/forecast"}}:{properties:{updateTime:"2027-01-01T10:00:00Z",periods:[]}});};
  const response=await GET(new Request("https://peprally.fun/api/party-weather?city=Los%20Angeles%2C%20California"));
  assert.equal(response.status,200);assert.equal(urls.length,2);assert.ok(urls.every(u=>u.startsWith("https://api.weather.gov/")));
 } finally{globalThis.fetch=original;}
});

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

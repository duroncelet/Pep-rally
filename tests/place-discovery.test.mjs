import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import { discoveryPoint, placeQuery, keyForPoint, normalizeMapPlaces, discoveryLimit, osmAttributionUrl } from "../app/rally/bachelorette/place-discovery.ts";
test("map lookup only sends a rounded city point and a fixed allowlisted category",()=>{
 const point=discoveryPoint({lat:38.2527,lon:-85.7585,kind:"stay",secret:"do not send"});
 assert.deepEqual(point,{lat:38.25,lon:-85.76,kind:"stay"});
 assert.equal(keyForPoint(point),"stay:38.25:-85.76");
 assert.match(placeQuery(point),/tourism.*hotel.*around:2200,38\.25,-85\.76/);
 for (const patch of [{lat:999},{lon:Infinity},{kind:"] ; all;"}]) assert.equal(discoveryPoint({...point,...patch}),null);
});
test("open map records are attributed, distance-bounded and rendered only with known safe URLs",()=>{
 const point=discoveryPoint({lat:38.25,lon:-85.76,kind:"stay"});
 const result=normalizeMapPlaces({elements:[
  {id:55,type:"node",lat:38.25,lon:-85.76,tags:{name:"Real Hotel",tourism:"hotel",website:"javascript:evil"}},
  {id:12,type:"way",center:{lat:38.25,lon:-85.76},tags:{name:"Real Hotel",tourism:"hotel"}},
  {id:59,type:"node",lat:40,lon:-85.76,tags:{name:"Far away",tourism:"hotel"}},
  {id:14,type:"node",lat:38.25,lon:-85.76,tags:{tourism:"hotel"}},
 ]},point);
 assert.deepEqual(result.map(x=>[x.title,x.url]),[["Real Hotel","https://www.openstreetmap.org/node/55"]]);
 assert.equal(new URL(result[0].mapSearch).hostname,"www.google.com");
 assert.equal(osmAttributionUrl,"https://www.openstreetmap.org/copyright");
});
test("the shared map spending guard stops at the preview daily quota",()=>{
 const db=new DatabaseSync(":memory:");
 db.exec(readFileSync(new URL("../drizzle/0017_place_discovery.sql",import.meta.url),"utf8"));
 const add=db.prepare("INSERT INTO pep_place_quota(day,requests) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET requests=requests+1 WHERE requests<? RETURNING day");
 for(let n=0;n<discoveryLimit;n++)assert.ok(add.get("2027-04-29",discoveryLimit));
 assert.equal(add.get("2027-04-29",discoveryLimit),undefined);
 assert.ok(add.get("2027-04-30",discoveryLimit));
 db.close();
});

test("map beta stays off unless explicitly enabled for the exact intended HTTPS host",async()=>{
 const {mapDiscoveryEnabled,discoveryMinuteLimit}=await import("../app/rally/bachelorette/place-discovery.ts");
 assert.equal(mapDiscoveryEnabled(new URL("https://peprally.fun/"),"off"),false);
 assert.equal(mapDiscoveryEnabled(new URL("https://peprally.fun/"),"preview"),false);
 assert.equal(mapDiscoveryEnabled(new URL("https://peprally.fun/"),"beta"),true);
 assert.equal(mapDiscoveryEnabled(new URL("https://pep-rally-staging.pep-rally-kelly.workers.dev/"),"preview"),true);
 assert.equal(mapDiscoveryEnabled(new URL("https://pep-rally-staging.pep-rally-kelly.workers.dev/"),"beta"),false);
 assert.equal(mapDiscoveryEnabled(new URL("https://peprally.fun.evil.example/"),"beta"),false);
 assert.equal(mapDiscoveryEnabled(new URL("http://peprally.fun/"),"beta"),false);
 assert.equal(discoveryMinuteLimit,2);
});

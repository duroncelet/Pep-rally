import test from "node:test";
import assert from "node:assert/strict";
import { tripEventNotice } from "../app/rally/bachelorette/trip-events.ts";
import { tripNormals } from "../app/rally/bachelorette/trip-weather.ts";
test("Louisville last week of April catches Derby Week before booking",()=>{
 const event=tripEventNotice("Louisville, KY","2027-04-28","2027-04-30");
 assert.match(event.title,/Derby Week/);
 assert.match(event.dates,/Thurby Apr 29.*Derby May 1/);
 assert.equal(tripEventNotice("Louisville, CO","2027-04-28","2027-05-01"),null);
 assert.equal(tripEventNotice("Louisville, KY","2027-05-02","2027-05-04"),null);
 assert.equal(tripEventNotice("Louisville, KY","2028-04-28","2028-05-01"),null);
 assert.deepEqual(tripNormals("Louisville, KY","2027-04-28","2027-04-30").map(x=>[x.high,x.low]),[[70,49]]);
});

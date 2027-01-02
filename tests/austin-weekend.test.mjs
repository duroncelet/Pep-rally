import assert from "node:assert/strict";
import { test } from "node:test";
import { austinWeekend } from "../app/rally/bachelorette/austin-weekend.ts";
import { tripNormals } from "../app/rally/bachelorette/trip-weather.ts";
const city="Austin, Texas, United States";
test("Austin December is 64/43 historical; Minnesota never inherits Texas weather",()=>{
  assert.deepEqual(tripNormals(city,"2026-12-12","2026-12-25").map(x=>[x.month,x.high,x.low]),[["December",64,43]]);
  assert.equal(tripNormals("Austin, Minnesota, United States","2026-12-12","2026-12-25").length,0);
});
test("Austin holiday plan names stops and hands off dates, group size and neighborhood",()=>{
  const plan=austinWeekend(city,"2026-12-12","2026-12-25",5,"","",200);
  assert.match(plan.target,/\$200 a night.*availability before booking/);
  assert.ok(plan.picks.some(p=>p.title.includes("Trail of Lights")&&p.explanation.includes("Dec 10–23")));
  assert.ok(plan.picks.some(p=>p.url.startsWith("https://www.ihg.com/")));
  assert.ok(plan.picks.some(p=>p.title.includes("Pedernales")));
  const url=new URL(plan.alternatives[0].url);
  assert.equal(url.searchParams.get("adults"),"5");
  assert.equal(url.searchParams.get("checkin"),"2026-12-12");
  assert.equal(url.searchParams.get("checkout"),"2026-12-25");
  assert.match(url.searchParams.get("query"),/East Cesar Chavez/);
});
test("do not invent next year's dates or show the Hill Country drive for a no-car trip",()=>{
  const plan=austinWeekend(city,"2027-12-12","2027-12-25",10,"no car, vegan","",200);
  assert.ok(plan.picks.some(p=>p.title.includes("Bouldin Creek")));
  assert.ok(plan.picks.every(p=>!p.title.match(/Trail of Lights|Pedernales|Holiday Inn/)));
  assert.equal(austinWeekend("Austin, Minnesota","2026-12-12","2026-12-25",2,"","",200),null);
});

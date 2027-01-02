import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
test("home leads to working free tools and sample outcomes, and creator marketing does not interrupt search",async()=>{
 const page=await readFile(new URL("../app/page.tsx",import.meta.url),"utf8");
 assert.match(page,/href="#free" onClick=\{clearFilters\}>Try a free Rally/);
 assert.match(page,/\/s\/sample-bachelorette-blueprint/);
 assert.match(page,/\/s\/sample-garden-planner/);
 assert.match(page,/visibleOriginals.length>0&&/);
 assert.match(page,/visibleRallies.length>0&&/);
 assert.match(page,/role="status" aria-live="polite"/);
 assert.match(page,/stat.reviewCount>0/);
 assert.ok(page.indexOf('className="no-ideas"') < page.indexOf('id="free"'));
 assert.ok(page.indexOf('id="more-rallies"') < page.indexOf('id="creators"'));
 const shared=await readFile(new URL("../app/s/[slug]/page.tsx",import.meta.url),"utf8");
 assert.match(shared,/isSample&&rallySlug==="bachelorette-blueprint"\?"\/rally\/bachelorette"/);
 assert.match(shared,/isSample&&rallySlug==="garden-planner"\?"\/rally\/garden"/);
 assert.match(shared,/:rallyListingHref\(rallySlug\)/);
});

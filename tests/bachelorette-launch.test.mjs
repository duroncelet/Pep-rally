import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Bachelorette campaign leads to the working free planner and keeps updates optional", async () => {
  const [page, waitlist] = await Promise.all([
    readFile(new URL("../app/bachelorette/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/WaitlistForm.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(page, /href="\/rally\/bachelorette">Plan your weekend/);
  assert.match(page, /No account needed to start or download/);
  assert.match(page, /Illustrative numbers, not live prices/);
  const costs = [...page.matchAll(/<dd>\$(\d+) \/ person<\/dd>/g)].map((match) => Number(match[1]));
  const total = costs.pop();
  assert.equal(costs.length, 3);
  assert.equal(costs.reduce((a, b) => a + b, 0), total);
  assert.ok(page.indexOf("Plan your weekend</a>") < page.indexOf("<WaitlistForm"));
  assert.match(page, /<WaitlistForm audience="buyer" source="bachelorette-launch"/);
  assert.match(waitlist, /JSON\.stringify\(\{ email, source, audience \}\)/);
  assert.doesNotMatch(page, /checkout|buy now/i);
});

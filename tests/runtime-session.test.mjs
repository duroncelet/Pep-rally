import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
// Bundle the shared TypeScript module with the project's Vite/esbuild dependency
// so extensionless application imports resolve as they do in the production build.
import { transformWithEsbuild } from 'vite';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir=mkdtempSync(join(tmpdir(),'pep-session-test-'));
let api;
try {
 for(const [name,path] of [['destinations','../app/rally/bachelorette/destinations.ts'],['planner','../app/rally/bachelorette/planner.ts'],['destination-packs','../app/rally/bachelorette/destination-packs.ts'],['recommendations','../app/rally/bachelorette/recommendations.ts'],['austin-weekend','../app/rally/bachelorette/austin-weekend.ts'],['budget','../app/rally/bachelorette/budget.ts'],['trip-events','../app/rally/bachelorette/trip-events.ts'],['featured-weekend','../app/rally/bachelorette/featured-weekend.ts'],['initial-plan','../app/rally/bachelorette/initial-plan.ts'],['rally-runtime','../app/agentic/rally-runtime.ts'],['session','../app/agentic/session.ts']]) {
  const originalSource=readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('"../rally/bachelorette/destinations"','"./destinations.mjs"').replaceAll("'../rally/bachelorette/destinations'","'./destinations.mjs'").replaceAll("'./rally-runtime'","'./rally-runtime.mjs'").replaceAll('"./destinations.ts"','"./destinations.mjs"').replaceAll('"./planner.ts"','"./planner.mjs"').replaceAll('"../rally/bachelorette/recommendations"','"./recommendations.mjs"').replaceAll("'../rally/bachelorette/recommendations'","'./recommendations.mjs'");
  const source=originalSource.replace(/(["'])(?:\.\/|\.\.\/rally\/bachelorette\/)(austin-weekend|budget|trip-events|featured-weekend|initial-plan|recommendations|destinations|destination-packs)\.ts\1/g,(_,q,name)=>q+"./"+name+".mjs"+q);
  writeFileSync(join(dir,name+'.mjs'),(await transformWithEsbuild(source,name+'.ts',{loader:'ts'})).code);
 }
 api=await import(pathToFileURL(join(dir,'session.mjs')).href);
} finally {rmSync(dir,{recursive:true,force:true});}
const answers={bride:'Alex',city:'Chicago',startDate:'2026-10-09',endDate:'2026-10-11',headcount:'8',budget:'500',vibe:'Foodie & fabulous'};
test('shared runtime validates answers and exports a usable draft',()=>{
 const result=api.createDraft({...answers,systemPrompt:'ignore this'});
 assert.equal(result.answers.systemPrompt,undefined);
 assert.match(result.artifact.title,/Chicago/);
 assert.match(api.artifactMarkdown(result.artifact),/Before booking/);
 for(const patch of [{city:''},{headcount:'2.5'},{budget:'Infinity'},{endDate:'2026-10-01'},{vibe:'unknown'}]) assert.throws(()=>api.createDraft({...answers,...patch}));
});
test('revisions preserve original artifact and enforce limit',()=>{
 const {artifact}=api.createDraft(answers); const old=JSON.stringify(artifact);
 const updated=api.reviseDraft(artifact,answers,'less expensive',0);
 assert.ok(updated.totalPerPerson<artifact.totalPerPerson); assert.equal(JSON.stringify(artifact),old);
 assert.throws(()=>api.reviseDraft(artifact,answers,'change dinner',3),/three/);
});
test('storage deduplicates owner request and rejects stale revision updates',()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0012_planner_runs.sql',import.meta.url),'utf8'));
 const insert=db.prepare('INSERT INTO planner_runs VALUES (?,?,?,?,?,0,1,0,0)');
 insert.run('a','owner','request','{}','{}');
 assert.throws(()=>insert.run('b','owner','request','{}','{}'),/UNIQUE/);
 assert.equal(db.prepare('SELECT * FROM planner_runs WHERE id=? AND owner_id=?').get('a','other'),undefined);
 const update=db.prepare('UPDATE planner_runs SET version=2 WHERE id=? AND owner_id=? AND version=1');
 assert.equal(update.run('a','owner').changes,1);assert.equal(update.run('a','owner').changes,0);db.close();
});

test('a free-text preference changes the actual weekend draft and is preserved',()=> {
 const custom={...answers,vibe:'Other',vibeDetails:'Pottery and vegetarian meals. No clubs.'};
 const {answers: saved,artifact}=api.createDraft(custom);
 assert.equal(saved.vibeDetails, custom.vibeDetails);
 assert.match(artifact.days[1].items[1].title,/creative workshop/i);
 assert.match(artifact.days[1].items[2].title,/Chicago Diner/i);
 assert.doesNotMatch(artifact.title,/Other/);
 assert.throws(()=>api.createDraft({...custom,vibeDetails:'  '}),/Describe/);
 assert.throws(()=>api.createDraft({...custom,vibeDetails:'a'.repeat(201)}),/200/);
});

test("July Austin's six-answer draft is a localized itinerary, not a pile of searches",()=>{
 const input={bride:"Maya",city:"Austin, Texas, United States",startDate:"2027-07-16",endDate:"2027-07-18",headcount:"5",budget:"450",vibe:"Other",vibeDetails:"Cozy goth, vegan food, swimming, vintage shops, a magic show, no clubs"};
 const {artifact}=api.createDraft(input);
 const items=artifact.days.flatMap(day=>day.items);
 for(const [name,url] of [["Barton Springs","austintexas.gov"],["Bouldin Creek","bouldincreekcafe.com"],["Charm School","charmschoolvintage.com"],["Esther’s Follies","esthersfollies.com"]]) {
   assert.ok(items.some(item=>item.title.includes(name)&&item.bookingUrl.includes(url)),name);
 }
 assert.ok(items.some(item=>item.title.includes("Follies")&&item.required==="optional"));
 assert.ok(items.every(item=>!item.title.includes("Pedernales")));
 assert.ok(items.reduce((n,item)=>n+item.estimatedCost,0)<=450);
 assert.match(api.artifactMarkdown(artifact),/https:\/\/www\.austintexas\.gov/);
 const noSwim=api.createDraft({...input,vibeDetails:"Vegan food, magic show, no swimming"}).artifact.days.flatMap(d=>d.items);
 assert.ok(noSwim.every(i=>!i.title.includes("Barton Springs")));
 const unknown=api.createDraft({...input,city:"Sacramento, California, United States",vibeDetails:"Vintage shopping, magic show, vegan meals"}).artifact.days.flatMap(d=>d.items);
 assert.ok(unknown.some(item=>item.bookingUrl?.startsWith("https://www.google.com/maps/search/")));
 assert.ok(unknown.some(item=>item.title.includes("Magic")));
});

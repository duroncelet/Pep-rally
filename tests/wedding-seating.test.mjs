import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import {
  assignGuest, emptyPlan, examplePlan, guestSeats,
  readPlan, removeGuest, removeTable, reviewSeating, suggestSeating
} from "../app/rally/wedding-seating/seating.ts";
import { cateringCsv, guestLookupHtml, placeCardsHtml } from "../app/rally/wedding-seating/export-files.ts";
import { findConcept } from "../app/catalog.ts";
import { checkoutReadiness } from "../app/commerce.ts";
import { OUTCOME_RALLY_SLUGS, validateSaveOutcomeBody } from "../app/saved-outcomes.ts";
import { paidOutcomeFromInput } from "../app/paid-outcome.ts";
import { createWeddingExportPost } from "../app/api/wedding-seating/route.ts";

test("blank plan has no invented people, seats or conflicts and cannot export",()=>{
 const plan=emptyPlan(),r=reviewSeating(plan);
 assert.equal(r.seated,0);assert.equal(r.unseated.length,0);assert.equal(r.seats,0);assert.equal(r.canFinalize,false);
 assert.deepEqual(r.issues,[]);assert.throws(()=>guestLookupHtml(plan),/Resolve seating/);
});
test("synthetic wedding seats everyone within real table capacities and respects prefs",()=>{
 const plan=examplePlan(),suggestion=suggestSeating(plan);
 assert.ok(plan.guests.every(g=>g.tableId===null),"suggestion did not mutate original");
 const review=reviewSeating(suggestion.plan);
 assert.equal(review.seated,12);assert.equal(review.seats,12);assert.equal(review.canFinalize,true);assert.deepEqual(review.issues,[]);
 for(const t of suggestion.plan.tables)assert.equal(review.count.get(t.id),4);
 for(const p of plan.preferences){
  const a=suggestion.plan.guests.find(g=>g.id===p.a),b=suggestion.plan.guests.find(g=>g.id===p.b);
  assert.equal(a.tableId===b.tableId,p.kind==="together");
 }
});
test("linked groups are transitive, impossible preference pairs and too-small tables are explicit",()=>{
 const plan=examplePlan();
 plan.preferences=[{id:"a",a:"g1",b:"g2",kind:"together"},{id:"b",a:"g2",b:"g3",kind:"together"},{id:"c",a:"g1",b:"g3",kind:"apart"}];
 assert.ok(reviewSeating(plan).issues.some(i=>i.text.includes("Conflicting preferences")));
 const result=suggestSeating(plan);
 assert.equal(result.impossibleGuests.length,3);
 assert.ok(result.plan.guests.slice(0,3).every(g=>g.tableId===null));
 assert.equal(reviewSeating(result.plan).canFinalize,false);
 const group=examplePlan();group.tables=[{id:"t1",name:"Small table",capacity:2}];
 group.preferences=[{id:"a",a:"g1",b:"g2",kind:"together"},{id:"b",a:"g2",b:"g3",kind:"together"}];
 assert.ok(reviewSeating(group).issues.some(i=>i.text.includes("larger than every table")));
 const partial=suggestSeating(group).plan; assert.ok(reviewSeating(partial).seated<=2);assert.ok(partial.guests.slice(0,3).every(g=>!g.tableId));
});
test("manual edits prevent overbooking and reveal split preference or shrinking capacity",()=>{
 let plan=suggestSeating(examplePlan()).plan;
 const guest=plan.guests[0];const other=plan.tables.find(t=>t.id!==guest.tableId);
 assert.throws(()=>assignGuest(plan,guest.id,other.id),/is full/);
 const moveFrom=plan.guests.find(g=>g.tableId===other.id);
 plan=assignGuest(plan,moveFrom.id,null);
 plan=assignGuest(plan,guest.id,other.id);
 assert.ok(reviewSeating(plan).issues.some(i=>i.kind==="together"));
 plan={...plan,tables:plan.tables.map(t=>t.id===other.id?{...t,capacity:1}:t)};
 assert.ok(reviewSeating(plan).issues.some(i=>i.kind==="capacity"));
 plan=removeTable(plan,other.id);assert.ok(plan.guests.every(g=>g.tableId!==other.id));
 plan=removeGuest(plan,"g1");assert.ok(plan.preferences.every(p=>p.a!=="g1"&&p.b!=="g1"));
});
test("duplicate names and table labels must be fixed before sharing",()=>{
 const plan=suggestSeating(examplePlan()).plan;
 plan.guests[1].name=plan.guests[0].name.toUpperCase();
 plan.tables[1].name=plan.tables[0].name.toLowerCase();
 const r=reviewSeating(plan);assert.equal(r.canFinalize,false);assert.ok(r.issues.some(i=>i.kind==="name"));assert.ok(r.issues.some(i=>i.kind==="table"));
});
test("private working files round-trip; malformed or invalid references are rejected",()=>{
 const plan=suggestSeating(examplePlan()).plan;
 assert.deepEqual(readPlan(JSON.parse(JSON.stringify(plan))),plan);
 assert.throws(()=>readPlan({...plan,guests:[...plan.guests,plan.guests[0]]}),/duplicate IDs/);
 assert.throws(()=>readPlan({...plan,guests:[{...plan.guests[0],tableId:"missing"}]}),/invalid/);
 assert.throws(()=>readPlan({...plan,tables:[{...plan.tables[0],capacity:0}]}),/capacities/);
 assert.throws(()=>readPlan({...plan,preferences:[{id:"x",a:"g1",b:"g1",kind:"apart"}]}),/preference/);
});
test("catering CSV contains private diet notes, unseated labels, and protects spreadsheet cells",()=>{
 const plan=examplePlan();plan.guests[0].name='=HYPERLINK("bad")';plan.guests[0].diet='Meat, fish\n"check"';plan.guests[1].diet='  +A1';
 const csv=cateringCsv(plan);
 assert.ok(csv.startsWith("\uFEFF"));
 assert.match(csv,/"'=HYPERLINK\(""bad""\)","UNSEATED","Meat, fish\n""check"""/);
 assert.ok(csv.includes('"\'  +A1"'));
 assert.ok(csv.includes('"Dietary / meal notes (private)"'));
});
test("guest mini-app includes only public seat data, safely encoded, and runs search offline",()=>{
 const plan=suggestSeating(examplePlan()).plan;
 plan.guests[0].name='Avery <script>never()</script>';plan.title='Party <iframe src=bad>';
 const seats=guestSeats(plan);
 assert.deepEqual(Object.keys(seats[0]).sort(),["name","table"]);
 const html=guestLookupHtml(plan);
 assert.doesNotMatch(html,/Nut allergy|Vegetarian|Gluten-free|Vegan|together|apart|<iframe src=bad>|<script>never\(\)<\/script>/);
 assert.match(html,/Avery \\u003cscript\\u003e/);
 assert.match(html,/Party &lt;iframe src=bad&gt;/);
 const data=html.match(/<script id="seating-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const fake={};const make=()=>({textContent:"",children:[],value:"",replaceChildren(){this.children=[]},append(...items){this.children.push(...items)},addEventListener(_,fn){this.run=fn}});
 for(const name of ["seating-data","search","seats","status"])fake[name]=make();
 fake["seating-data"].textContent=data;
 vm.runInNewContext(script,{document:{getElementById:n=>fake[n],createElement:make}});
 assert.equal(fake.seats.children.length,12);
 fake.search.value="riley";fake.search.run();assert.equal(fake.seats.children.length,1);
 assert.equal(fake.seats.children[0].children[0].textContent,"Riley Stone");
 fake.search.value="nope";fake.search.run();assert.equal(fake.seats.children.length,0);assert.match(fake.status.textContent,/No matching guest/);
});
test("wedding is $10; checkout respects release guards; hosted artifacts are refused",()=>{
 const concept=findConcept("wedding-seating");
 assert.equal(concept.priceCents,1000);
 const live={PEP_RALLY_PAID_SLUGS:"wedding-seating",PEP_RALLY_COMMERCE_MODE:"live",STRIPE_SECRET_KEY:"sk_live_fixture",STRIPE_WEBHOOK_SECRET:"fixture",PEP_RALLY_POLICIES_APPROVED:"true",PEP_RALLY_SUPPORT_READY:"true",PEP_RALLY_SUPPORT_EMAIL:"help@example.com"};
 assert.equal(checkoutReadiness({},"owner","wedding-seating").enabled,false);
 assert.equal(checkoutReadiness({...live,PEP_RALLY_COMMERCE_MODE:"off"},"owner","wedding-seating").enabled,false);
 assert.equal(checkoutReadiness({...live,PEP_RALLY_POLICIES_APPROVED:"false"},"owner","wedding-seating").enabled,false);
 assert.equal(checkoutReadiness(live,"owner","wedding-seating").enabled,true);
 assert.equal(OUTCOME_RALLY_SLUGS.has("wedding-seating"),false);
 assert.equal(paidOutcomeFromInput("wedding-seating",Object.fromEntries(concept.inputs.map(x=>[x,"fake"]))),null);
 assert.equal(validateSaveOutcomeBody({rallySlug:"wedding-seating",title:"Private",document:{title:"Private",sections:[]},isPublic:true}).ok,false);
 const listing=readFileSync(new URL("../app/discover/[slug]/page.tsx",import.meta.url),"utf8");
 assert.match(listing,/<PurchaseButton slug=\{rally.slug\} priceCents=\{rally.priceCents\}/);
 const workspace=readFileSync(new URL("../app/rally/wedding-seating/WeddingWorkspace.tsx",import.meta.url),"utf8");
 assert.match(workspace,/fetch\("\/api\/wedding-seating"/);assert.match(workspace,/exportFile\("cards"\)/);assert.match(workspace,/exportFile\("csv"\)/);assert.match(workspace,/exportFile\("guest"\)/);assert.match(workspace,/exportFile\("backup"\)/);
 assert.doesNotMatch(workspace,/cateringCsv\(plan\)|guestLookupHtml\(plan\)|placeCardsHtml\(plan\)|localStorage/);
 assert.match(workspace,/sessionStorage\.removeItem\(CHECKOUT_DRAFT\)/);
});

const request=(format,plan=examplePlan(),origin="https://peprally.fun")=>new Request("https://peprally.fun/api/wedding-seating",{method:"POST",headers:{"Content-Type":"application/json",origin},body:JSON.stringify({format,plan,clientHtml:"FAKE_CLIENT_HTML",clientCsv:"FAKE_CLIENT_CSV"})});

test("unauthenticated, unpaid and failed access checks cannot download any wedding export",async()=>{
 for(const format of ["cards","csv","guest","backup"]){
  const unsigned=createWeddingExportPost(async(slug)=>{assert.equal(slug,"wedding-seating");return {signedIn:false,unlocked:false};});
  const unpaid=createWeddingExportPost(async()=>({signedIn:true,unlocked:false}));
  const unavailable=createWeddingExportPost(async()=>{throw new Error("db unavailable")});
  for(const [handler,status] of [[unsigned,401],[unpaid,403],[unavailable,503]]){
   const response=await handler(request(format));assert.equal(response.status,status);assert.equal(response.headers.get("Content-Disposition"),null);assert.equal(response.headers.get("Cache-Control"),"private, no-store");
  }
 }
});
test("purchased exports are generated from validated plan, not client artifacts",async()=>{
 const bought=createWeddingExportPost(async()=>({signedIn:true,unlocked:true}));
 const plan=suggestSeating(examplePlan()).plan;
 for(const format of ["cards","csv","guest","backup"]){
  const response=await bought(request(format,plan));
  assert.equal(response.status,200);assert.match(response.headers.get("Content-Disposition"),/^attachment/);
  assert.equal(response.headers.get("Cache-Control"),"private, no-store");
  assert.equal(response.headers.get("X-Content-Type-Options"),"nosniff");
  const content=await response.text();assert.ok(content.includes("Riley Stone"));assert.doesNotMatch(content,/FAKE_CLIENT/);
  if(format==="cards"||format==="guest")assert.doesNotMatch(content,/Nut allergy|Vegetarian|Vegan|together|apart/);
  else assert.match(content,/Nut allergy/);
  if(format==="cards"){assert.match(content,/Print or save as PDF/);assert.equal((content.match(/<article>/g)||[]).length,12);}
  if(format==="guest")assert.match(content,/Search for your name/);
  if(format==="backup")assert.deepEqual(JSON.parse(content),plan);
 }
 assert.equal((await bought(request("guest"))).status,422);
 assert.equal((await bought(request("cards"))).status,422);
 assert.equal((await bought(request("backup",{version:1}))).status,422);
 assert.equal((await bought(request("guest",plan,"https://evil.test"))).status,403);
 assert.equal((await bought(request("other",plan))).status,422);
});

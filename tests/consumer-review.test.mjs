import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initialTripGuests,budgetEnvelope,tripTotals} from "../app/rally/bachelorette/budget.ts";
import {sharedCostPayers} from "../app/rally/bachelorette/money.ts";
import {groupInviteUrl,groupKickoff,whatsappDraftUrl} from "../app/rally/bachelorette/group-chat-links.ts";
import {buildWeekendDocument,buildPacketDocument} from "../app/rally/bachelorette/packet.ts";
import {outcomeHtml,safeBookingLink} from "../app/outcome-document.ts";
import {portableTripHtml,portableData} from "../app/rally/bachelorette/portable-trip.ts";

test("five-person intake includes the named bride with distinct organizer and budget",()=>{
 let seq=0;const guests=initialTripGuests("Maya",5,()=>String(++seq));
 assert.equal(guests.length,5);assert.equal(guests[1].id,"bride");assert.equal(guests[1].name,"Maya");
 assert.equal(tripTotals(guests,450,0).groupBudget,2250);
 assert.deepEqual(budgetEnvelope(450,5),{lodging:900,food:562.5,activities:450,transport:112.5,buffer:225});
 assert.equal(sharedCostPayers("group-covers",guests.map(g=>g.id),"bride").length,4);
 assert.equal(initialTripGuests("Maya",1,()=>String(++seq))[0].name,"Maya");
 const cents=budgetEnvelope(321.43,7);assert.equal(Math.round(Object.values(cents).reduce((n,v)=>n+v,0)*100),225001);
});
test("group chat handoffs generate a draft only and accept verified provider URL shapes",()=>{
 const msg=groupKickoff("Maya’s Bachelorette","Austin","2027-07-16","2027-07-18");
 const link=new URL(whatsappDraftUrl(msg));assert.equal(link.hostname,"wa.me");assert.equal(link.searchParams.get("text"),msg);
 assert.match(msg,/Maya’s Bachelorette.*Austin/);
 assert.equal(groupInviteUrl("https://chat.whatsapp.com/abcd12345678"),"https://chat.whatsapp.com/abcd12345678");
 assert.equal(groupInviteUrl("https://discord.gg/abc12"),"https://discord.gg/abc12");
 for(const url of ["javascript:alert(1)","https://chat.whatsapp.com.evil.test/abcd12345678","https://user@discord.gg/abc12","https://discord.gg/abc12?x=1"])assert.equal(groupInviteUrl(url),"");
});
const state={brideName:"Maya",city:"Austin, Texas, United States",startDate:"2027-07-16",endDate:"2027-07-18",vibe:"Other",brideTraits:"private note",mustAvoid:"private boundary",guests:initialTripGuests("Maya",5,(()=>{let i=0;return()=>String(++i)})()),events:[{day:2,time:"11:30 AM",title:"Barton Springs Pool",bookingUrl:"https://www.austintexas.gov/services/visit-barton-springs-pool",status:"Idea",estimatedCost:25}],stayOptions:[],packing:["Sunscreen"],packedItems:[],expenses:[],bills:[],fundHolder:"",perPerson:450,contributionTarget:0,shareBalances:false,chatInvite:"https://discord.gg/secretinvite"};
test("portable outcome contains calendar, seasonal advice, provider links and aggregate budget, not private chat or notes",()=>{
 const doc=buildWeekendDocument(state);const serial=JSON.stringify(doc);
 assert.match(serial,/97°F typical high/);assert.match(serial,/2,250\.00/);assert.match(serial,/visit-barton-springs-pool/);
 assert.doesNotMatch(serial,/secretinvite|private note|private boundary|Guest 3/);
 const packet=JSON.stringify(buildPacketDocument(state));assert.match(packet,/visit-barton-springs-pool/);assert.doesNotMatch(packet,/secretinvite/);
 const html=outcomeHtml(doc);assert.match(html,/href="https:\/\/www\.austintexas\.gov\/services\/visit-barton-springs-pool"/);
 assert.equal(safeBookingLink("javascript:alert(1)"),null);
 const portable=portableTripHtml(doc);assert.match(portable,/Download updated mini-app/);assert.match(portable,/Download Markdown/);
 assert.doesNotMatch(portable,/secretinvite/);
 const script=portable.match(/<script>([\s\S]*?)<\/script>/)?.[1];assert.ok(script);assert.doesNotThrow(()=>new Function(script));
 const malicious={...doc,title:"</script><script>alert(1)</script>"}; assert.doesNotMatch(portableData(malicious),/<\/script>/);assert.equal(JSON.parse(portableData(malicious)).title,malicious.title);
});
test("consumer-facing controls are wired to the real workspace and not a mock",()=>{
 const page=readFileSync(new URL("../app/rally/bachelorette/page.tsx",import.meta.url),"utf8");
 assert.match(page,/Download editable mini-app/);assert.match(page,/GroupChatSetup/);assert.match(page,/<MoneySummary[^>]*budget=\{groupBudget\}/);assert.match(page,/initialTripGuests\(answers.bride/);
});

test("the shareable trip and portable mini-app retain verified event conflicts",()=>{
 const city="New Orleans, Louisiana, United States";
 const doc=buildWeekendDocument({...state,city,startDate:"2027-04-29",endDate:"2027-05-02"});
 const notice=doc.sections.find(s=>s.heading==="What to know before booking");
 assert.match(notice.paragraphs.join(" "),/Jazz Fest Weekend 2/);
 assert.ok(doc.sections.find(s=>s.heading==="Check or book").rows.some(row=>row[1]==="https://www.nojazzfest.com/faq/"));
 assert.match(portableTripHtml(doc),/Jazz Fest Weekend 2/);
 const other=buildWeekendDocument({...state,city,startDate:"2027-05-10",endDate:"2027-05-12"});
 assert.ok(!other.sections.some(s=>s.heading==="What to know before booking"));
});

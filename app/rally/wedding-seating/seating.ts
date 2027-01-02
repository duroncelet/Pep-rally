export const MAX_GUESTS = 300;
export const MAX_TABLES = 80;
export const MAX_PREFERENCES = 1000;
export type Guest = { id:string; name:string; diet:string; tableId:string|null };
export type Table = { id:string; name:string; capacity:number };
export type Preference = { id:string; a:string; b:string; kind:"together"|"apart" };
export type SeatingPlan = { version:1; title:string; guests:Guest[]; tables:Table[]; preferences:Preference[] };
export type Issue = { kind:"unseated"|"capacity"|"together"|"apart"|"name"|"table"; text:string };
const clean = (s:string) => s.trim();
const normalize = (s:string) => clean(s).normalize("NFKC").toLocaleLowerCase("en-US");
const idValid = (v:unknown): v is string => typeof v==="string" && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const obj = (x:unknown):x is Record<string,unknown> => Boolean(x && typeof x==="object" && !Array.isArray(x));
const textValid = (v:unknown,max:number):v is string => typeof v==="string" && v.length<=max;
const capacityValid = (v:unknown):v is number => typeof v==="number" && Number.isInteger(v) && v>=1 && v<=100;
const uniqueIds = (items:{id:string}[]) => new Set(items.map(i=>i.id)).size===items.length;
export function emptyPlan():SeatingPlan { return {version:1,title:"Our wedding",guests:[],tables:[],preferences:[]}; }

export function examplePlan():SeatingPlan {
  const guests = [
    ["Avery Brooks","Vegetarian"],["Jordan Brooks",""],["Sam Rivera","Gluten-free"],["Maya Rivera",""],["Chris Patel","Vegan"],["Taylor Kim",""],["Morgan Lee",""],["Riley Stone","Nut allergy — confirm with caterer"],["Jamie Chen",""],["Casey Chen",""],["Drew Wright",""],["Alex Thomas",""]
  ].map(([name,diet],i)=>({id:`g${i+1}`,name,diet,tableId:null}));
  return {
    version:1,title:"Avery & Jordan's wedding",guests,
    tables:[{id:"t1",name:"Garden",capacity:4},{id:"t2",name:"Terrace",capacity:4},{id:"t3",name:"Courtyard",capacity:4}],
    preferences:[{id:"p1",a:"g1",b:"g2",kind:"together"},{id:"p2",a:"g3",b:"g4",kind:"together"},{id:"p3",a:"g9",b:"g10",kind:"together"},{id:"p4",a:"g5",b:"g7",kind:"apart"}],
  };
}

export function readPlan(raw:unknown):SeatingPlan {
  if(!obj(raw)||raw.version!==1||!textValid(raw.title,120)||!Array.isArray(raw.guests)||!Array.isArray(raw.tables)||!Array.isArray(raw.preferences))throw new Error("This is not a Wedding Seating Rally working file.");
  if(raw.guests.length>MAX_GUESTS||raw.tables.length>MAX_TABLES||raw.preferences.length>MAX_PREFERENCES)throw new Error("This file has more guests, tables or preferences than the preview supports.");
  const tables=raw.tables.map(t=>{
    if(!obj(t)||!idValid(t.id)||!textValid(t.name,80)||!capacityValid(t.capacity))throw new Error("Check the table names and capacities in the working file.");
    return {id:t.id,name:t.name,capacity:t.capacity};
  });
  const tableIds=new Set(tables.map(t=>t.id));
  const guests=raw.guests.map(g=>{
    if(!obj(g)||!idValid(g.id)||!textValid(g.name,120)||!textValid(g.diet,500)||!(g.tableId===null||(typeof g.tableId==="string"&&tableIds.has(g.tableId))))throw new Error("A guest or table assignment in the file is invalid.");
    return {id:g.id,name:g.name,diet:g.diet,tableId:g.tableId};
  });
  const guestIds=new Set(guests.map(g=>g.id));
  const preferences=raw.preferences.map(p=>{
    if(!obj(p)||!idValid(p.id)||typeof p.a!=="string"||typeof p.b!=="string"||p.a===p.b||!guestIds.has(p.a)||!guestIds.has(p.b)||(p.kind!=="together"&&p.kind!=="apart"))throw new Error("A seating preference in the file is invalid.");
    return {id:p.id,a:p.a,b:p.b,kind:p.kind};
  });
  if(!uniqueIds(tables)||!uniqueIds(guests)||!uniqueIds(preferences))throw new Error("The file contains duplicate IDs.");
  return {version:1,title:raw.title,tables,guests,preferences};
}

export function reviewSeating(plan:SeatingPlan) {
  const byGuest=new Map(plan.guests.map(g=>[g.id,g]));
  const byTable=new Map(plan.tables.map(t=>[t.id,t]));
  const count=new Map(plan.tables.map(t=>[t.id,0]));
  const issues:Issue[]=[];
  const unseated:Guest[]=[];
  for(const guest of plan.guests) {
    if(!guest.tableId||!byTable.has(guest.tableId))unseated.push(guest);
    else count.set(guest.tableId,(count.get(guest.tableId)||0)+1);
    if(!clean(guest.name))issues.push({kind:"name",text:"A guest needs a name before finalizing."});
  }
  if(unseated.length)issues.push({kind:"unseated",text:`${unseated.length} guest${unseated.length===1?" is":"s are"} still unseated. Assign a table for everyone before printing or sharing.`});
  const duplicateNames=(items:{name:string}[])=>{
    const seen=new Set<string>(),duplicates=new Set<string>();
    for(const item of items){const key=normalize(item.name);if(key&&seen.has(key))duplicates.add(clean(item.name));seen.add(key);}
    return [...duplicates];
  };
  for(const name of duplicateNames(plan.guests))issues.push({kind:"name",text:`"${name}" appears more than once. Add a middle initial or another distinction so guests can find the right seat.`});
  for(const name of duplicateNames(plan.tables))issues.push({kind:"table",text:`Two tables share the name "${name}". Give each table a distinct name.`});
  for(const table of plan.tables){
    if(!clean(table.name))issues.push({kind:"table",text:"A table needs a name."});
    if((count.get(table.id)||0)>table.capacity)issues.push({kind:"capacity",text:`${table.name||"Unnamed table"} has ${count.get(table.id)} guests but only ${table.capacity} seats.`});
  }
  const linked=new Map(plan.guests.map(g=>[g.id,g.id]));
  function linkedRoot(id:string):string {const p=linked.get(id);if(!p||p===id)return id;const root=linkedRoot(p);linked.set(id,root);return root;}
  for(const pref of plan.preferences)if(pref.kind==="together"&&linked.has(pref.a)&&linked.has(pref.b))linked.set(linkedRoot(pref.a),linkedRoot(pref.b));
  const groupSizes=new Map<string,number>();
  for(const g of plan.guests){const root=linkedRoot(g.id);groupSizes.set(root,(groupSizes.get(root)||0)+1);}
  const maxCapacity=Math.max(0,...plan.tables.map(t=>t.capacity));
  for(const [root,size] of groupSizes)if(size>1&&size>maxCapacity)issues.push({kind:"together",text:`A together group of ${size} guests (including ${byGuest.get(root)?.name}) is larger than every table. Add a bigger table or change the preference.`});
  for(const pref of plan.preferences){
    const a=byGuest.get(pref.a),b=byGuest.get(pref.b);if(!a||!b)continue;
    if(pref.kind==="apart"&&linkedRoot(pref.a)===linkedRoot(pref.b)){issues.push({kind:"apart",text:`Conflicting preferences: ${a.name} and ${b.name} are linked in a together group but also need separate tables.`});continue;}
    if(!a.tableId||!b.tableId)continue;
    if(pref.kind==="together"&&a.tableId!==b.tableId)issues.push({kind:"together",text:`${a.name} and ${b.name} need to sit together.`});
    if(pref.kind==="apart"&&a.tableId===b.tableId)issues.push({kind:"apart",text:`${a.name} and ${b.name} need separate tables.`});
  }
  const seats=plan.tables.reduce((sum,t)=>sum+t.capacity,0);
  return {issues,count,unseated,seated:plan.guests.length-unseated.length,seats,canFinalize:plan.guests.length>0&&issues.length===0};
}

export function assignGuest(plan:SeatingPlan,guestId:string,tableId:string|null):SeatingPlan {
  const guest=plan.guests.find(g=>g.id===guestId);
  if(!guest||guest.tableId===tableId)return plan;
  if(tableId!==null){
    const table=plan.tables.find(t=>t.id===tableId);
    if(!table)throw new Error("That table no longer exists.");
    if(plan.guests.filter(g=>g.tableId===tableId).length>=table.capacity)throw new Error(`${table.name} is full. Free a seat first, or increase its capacity.`);
  }
  return {...plan,guests:plan.guests.map(g=>g.id===guestId?{...g,tableId}:g)};
}
export function removeGuest(plan:SeatingPlan,id:string):SeatingPlan {
  return {...plan,guests:plan.guests.filter(g=>g.id!==id),preferences:plan.preferences.filter(p=>p.a!==id&&p.b!==id)};
}
export function removeTable(plan:SeatingPlan,id:string):SeatingPlan {
  return {...plan,tables:plan.tables.filter(t=>t.id!==id),guests:plan.guests.map(g=>g.tableId===id?{...g,tableId:null}:g)};
}

// Together groups are transitive. A bounded search fills whole groups while
// respecting table capacity and apart constraints; impossible groups remain unseated.
// This is a suggestion, not a proof of optimal placement.
export function suggestSeating(plan:SeatingPlan,limit=20000) {
  const parent=new Map(plan.guests.map(g=>[g.id,g.id]));
  function root(id:string):string {const p=parent.get(id);if(!p||p===id)return id;const r=root(p);parent.set(id,r);return r;}
  for(const p of plan.preferences)if(p.kind==="together"&&parent.has(p.a)&&parent.has(p.b))parent.set(root(p.a),root(p.b));
  const components=new Map<string,string[]>();
  for(const g of plan.guests){const r=root(g.id);const members=components.get(r)||[];members.push(g.id);components.set(r,members);}
  const apart=new Map<string,Set<string>>();
  const impossible=new Set<string>();
  for(const p of plan.preferences)if(p.kind==="apart"&&parent.has(p.a)&&parent.has(p.b)){
    const a=root(p.a),b=root(p.b);
    if(a===b){impossible.add(a);continue;}
    if(!apart.has(a))apart.set(a,new Set());if(!apart.has(b))apart.set(b,new Set());
    apart.get(a)!.add(b);apart.get(b)!.add(a);
  }
  const groups=[...components.entries()].filter(([id])=>!impossible.has(id))
    .sort((a,b)=>b[1].length-a[1].length||(apart.get(b[0])?.size||0)-(apart.get(a[0])?.size||0));
  const remaining=plan.tables.map(t=>t.capacity);
  const atTable=plan.tables.map(()=>new Set<string>());
  const placed=new Map<string,number>();
  let best=new Map<string,number>(),bestCount=-1,steps=0;
  const suffix=Array(groups.length+1).fill(0);
  for(let i=groups.length-1;i>=0;i--)suffix[i]=suffix[i+1]+groups[i][1].length;
  function search(i:number,seated:number){
    if(seated>bestCount){bestCount=seated;best=new Map(placed);}
    if(i===groups.length||bestCount===suffix[0]||steps++>=limit||seated+suffix[i]<=bestCount)return;
    const [id,members]=groups[i];
    const candidates=remaining.map((capacity,t)=>({capacity,t})).filter(({capacity,t})=>capacity>=members.length&&![...(apart.get(id)||[])].some(other=>atTable[t].has(other)))
      .sort((a,b)=>a.capacity-b.capacity||a.t-b.t);
    for(const {t} of candidates){
      placed.set(id,t);remaining[t]-=members.length;atTable[t].add(id);
      search(i+1,seated+members.length);
      placed.delete(id);remaining[t]+=members.length;atTable[t].delete(id);
      if(bestCount===suffix[0]||steps>=limit)return;
    }
    search(i+1,seated);
  }
  search(0,0);
  const impossibleGuests=[...impossible].flatMap(id=>components.get(id)||[]);
  const result={...plan,guests:plan.guests.map(g=>{const t=best.get(root(g.id));return {...g,tableId:t===undefined?null:plan.tables[t].id};})};
  return {plan:result,impossibleGuests,searchLimited:steps>=limit};
}

export function guestSeats(plan:SeatingPlan) {
  if(!reviewSeating(plan).canFinalize)throw new Error("Resolve seating issues before making guest-facing files.");
  const tableNames=new Map(plan.tables.map(t=>[t.id,clean(t.name)]));
  return plan.guests.map(g=>({name:clean(g.name),table:tableNames.get(g.tableId!)!})).sort((a,b)=>a.name.localeCompare(b.name,"en",{sensitivity:"base"}));
}
function csvCell(value:string) {
  // Quote every cell and protect spreadsheet users from formula injection.
  const safe=/^[\s\u0000-\u001f]*[=+\-@]/.test(value)||/^[\t\r\n]/.test(value)?"'"+value:value;
  return '"'+safe.replace(/"/g,'""')+'"';
}
export function cateringCsv(plan:SeatingPlan) {
  const byTable=new Map(plan.tables.map(t=>[t.id,clean(t.name)]));
  return "\uFEFF"+[["Guest","Table","Dietary / meal notes (private)"],...plan.guests.map(g=>[clean(g.name),g.tableId?byTable.get(g.tableId)||"UNSEATED":"UNSEATED",g.diet])].map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n";
}
const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function guestLookupHtml(plan:SeatingPlan) {
  const data=JSON.stringify(guestSeats(plan)).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><title>Find your seat</title><style>*{box-sizing:border-box}body{margin:0;background:#fff9ec;color:#202c3c;font:16px system-ui,sans-serif}main{max-width:650px;margin:auto;padding:2rem 1rem 3rem}header{border-bottom:2px solid #202c3c;margin-bottom:1.5rem;padding:1rem 0}h1,h2{font-family:Georgia,serif}h1{font-size:clamp(2.5rem,8vw,4.5rem);line-height:1;margin:1rem 0}label,input{display:block}input{font:inherit;width:100%;padding:.9rem;margin:.5rem 0 1.2rem;border:2px solid #202c3c;border-radius:8px;background:white;color:inherit}li{list-style:none;margin:.6rem 0;border:1px solid #202c3c;background:white;padding:.9rem;border-radius:8px;display:flex;justify-content:space-between;gap:1rem;overflow-wrap:anywhere}ul{padding:0}li span{background:#ffd87b;padding:.15rem .45rem;border-radius:6px;text-align:right}a{color:inherit}footer{font-size:.85rem;margin-top:2rem}</style></head><body><main><header><small>WELCOME · WEDDING SEATING</small><h1>Find your seat.</h1><p>${escapeHtml(plan.title||"Our wedding")}</p></header><label for="search">Search for your name</label><input id="search" placeholder="Type your first or last name" autocomplete="off"><p id="status" role="status" aria-live="polite"></p><ul id="seats"></ul><footer>Made with Pep Rally. Ask your hosts if you need help. This file contains the names and table assignments for the celebration.</footer></main><script id="seating-data" type="application/json">${data}</script><script>const seats=JSON.parse(document.getElementById("seating-data").textContent);const input=document.getElementById("search");const list=document.getElementById("seats");const status=document.getElementById("status");function render(){const query=input.value.trim().normalize("NFKC").toLowerCase();const results=seats.filter(s=>s.name.normalize("NFKC").toLowerCase().includes(query));list.replaceChildren();for(const s of results){const li=document.createElement("li"),n=document.createElement("b"),t=document.createElement("span");n.textContent=s.name;t.textContent=s.table;li.append(n,t);list.append(li);}status.textContent=results.length?results.length+" guest"+(results.length===1?"":"s")+" found.":"No matching guest. Try another spelling.";}input.addEventListener("input",render);render();</script></body></html>`;
}

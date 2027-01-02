import type { OutcomeDocument } from "../../outcome-document.ts";
import { escapeHtml, validateOutcomeDocument } from "../../outcome-document.ts";

// Escape markup, including closing script tags, when embedding JSON as data.
// The app never evaluates author-provided text as JavaScript or markup.
export function portableData(document:OutcomeDocument) {
  if(!validateOutcomeDocument(document))throw new Error("Review and shorten your plan before exporting the mini-app.");
  return JSON.stringify(document).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
}

export function portableTripHtml(document:OutcomeDocument) {
  const data=portableData(document);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(document.title)}</title><style>
  *{box-sizing:border-box}body{margin:0;background:#fff9ed;color:#22243b;font:16px/1.5 system-ui}main{max-width:900px;margin:auto;padding:clamp(12px,4vw,28px)}header,section{border:2px solid #22243b;border-radius:18px;padding:18px;margin:16px 0;background:white}header{background:#ffd7ce}h1,h2{font-family:Georgia,serif;margin:.3em 0}label{display:block;font-weight:bold;margin:10px 0}input,textarea,button{font:inherit}input,textarea{display:block;width:100%;border:1px solid #777;border-radius:6px;padding:8px;background:#fffdf8;color:inherit}textarea{min-height:55px;resize:vertical}button{border:1px solid #22243b;background:#eff5d9;border-radius:8px;padding:10px;cursor:pointer}nav{display:flex;gap:8px;flex-wrap:wrap}article{padding:8px 0;border-top:1px solid #ddd}article input{margin:4px 0}small{display:block}a{overflow-wrap:anywhere;color:#245a46}.row{display:grid;gap:6px;margin:10px 0}footer{font-size:.85em;margin:1.5rem 0;color:#555}nav button[aria-pressed="true"]{background:#22243b;color:white}header h1{font-size:clamp(2rem,7vw,3.5rem);line-height:1.05;overflow-wrap:anywhere}header p{margin:.65rem 0 1.2rem}.guest-day{margin-top:1.25rem;padding:.25rem 0}.guest-day h3{color:#335947;margin:.4rem 0}.guest-event{display:grid;gap:.25rem;padding:1rem 0;border-top:1px solid #ddd}.guest-event strong{font-family:Georgia,serif;font-size:1.15rem}.guest-event span{font-size:.86rem;color:#405b4e}.guest-card{display:grid;gap:.5rem}.guest-card p{margin:.35rem 0;overflow-wrap:anywhere}.guest-card label{display:flex;align-items:start;gap:.6rem;font-weight:500}.guest-card label input{width:1.15rem;height:1.15rem;flex:none;margin:.2rem 0 0}.provider-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.5rem}.provider-row a{font-weight:650}.tag{background:#eff5d9;border-radius:1rem;padding:.2rem .6rem;display:inline-block;width:fit-content;font-size:.8rem}.guest-nav{display:flex;flex-wrap:wrap;gap:.6rem}.guest-nav a{font-size:.9rem;border:1px solid #ccc;border-radius:999px;padding:.25rem .65rem;text-decoration:none}.guest-card table{width:100%;border-collapse:collapse;display:block;overflow:auto}.guest-card th,.guest-card td{padding:.5rem;text-align:left;vertical-align:top;border-bottom:1px solid #ddd}
  @media print{nav,#status,footer,.guest-nav{display:none}body{background:white}main{padding:0}header,section{break-inside:avoid;border:1px solid #bbb}header{background:white}a{color:inherit}} @media(min-width:720px){.row{grid-template-columns:repeat(auto-fit,minmax(100px,1fr));align-items:start}}
  </style></head><body><main><header><small>PEP RALLY · TRIP HQ</small><h1 id="trip-title">Your trip, yours to keep.</h1><p id="trip-subtitle"></p><p>Everything you need for the trip in one place. Check things off as you pack, or edit the plan if something changes. This copy works offline; download it again to save your edits.</p><nav aria-label="Trip controls"><button id="guest-view" aria-pressed="true">Trip HQ</button><button id="edit-view" aria-pressed="false">Edit plan</button><button id="print-trip">Print / Save PDF</button><button id="download-html">Download updated mini-app</button><button id="download-md">Download Markdown</button></nav></header><div id="editor"></div><p id="status" role="status"></p><footer>This is your own copy, separate from Pep Rally. Only share it with people you trust if it includes names or money.</footer></main>
  <script type="application/json" id="trip-data">${data}</script><script>
  (()=>{"use strict";
  const original=document.getElementById("trip-data");
  const plan=JSON.parse(original.textContent);
  const editor=document.getElementById("editor");
  const status=document.getElementById("status");
  let editing=false;
  const title=document.getElementById("trip-title");
  const subtitle=document.getElementById("trip-subtitle");
  function syncHeader(){title.textContent=plan.title;subtitle.textContent=plan.subtitle;document.title=plan.title;}
  const providerLink=(value,label)=>{try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password)return null;const a=el("a",label||"Check or book ↗");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";return a;}catch{return null;}};
  function renderGuest(){
    editor.replaceChildren();syncHeader();
    const links=el("nav");links.className="guest-nav";links.setAttribute("aria-label","Jump to trip section");
    plan.sections.forEach((section,index)=>{const a=el("a",section.heading);a.href="#section-"+index;links.append(a);});editor.append(links);
    plan.sections.forEach((section,index)=>{
      const card=el("section");card.className="guest-card";card.id="section-"+index;card.append(el("h2",section.heading));
      if(section.heading==="The weekend"&&section.rows){
        const days=new Map();for(const row of section.rows){const day=row[0]||"Day to decide";if(!days.has(day))days.set(day,[]);days.get(day).push(row);}
        for(const [day,rows] of days){const block=el("div");block.className="guest-day";block.append(el("h3",day));for(const row of rows){const item=el("article");item.className="guest-event";const details=(row[2]||"Activity to decide").split(" — ");item.append(el("span",row[1]||"Time TBD"),el("strong",details.shift()));if(details.length)item.append(el("p",details.join(" ")));const tag=el("small",[row[4],row[3]&&row[3]!=="—"?row[3]+" each, est.":""].filter(Boolean).join(" · "));tag.className="tag";item.append(tag);block.append(item);}card.append(block);}
      }else if(section.heading==="Check or book"&&section.rows){
        for(const row of section.rows){const item=el("div");item.className="provider-row";item.append(el("strong",row[0]||"Booking option"));const link=providerLink(row[1]);if(link)item.append(link);else item.append(el("span","Look up the details before booking"));card.append(item);}
      }else if(section.rows&&section.columns){
        const table=el("table"),head=el("thead"),headRow=el("tr"),body=el("tbody");for(const c of section.columns){headRow.append(el("th",c));}head.append(headRow);for(const row of section.rows){const tr=el("tr");for(const cell of row)tr.append(el("td",cell));body.append(tr);}table.append(head,body);card.append(table);
      }
      if(section.heading==="Packing"&&section.paragraphs){
        const progress=el("p");progress.setAttribute("role","status");const update=()=>progress.textContent=section.paragraphs.filter(p=>p.startsWith("☑ ")).length+" of "+section.paragraphs.length+" packed";card.append(progress);
        section.paragraphs.forEach((p,i)=>{const label=el("label");const check=el("input");check.type="checkbox";check.checked=p.startsWith("☑ ");const text=p.replace(/^[☑☐] /,"");label.append(check,el("span",text));check.addEventListener("change",()=>{section.paragraphs[i]=(check.checked?"☑ ":"☐ ")+text;update();status.textContent="Nice! Download an updated copy to keep your packing progress.";});card.append(label);});update();
      }else{for(const paragraph of section.paragraphs||[])card.append(el("p",paragraph));}
      editor.append(card);
    });
  }
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  function field(label,value,onChange,multi=false){const box=el("label",label);const input=el(multi?"textarea":"input");input.value=value;input.addEventListener("input",()=>onChange(input.value));box.append(input);return box;}
  function control(text,fn){const b=el("button",text);b.type="button";b.addEventListener("click",fn);return b;}
  function render(){if(!editing){renderGuest();return;}syncHeader();editor.replaceChildren();const top=el("section");top.append(field("Trip name",plan.title,v=>{plan.title=v;syncHeader();}),field("Destination and dates",plan.subtitle,v=>{plan.subtitle=v;syncHeader();}));editor.append(top);
  plan.sections.forEach(section=>{const card=el("section");card.append(el("h2",section.heading));
  (section.paragraphs||[]).forEach((p,i)=>{const line=el("article");if(section.heading==="Packing"){const check=el("input");check.type="checkbox";check.style.width="auto";check.checked=p.startsWith("☑ ");check.setAttribute("aria-label","Packed");check.addEventListener("change",()=>{section.paragraphs[i]=(check.checked?"☑ ":"☐ ")+section.paragraphs[i].replace(/^[☑☐] /,"");});line.append(check);}
  line.append(field("Item "+(i+1),p,v=>section.paragraphs[i]=v,true),control("Remove",()=>{section.paragraphs.splice(i,1);render();}));card.append(line);});
  if(section.paragraphs)card.append(control("Add item",()=>{section.paragraphs.push("");render();}));
  if(section.rows){section.rows.forEach((row,i)=>{const article=el("article");const grid=el("div");grid.className="row";row.forEach((cell,j)=>{grid.append(field((section.columns||[])[j]||"Field "+(j+1),cell,v=>row[j]=v));if(section.heading==="Check or book"&&j===1){try{const u=new URL(cell);if(u.protocol==="https:"&&!u.username&&!u.password){const a=el("a","Open provider ↗");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";grid.append(a);}}catch{}}});article.append(grid,control("Remove row",()=>{section.rows.splice(i,1);render();}));card.append(article);});card.append(control("Add row",()=>{section.rows.push(Array.from({length:section.columns?.length||2},()=>""));render();}));}
  editor.append(card);});}
  function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);status.textContent="Your updated file was downloaded.";}
  const setMode=value=>{editing=value;document.getElementById("guest-view").setAttribute("aria-pressed",String(!editing));document.getElementById("edit-view").setAttribute("aria-pressed",String(editing));render();};
  document.getElementById("guest-view").addEventListener("click",()=>setMode(false));
  document.getElementById("edit-view").addEventListener("click",()=>setMode(true));
  document.getElementById("print-trip").addEventListener("click",()=>{setMode(false);window.print();});
  const filename=()=>plan.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"trip";
  document.getElementById("download-html").addEventListener("click",()=>{const root=document.documentElement.cloneNode(true);root.querySelector("#editor").replaceChildren();root.querySelector("#status").textContent="";root.querySelector("#guest-view").setAttribute("aria-pressed","true");root.querySelector("#edit-view").setAttribute("aria-pressed","false");root.querySelector("title").textContent=plan.title;root.querySelector("#trip-data").textContent=JSON.stringify(plan).replace(/</g,"\\\\u003c").replace(/>/g,"\\\\u003e").replace(/&/g,"\\\\u0026");download(filename()+".html","<!doctype html>"+root.outerHTML,"text/html");});
  document.getElementById("download-md").addEventListener("click",()=>{let text="# "+plan.title+"\\n\\n"+plan.subtitle+"\\n";const clean=v=>String(v).replace(/\\r?\\n/g," ").replace(/\\|/g,"\\\\|");for(const s of plan.sections){text+="\\n## "+s.heading+"\\n";for(const p of s.paragraphs||[])text+="- "+p+"\\n";if(s.rows&&s.columns){text+="| "+s.columns.map(clean).join(" | ")+" |\\n| "+s.columns.map(()=>"---").join(" | ")+" |\\n";for(const row of s.rows)text+="| "+row.map(clean).join(" | ")+" |\\n";}}download(filename()+".md",text,"text/markdown");});
  render();})();
  </script></body></html>`;
}

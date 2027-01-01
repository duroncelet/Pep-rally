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
  *{box-sizing:border-box}body{margin:0;background:#fff9ed;color:#22243b;font:16px/1.5 system-ui}main{max-width:900px;margin:auto;padding:24px}header,section{border:2px solid #22243b;border-radius:18px;padding:18px;margin:16px 0;background:white}header{background:#ffd7ce}h1,h2{font-family:Georgia,serif;margin:.3em 0}label{display:block;font-weight:bold;margin:10px 0}input,textarea,button{font:inherit}input,textarea{display:block;width:100%;border:1px solid #777;border-radius:6px;padding:8px;background:#fffdf8;color:inherit}textarea{min-height:55px;resize:vertical}button{border:1px solid #22243b;background:#eff5d9;border-radius:8px;padding:10px;cursor:pointer}nav{display:flex;gap:8px;flex-wrap:wrap}article{padding:8px 0;border-top:1px solid #ddd}article input{margin:4px 0}small{display:block}a{overflow-wrap:anywhere;color:#245a46}.row{display:grid;gap:6px;margin:10px 0}footer{font-size:.85em} @media(min-width:720px){.row{grid-template-columns:repeat(auto-fit,minmax(100px,1fr));align-items:start}}
  </style></head><body><main><header><small>PEP RALLY · PORTABLE TRIP MINI-APP</small><h1>Your trip, yours to keep.</h1><p>Edit this standalone copy in your browser. Download a revised HTML file to save your changes, or export Markdown for your own AI tool. It does not sync back to Pep Rally, confirm bookings, send messages or move money.</p><nav><button id="download-html">Download updated mini-app</button><button id="download-md">Download Markdown</button></nav></header><div id="editor"></div><p id="status" role="status"></p><footer>Keep your copy private if you included names or balances. Reopen the downloaded file to continue editing.</footer></main>
  <script type="application/json" id="trip-data">${data}</script><script>
  (()=>{"use strict";
  const original=document.getElementById("trip-data");
  const plan=JSON.parse(original.textContent);
  const editor=document.getElementById("editor");
  const status=document.getElementById("status");
  const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  function field(label,value,onChange,multi=false){const box=el("label",label);const input=el(multi?"textarea":"input");input.value=value;input.addEventListener("input",()=>onChange(input.value));box.append(input);return box;}
  function control(text,fn){const b=el("button",text);b.type="button";b.addEventListener("click",fn);return b;}
  function render(){editor.replaceChildren();const top=el("section");top.append(field("Trip name",plan.title,v=>plan.title=v),field("Destination and dates",plan.subtitle,v=>plan.subtitle=v));editor.append(top);
  plan.sections.forEach(section=>{const card=el("section");card.append(el("h2",section.heading));
  (section.paragraphs||[]).forEach((p,i)=>{const line=el("article");if(section.heading==="Packing"){const check=el("input");check.type="checkbox";check.style.width="auto";check.checked=p.startsWith("☑ ");check.setAttribute("aria-label","Packed");check.addEventListener("change",()=>{section.paragraphs[i]=(check.checked?"☑ ":"☐ ")+section.paragraphs[i].replace(/^[☑☐] /,"");});line.append(check);}
  line.append(field("Item "+(i+1),p,v=>section.paragraphs[i]=v,true),control("Remove",()=>{section.paragraphs.splice(i,1);render();}));card.append(line);});
  if(section.paragraphs)card.append(control("Add item",()=>{section.paragraphs.push("");render();}));
  if(section.rows){section.rows.forEach((row,i)=>{const article=el("article");const grid=el("div");grid.className="row";row.forEach((cell,j)=>{grid.append(field((section.columns||[])[j]||"Field "+(j+1),cell,v=>row[j]=v));if(section.heading==="Check or book"&&j===1){try{const u=new URL(cell);if(u.protocol==="https:"&&!u.username&&!u.password){const a=el("a","Open provider ↗");a.href=u.href;a.target="_blank";a.rel="noopener noreferrer";grid.append(a);}}catch{}}});article.append(grid,control("Remove row",()=>{section.rows.splice(i,1);render();}));card.append(article);});card.append(control("Add row",()=>{section.rows.push(Array.from({length:section.columns?.length||2},()=>""));render();}));}
  editor.append(card);});}
  function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);status.textContent="Your updated file was downloaded.";}
  const filename=()=>plan.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80)||"trip";
  document.getElementById("download-html").addEventListener("click",()=>{const root=document.documentElement.cloneNode(true);root.querySelector("#editor").replaceChildren();root.querySelector("#status").textContent="";root.querySelector("title").textContent=plan.title;root.querySelector("#trip-data").textContent=JSON.stringify(plan).replace(/</g,"\\\\u003c").replace(/>/g,"\\\\u003e").replace(/&/g,"\\\\u0026");download(filename()+".html","<!doctype html>"+root.outerHTML,"text/html");});
  document.getElementById("download-md").addEventListener("click",()=>{let text="# "+plan.title+"\\n\\n"+plan.subtitle+"\\n";const clean=v=>String(v).replace(/\\r?\\n/g," ").replace(/\\|/g,"\\\\|");for(const s of plan.sections){text+="\\n## "+s.heading+"\\n";for(const p of s.paragraphs||[])text+="- "+p+"\\n";if(s.rows&&s.columns){text+="| "+s.columns.map(clean).join(" | ")+" |\\n| "+s.columns.map(()=>"---").join(" | ")+" |\\n";for(const row of s.rows)text+="| "+row.map(clean).join(" | ")+" |\\n";}}download(filename()+".md",text,"text/markdown");});
  render();})();
  </script></body></html>`;
}

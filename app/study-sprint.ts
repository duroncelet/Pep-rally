export type StudyCard = { question: string; answer: string };
export type StudyDeck = { title: string; cards: StudyCard[] };
export const MAX_CARDS = 100;
const clean = (s: string) => s.trim().replace(/\s+/g, " ");
const key = (s: string) => clean(s).toLowerCase();

export function parseStudyNotes(notes: string): { cards: StudyCard[]; skipped: number; duplicate: number } {
  const cards: StudyCard[] = [];
  const seen = new Set<string>();
  let skipped = 0, duplicate = 0;
  for (const raw of notes.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const divider = line.includes("\t") ? line.indexOf("\t") : line.includes("|") ? line.indexOf("|") : line.indexOf(": ");
    const question = clean(line.slice(0, divider)), answer = clean(line.slice(divider + 1));
    if (divider <= 0 || !question || !answer || question.length > 300 || answer.length > 600 || cards.length >= MAX_CARDS) { skipped++; continue; }
    if (seen.has(key(question))) { duplicate++; continue; }
    seen.add(key(question)); cards.push({ question, answer });
  }
  return { cards, skipped, duplicate };
}
export function validateStudyDeck(value:unknown):StudyDeck|null {
  if (!value || typeof value !== "object") return null;
  const d=value as StudyDeck;
  if(typeof d.title!=="string" || !d.title.trim() || d.title.length>100 || !Array.isArray(d.cards) || d.cards.length<1 || d.cards.length>MAX_CARDS) return null;
  const seen = new Set<string>();
  for(const c of d.cards){
    if(!c||typeof c.question!=="string"||typeof c.answer!=="string"||!c.question.trim()||!c.answer.trim()||c.question.length>300||c.answer.length>600||seen.has(key(c.question)))return null;
    seen.add(key(c.question));
  }
  return {title:clean(d.title),cards:d.cards.map(c=>({question:clean(c.question),answer:clean(c.answer)}))};
}
export function shuffle<T>(list:T[],rng:()=>number=Math.random):T[] {
  const result=[...list];
  for(let i=result.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(rng()*(i+1))));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
export function choiceOptions(card:StudyCard,cards:StudyCard[],rng:()=>number=Math.random):string[] {
  const answers = new Map<string,string>();
  for(const item of cards)if(key(item.answer)!==key(card.answer))answers.set(key(item.answer),item.answer);
  return shuffle([card.answer,...shuffle([...answers.values()],rng).slice(0,3)],rng);
}
export const EXAMPLES:Record<string,StudyDeck>={
  reasoning:{title:"Logical reasoning warm-up",cards:[
    {question:"Conclusion",answer:"The claim the argument is trying to establish."},
    {question:"Premise",answer:"A reason or piece of evidence offered in support of a conclusion."},
    {question:"Necessary condition",answer:"Something that must be true for another claim to hold."},
    {question:"Sufficient condition",answer:"Something that, if true, guarantees another claim."},
    {question:"Counterexample",answer:"A case that shows a general claim is not always true."},
    {question:"Correlation",answer:"An association that does not, by itself, establish causation."},
  ]},
  anatomy:{title:"Anatomy vocabulary warm-up",cards:[
    {question:"Distal",answer:"Farther from the point of attachment or origin."},
    {question:"Proximal",answer:"Closer to the point of attachment or origin."},
    {question:"Anterior",answer:"Toward the front of the body."},
    {question:"Posterior",answer:"Toward the back of the body."},
    {question:"Medial",answer:"Toward the body's midline."},
    {question:"Lateral",answer:"Away from the body's midline."},
  ]},
};
export function notesFor(deck:StudyDeck){return deck.cards.map(c=>c.question+" | "+c.answer).join("\n");}
export function portableStudyData(deck:StudyDeck){return JSON.stringify(deck).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029");}
export function portableStudyHtml(deck:StudyDeck){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>Study Sprint | Pep Rally</title><style>
  *{box-sizing:border-box}body{margin:0;background:#fff8e8;color:#17283e;font:18px system-ui,sans-serif}main{max-width:740px;margin:auto;padding:22px}h1,h2{font-family:Georgia,serif}h1{font-size:clamp(2rem,7vw,3.4rem);margin:.3em 0}small{letter-spacing:.15em;font-weight:800}.card{border:2px solid #17283e;border-radius:20px;background:white;padding:24px;box-shadow:5px 5px #17283e;margin:20px 0;min-height:180px}button{border:2px solid #17283e;border-radius:12px;background:#ffd66b;color:#17283e;padding:13px 17px;font:inherit;font-weight:700;margin:6px 8px 6px 0;cursor:pointer}button:hover{background:#ffbb9f}button:focus-visible{outline:3px solid #3367c1;outline-offset:2px}button:disabled{opacity:.5;cursor:default}.options{display:grid;gap:8px}progress{width:100%;height:20px}p{line-height:1.5;overflow-wrap:anywhere}.answer{border-top:2px dashed #17283e;padding-top:10px}.muted{font-size:.85em;color:#3d4651}
  </style></head><body><main><small>PEP RALLY · STUDY SPRINT</small><h1 id="title"></h1><p class="muted">Your offline study game. No network, account or installation required. Review your notes against your course materials.</p><div><button id="flash">Flashcards</button><button id="quiz">Quiz game</button><button id="retry" disabled>Replay missed cards</button></div><p id="score" role="status"></p><progress id="progress" value="0" max="1" aria-label="Round progress"></progress><section class="card" aria-live="polite"><h2 id="question"></h2><div class="options" id="choices"></div><p id="answer" class="answer" hidden></p><div id="actions"></div></section><p class="muted">This is your own study deck, not an official exam or a prediction of your score. Progress is for this open session.</p></main>
  <script type="application/json" id="deck">${portableStudyData(deck)}</script><script>
  (()=>{const d=JSON.parse(document.getElementById('deck').textContent);const el=id=>document.getElementById(id);let mode='flash',queue=[],i=0,correct=0,missed=[],streak=0,ended=false;const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};function button(parent,label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;parent.append(b);return b}function start(m,cards=d.cards){mode=m;queue=shuffle(cards);i=correct=streak=0;missed=[];ended=false;render()}function grade(ok){if(ok){correct++;streak++}else{missed.push(queue[i]);streak=0}i++;render()}function render(){el('title').textContent=d.title;el('choices').replaceChildren();el('actions').replaceChildren();el('answer').hidden=true;el('progress').max=queue.length||1;el('progress').value=i;el('score').textContent=correct+' correct · '+streak+' streak · '+i+' of '+queue.length+' finished';el('retry').disabled=!(i>=queue.length&&missed.length);if(i>=queue.length){ended=true;el('question').textContent='Round complete! '+correct+' / '+queue.length;button(el('actions'),'Play again',()=>start(mode));return}const c=queue[i];el('question').textContent=c.question;const other=[...new Map(d.cards.filter(x=>x.answer.toLowerCase()!==c.answer.toLowerCase()).map(x=>[x.answer.toLowerCase(),x.answer])).values()];if(mode==='quiz'&&other.length>=2){const options=shuffle([c.answer,...shuffle(other).slice(0,3)]);options.forEach(a=>button(el('choices'),a,()=>{el('choices').replaceChildren();el('answer').hidden=false;el('answer').textContent=(a===c.answer?'Correct! ':'Not quite. Correct answer: ')+c.answer;button(el('actions'),'Next card',()=>grade(a===c.answer))}))}else{button(el('actions'),'Reveal answer',()=>{el('answer').hidden=false;el('answer').textContent=c.answer;el('actions').replaceChildren();button(el('actions'),'Got it',()=>grade(true));button(el('actions'),'Study again',()=>grade(false))})}}el('flash').onclick=()=>start('flash');el('quiz').onclick=()=>start('quiz');el('retry').onclick=()=>{if(ended&&missed.length)start(mode,missed)};start('flash');})();
  </script></body></html>`;
}

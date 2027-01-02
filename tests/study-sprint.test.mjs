import test from 'node:test';
import assert from 'node:assert/strict';
import {parseStudyNotes,validateStudyDeck,choiceOptions,EXAMPLES,MAX_CARDS,portableStudyData,portableStudyHtml} from '../app/study-sprint.ts';
import {createStudyDeckPost} from '../app/api/study-deck/route.ts';
import {findConcept} from '../app/catalog.ts';
test('accepts common term/answer formats, flags duplicate and unsupported notes',()=>{
 const p=parseStudyNotes('Premise | Evidence\nConclusion: Claim\nQualifier\tLimitation\nPREMISE | duplicate\nNo divider\nEmpty | ');
 assert.deepEqual(p.cards,[{question:'Premise',answer:'Evidence'},{question:'Conclusion',answer:'Claim'},{question:'Qualifier',answer:'Limitation'}]);assert.equal(p.duplicate,1);assert.equal(p.skipped,2);
 assert.equal(parseStudyNotes(Array.from({length:120},(_,i)=>`Question ${i} | Answer ${i}`).join('\n')).cards.length,MAX_CARDS);
});
test('options contain each unique answer once, correct answer always included',()=>{
 const c={question:'A',answer:'one'};const cards=[c,{question:'B',answer:'two'},{question:'C',answer:'TWO'},{question:'D',answer:'three'},{question:'E',answer:'ONE'},{question:'F',answer:'four'}];
 for(let i=0;i<20;i++){const opts=choiceOptions(c,cards);assert.equal(opts.length,4);assert.equal(new Set(opts.map(s=>s.toLowerCase())).size,4);assert.ok(opts.includes(c.answer));}
 assert.deepEqual(choiceOptions(c,[c]),['one']);
});
test('portable game safely embeds hostile input, works offline and supports both modes and missed retry',()=>{
 const deck={title:'<script>alert(1)</script>',cards:[{question:'</script><img src=x onerror=alert(1)>',answer:'a&b'}]};assert.deepEqual(JSON.parse(portableStudyData(deck)),deck);assert.doesNotMatch(portableStudyData(deck),/<\/script>/);
 const html=portableStudyHtml(deck);assert.match(html,/Flashcards/);assert.match(html,/Quiz game/);assert.match(html,/Replay missed cards/);assert.match(html,/default-src 'none'/);
 assert.equal((html.match(/<script>/g)||[]).length,1);const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new Function(js));
});
test('validation rejects duplicate questions, oversized and empty cards, strips unexpected fields',()=>{
 assert.equal(validateStudyDeck({title:'t',cards:[{question:'a',answer:''}]}),null);
 assert.equal(validateStudyDeck({title:'t',cards:[{question:'a',answer:'yes'},{question:'A',answer:'no'}]}),null);
 assert.equal(validateStudyDeck({title:'t',cards:[{question:'x'.repeat(301),answer:'a'}]}),null);
 assert.deepEqual(validateStudyDeck({title:'t',cards:[{question:' q ',answer:'a',extra:'private'}]}),{title:'t',cards:[{question:'q',answer:'a'}]});
});
test('download checks purchase server-side and returns portable file only for an unlocked buyer',async()=>{
 const req=()=>new Request('https://peprally.fun/api/study-deck',{method:'POST',headers:{origin:'https://peprally.fun'},body:JSON.stringify(EXAMPLES.reasoning)});
 let response=await createStudyDeckPost(async()=>({signedIn:false,unlocked:false}))(req());assert.equal(response.status,401);
 response=await createStudyDeckPost(async()=>({signedIn:true,unlocked:false}))(req());assert.equal(response.status,403);
 response=await createStudyDeckPost(async(slug)=>{assert.equal(slug,'study-sprint');return {signedIn:true,unlocked:true}})(req());assert.equal(response.status,200);assert.match(response.headers.get('content-disposition'),/study-sprint.html/);assert.match(response.headers.get('cache-control'),/no-store/);assert.match(await response.text(),/Logical reasoning warm-up/);
 assert.equal(findConcept('study-sprint').priceCents,1000);
});
test('offline game runs a real flash round, missed replay and quiz without network',()=>{
 const ids=['deck','title','flash','quiz','retry','score','progress','question','choices','answer','actions'];
 class Element{
  constructor(){this.children=[];this.textContent='';this.hidden=false;this.disabled=false;this.onclick=null;}
  append(el){this.children.push(el)}
  replaceChildren(){this.children=[]}
  click(){if(!this.disabled)this.onclick?.()}
 }
 const nodes=Object.fromEntries(ids.map(i=>[i,new Element()]));
 const doc={getElementById:id=>nodes[id],createElement:()=>new Element()};
 const deck={title:'Practice',cards:[{question:'One?',answer:'1'},{question:'Two?',answer:'2'},{question:'Three?',answer:'3'}]};
 nodes.deck.textContent=JSON.stringify(deck);
 const script=portableStudyHtml(deck).match(/<script>([\s\S]*?)<\/script>/)[1];
 new Function('document',script)(doc);
 assert.equal(nodes.title.textContent,'Practice');
 for(let i=0;i<3;i++){nodes.actions.children[0].click();assert.ok(!nodes.answer.hidden);nodes.actions.children[i===0?1:0].click()}
 assert.match(nodes.question.textContent,/2 \/ 3/);assert.equal(nodes.retry.disabled,false);
 nodes.retry.click();assert.equal(nodes.progress.max,1);
 nodes.actions.children[0].click();nodes.actions.children[0].click();assert.match(nodes.question.textContent,/1 \/ 1/);
 nodes.quiz.click();assert.equal(nodes.choices.children.length,3);const expected=deck.cards.find(c=>c.question===nodes.question.textContent).answer;nodes.choices.children.find(c=>c.textContent===expected).click();assert.match(nodes.answer.textContent,/Correct!/);nodes.actions.children[0].click();assert.match(nodes.score.textContent,/1 correct/);
});

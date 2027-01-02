import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { portableTripHtml } from '../app/rally/bachelorette/portable-trip.ts';

// Tiny DOM harness drives the real exported script, including event handlers,
// without downloading a browser or relying on a network.
class Element {
  constructor(tag) {this.tag=tag;this.children=[];this.attributes={};this.listeners={};this.textContent='';this.style={};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=[...nodes];}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(key,fn){this.listeners[key]=fn;}
  fire(key){this.listeners[key]?.();}
  all(){return [this,...this.children.flatMap(n=>n.all())];}
  content(){return [this.textContent,...this.children.map(c=>c.content())].join(' ');}
}
const doc={title:'Maya’s trip',subtitle:'Austin · July',sections:[
  {heading:'The weekend',columns:['Day','Time','Plan','Est. each (USD)','Status'],rows:[['Day 1','7 PM','Dinner','$40','Idea'],['Day 2','11 AM','Barton Springs','$10','Booked']]},
  {heading:'Check or book',columns:['Idea','Booking or search link'],rows:[['Barton Springs','https://www.austintexas.gov/'],['Unsafe','javascript:alert(1)']]},
  {heading:'Packing',paragraphs:['☐ Sunscreen','☑ Phone charger']},
  {heading:'Group planning budget',paragraphs:['$450 each, target only.']}
]};

test('standalone HQ opens in a guest-friendly view; packing, edit and print work offline',()=>{
  const html=portableTripHtml(doc);
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const data=html.match(/<script type="application\/json" id="trip-data">([\s\S]*?)<\/script>/)[1];
  const ids=new Map(['trip-data','editor','status','trip-title','trip-subtitle','guest-view','edit-view','print-trip','download-html','download-md'].map(id=>[id,new Element(id)]));
  ids.get('trip-data').textContent=data;
  let printed=false;
  const document={getElementById:id=>ids.get(id),createElement:tag=>new Element(tag)};
  runInNewContext(script,{document,URL,window:{print:()=>printed=true}});
  const editor=ids.get('editor');
  assert.equal(ids.get('trip-title').textContent,doc.title);
  assert.match(editor.content(),/Day 1.*Dinner.*Day 2.*Barton Springs/);
  assert.match(editor.content(),/1 of 2 packed/);
  assert.ok(editor.all().some(e=>e.tag==='a'&&e.href==='https://www.austintexas.gov/'));
  assert.ok(!editor.all().some(e=>e.tag==='a'&&e.href?.startsWith('javascript:')));
  const checkbox=editor.all().find(e=>e.type==='checkbox'&&!e.checked);
  checkbox.checked=true;checkbox.fire('change');
  assert.match(editor.content(),/2 of 2 packed/);
  ids.get('edit-view').fire('click');
  const name=editor.all().find(e=>e.tag==='input'&&e.value===doc.title);
  assert.ok(name);name.value='Maya’s updated trip';name.fire('input');
  assert.equal(ids.get('trip-title').textContent,'Maya’s updated trip');
  ids.get('guest-view').fire('click');
  assert.match(editor.content(),/2 of 2 packed/);
  ids.get('print-trip').fire('click');assert.equal(printed,true);
  assert.equal(ids.get('guest-view').attributes['aria-pressed'],'true');
  assert.equal(ids.get('edit-view').attributes['aria-pressed'],'false');
});

"use client";

import {useEffect,useMemo,useState} from "react";
import {choiceOptions,EXAMPLES,notesFor,parseStudyNotes,shuffle,validateStudyDeck,type StudyCard,type StudyDeck} from "../../study-sprint";
import "./study.css";

type Mode="flash"|"quiz";
type Round={mode:Mode;queue:StudyCard[];index:number;correct:number;streak:number;missed:StudyCard[];start:number;end:number|null;options:string[];answer:string|null;revealed:boolean};
function roundFor(mode:Mode,cards:StudyCard[],all:StudyCard[]):Round{
  const queue=shuffle(cards);
  return {mode,queue,index:0,correct:0,streak:0,missed:[],start:Date.now(),end:null,options:queue[0]?choiceOptions(queue[0],all):[],answer:null,revealed:false};
}
const timeLabel=(ms:number)=>{const sec=Math.max(0,Math.floor(ms/1000));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")};
export default function StudySprint(){
  const [title,setTitle]=useState("");
  const [notes,setNotes]=useState("");
  const [deck,setDeck]=useState<StudyDeck|null>(null);
  const [round,setRound]=useState<Round|null>(null);
  const [tick,setTick]=useState(0);
  const [unlocked,setUnlocked]=useState(false);
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const parsed=useMemo(()=>parseStudyNotes(notes),[notes]);
  useEffect(()=>{try{const raw=sessionStorage.getItem("pep-study-checkout");if(raw){sessionStorage.removeItem("pep-study-checkout");const v=JSON.parse(raw);if(Date.now()-v.time<3600000){const d=validateStudyDeck(v.deck);if(d){setTitle(d.title);setNotes(notesFor(d));setDeck(d);setRound(roundFor("flash",d.cards,d.cards));setTick(Date.now());}}}}catch{};fetch("/api/rally-access?slug=study-sprint").then(r=>r.ok?r.json():null).then(d=>setUnlocked(d?.unlocked===true)).catch(()=>{});},[]);
  useEffect(()=>{if(!round||round.end)return;const id=setInterval(()=>setTick(Date.now()),1000);return()=>clearInterval(id);},[round?.start,round?.end]);
  function begin(mode:Mode,cards?:StudyCard[]){
    if(!deck)return;
    setRound(roundFor(mode,cards??deck.cards,deck.cards));setTick(Date.now());setStatus("");
  }
  function loadExample(name:string){
    const sample=EXAMPLES[name];setTitle(sample.title);setNotes(notesFor(sample));
    setDeck(null);setRound(null);setStatus("Example loaded. Edit any of the cards before you play.");
  }
  function createDeck(){
    const next=validateStudyDeck({title:title.trim()||"My study deck",cards:parsed.cards});if(!next)return;
    setDeck(next);setRound(roundFor("flash",next.cards,next.cards));setTick(Date.now());setStatus("");
  }
  function grade(ok:boolean){
    setRound(r=>{
      if(!r||r.end||!deck)return r;
      const c=r.queue[r.index],index=r.index+1;
      return {...r,index,correct:r.correct+(ok?1:0),streak:ok?r.streak+1:0,missed:ok?r.missed:[...r.missed,c],end:index===r.queue.length?Date.now():null,options:r.queue[index]?choiceOptions(r.queue[index],deck.cards):[],answer:null,revealed:false};
    });
  }
  function purchaseOptions(){if(deck){try{sessionStorage.setItem("pep-study-checkout",JSON.stringify({time:Date.now(),deck}))}catch{setStatus("Your browser could not keep the deck during checkout. Open the listing in another tab.");return}}location.href="/discover/study-sprint";}
  async function download(){
    if(!deck||busy)return;setBusy(true);setStatus("Preparing your game…");
    try{
      const r=await fetch("/api/study-deck",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(deck)});
      if(!r.ok){const d=await r.json();setStatus(d.error||"Download failed. Your deck is still here.");return}
      const url=URL.createObjectURL(await r.blob()),a=document.createElement("a");a.href=url;a.download="study-sprint.html";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("Game downloaded. Open the HTML file in a browser to play offline.");
    }catch{setStatus("Download interrupted. Your deck is still here.");}finally{setBusy(false)}
  }
  const current=round?.queue[round.index],finished=Boolean(round?.end);
  const edited=Boolean(deck&&(deck.title!==(title.trim()||"My study deck")||JSON.stringify(deck.cards)!==JSON.stringify(parsed.cards)));
  const isQuiz=round?.mode==="quiz"&&round.options.length>=3;
  return <main className="study-sprint">
    <nav><a className="brand" href="/"><span className="brand-mark">P</span>Pep Rally</a><a href="/discover/study-sprint">What’s included</a></nav>
    <header className="study-hero"><div><small>THE STUDY SPRINT · FREE PREVIEW</small><h1>Less cramming.<br/><em>More remembering.</em></h1><p>Turn your own notes into flashcards and a quick quiz game. See what you know, then replay the questions you missed.</p></div><div className="study-hero-card"><span>QUICK ROUND</span><strong>6 / 6</strong><p>Know it? Prove it.</p><span>✦ 4-card streak</span><small>Illustrative score</small></div></header>
    <div className="study-grid">
      <section className="study-editor">
        <small>01 · BUILD YOUR DECK</small><h2>What are you studying?</h2>
        <p>Use notes you trust. Try an original example, or paste your own question and answer pairs.</p>
        <div className="study-samples"><button type="button" onClick={()=>loadExample("reasoning")}>LSAT reasoning warm-up</button><button type="button" onClick={()=>loadExample("anatomy")}>Nursing anatomy warm-up</button></div>
        <label>Deck name<input maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Biology midterm"/></label>
        <label>Question and answer pairs<textarea value={notes} maxLength={95000} rows={10} onChange={e=>setNotes(e.target.value)} placeholder={"What is a premise? | Evidence offered in support of a claim.\nWhat is a counterexample? | A case that disproves a general claim."}/></label>
        <p className="study-help">Put one pair on each line, separated by |, a tab, or a colon and a space. Use your own notes. These aren’t official exam questions. Leave out patient names and confidential details.</p>
        <p role="status" className="study-count">{parsed.cards.length} card{parsed.cards.length===1?"":"s"} ready{parsed.skipped? ` · ${parsed.skipped} line(s) skipped: check format, length or 100-card limit`:""}{parsed.duplicate?` · ${parsed.duplicate} repeated question(s) skipped`:""}</p>
        <button className="study-primary" disabled={!parsed.cards.length} onClick={createDeck}>{deck?"Update deck & restart":"Start studying"} →</button>
        {edited&&<p role="status">Notes changed. Update the deck when you're ready; your current round is unchanged.</p>}
      </section>
      <section className="study-play">
        <small>02 · PLAY A ROUND</small><h2>{deck?.title??"Your game goes here"}</h2>
        {!deck||!round?<div className="study-blank"><strong>🃏</strong><p>Add your cards or try a sample deck to get going.</p></div>:<>
          <div className="study-mode"><button aria-pressed={round.mode==="flash"} onClick={()=>begin("flash")}>Flashcards</button><button aria-pressed={round.mode==="quiz"} onClick={()=>begin("quiz")}>Quiz game</button></div>
          <div className="study-score" role="status"><div><span>Correct</span><b>{round.correct}/{round.queue.length}</b></div><div><span>Streak</span><b>{round.streak}</b></div><div><span>Time</span><b>{timeLabel((round.end??tick)-round.start)}</b></div></div>
          <progress max={round.queue.length} value={round.index} aria-label="Round progress"/><p className="study-help">{round.index} of {round.queue.length} finished</p>
          <article className="study-card" aria-live="polite">
            {finished?<><span className="study-card-tag">ROUND COMPLETE</span><h3>{round.correct===round.queue.length?"You got them all!":"Look at that progress."}</h3><p>{round.correct} correct out of {round.queue.length}. {round.missed.length?`Replay ${round.missed.length} missed card${round.missed.length===1?"":"s"} and give yourself another shot.`:"Ready for another round?"}</p><button className="study-primary" onClick={()=>begin(round.mode)}>Play again</button>{round.missed.length>0&&<button onClick={()=>begin(round.mode,round.missed)}>Replay missed cards</button>}</>:current&&<>
              <span className="study-card-tag">CARD {round.index+1} OF {round.queue.length}</span><h3>{current.question}</h3>
              {isQuiz?<>{round.answer===null?<div className="study-options">{round.options.map(a=><button key={a} onClick={()=>setRound(r=>r?{...r,answer:a}:r)}>{a}</button>)}</div>:<div className="study-reveal"><b>{round.answer===current.answer?"That’s right!":"Not quite. Here’s the answer."}</b><p>{current.answer}</p><button className="study-primary" onClick={()=>grade(round.answer===current.answer)}>Next card →</button></div>}</>:<>{round.mode==="quiz"&&<p className="study-help">Not enough different answers for a quiz question yet. Try this as a flashcard.</p>}{!round.revealed?<button className="study-primary" onClick={()=>setRound(r=>r?{...r,revealed:true}:r)}>Flip the card</button>:<div className="study-reveal"><p>{current.answer}</p><button className="study-primary" onClick={()=>grade(true)}>Got it</button><button onClick={()=>grade(false)}>Study again</button></div>}</>}
            </>}
          </article>
        </>}
        <p className="study-help">Double-check the cards against your class notes. This isn’t an official practice test.</p>
      </section>
    </div>
    <section className="study-keep"><div><small>03 · KEEP YOUR GAME</small><h2>Make it yours. Take it anywhere.</h2><p>Download your deck as a single HTML mini-app with both play modes and missed-card replay. Open it offline, or bring the file to your own web editor. Your notes stay on this device until you request a download.</p></div><div>{unlocked?<button className="study-primary" disabled={!deck||busy} onClick={download}>{busy?"Preparing…":"Download my game"}</button>:<><b>$10 one-time · planned</b><p>Play as much as you like. When checkout is available, buy once to keep your game.</p><button disabled={!deck} onClick={purchaseOptions}>See purchase options →</button></>}<p role="status">{status}</p></div></section>
  </main>
}

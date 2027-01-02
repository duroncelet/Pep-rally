"use client";

import { useEffect, useMemo, useState } from "react";
import { rallyConcepts } from "./catalog";
import { originals } from "./originals";
import { matchesRally } from "./market-search";
import { formatPrice } from "./format-price";
import WaitlistForm from "./WaitlistForm";
import { AccountAction } from "./AccountNavigation";

type Review = { id: string; reviewerName: string; rating: number; body: string };
type Stat = { runs: number; reviewCount: number; averageRating: number | null; reviews: Review[] };
type CommunityListing = { id: string; name: string; creatorName: string; outcome: string; proof: string; accessModel: "free" | "paid"; priceCents: number; sourceUrl: string | null };

export default function Home() {
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [listings, setListings] = useState<CommunityListing[]>([]);
  const [marketStatus, setMarketStatus] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const categories = useMemo(() => ["All", ...new Set([...rallyConcepts.map((item) => item.category), "Garden", "Community"])], []);
  const visibleRallies = rallyConcepts.filter(r=>matchesRally({title:r.title,category:r.category,keywords:r.forWhom+" "+r.promise},search,category));
  const visibleOriginals = originals.filter(r=>matchesRally({title:r.title,category:r.slug==="garden-planner"?"Garden":"Plan",keywords:r.blurb+" "+r.included.join(" ")},search,category));
  const visibleListings = listings.filter(r=>matchesRally({title:r.name,category:"Community",keywords:r.creatorName+" "+r.outcome},search,category));
  const resultCount=visibleOriginals.length+visibleListings.length+visibleRallies.length;
  const filtering=Boolean(search.trim()||category!=="All");
  const clearFilters=()=>{setSearch("");setCategory("All");};

  useEffect(() => {
    fetch("/api/marketplace").then((response) => response.ok ? response.json() : null).then((data) => { if (data) { setStats(data.stats ?? {}); setListings(data.listings ?? []); } else setMarketStatus("Community listings and reviews could not load. The free apps are still available."); }).catch(()=>setMarketStatus("Community listings and reviews could not load. Refresh to retry."));
  }, []);

  return <main className="consumer-home">
    <nav className="store-nav"><a href="#top" className="brand"><span className="brand-mark">P</span>Pep Rally</a><div className="nav-links"><a href="#marketplace">Explore Rallies</a><a href="#free">Try free</a><a href="#creators">For creators</a><a href="#faq">FAQ</a></div><div className="store-nav-actions"><AccountAction showSignup/><a className="nav-button center-link" href="/library">My Rallies</a></div></nav>

    <section className="shop-hero" id="top"><div className="shop-hero-copy"><span className="eyebrow">THE MARKETPLACE FOR EVERYDAY MINI-APPS</span><h1>Small apps.<br/><em>Real outcomes.</em></h1><p>Pick a small job you need to get done. Answer a few questions, then leave with a plan, worksheet or mini-site you can edit, download and share.</p><div><a className="primary" href="#free" onClick={clearFilters}>Try a free Rally</a><a className="secondary" href="#more-rallies" onClick={clearFilters}>See what you can make →</a></div><p className="home-free-note">Free planners: no account needed to start or download. Sign in to save and share a link.</p></div><div className="shop-hero-images home-outcome-examples" aria-label="Two free examples of small outcomes"><a href="/bachelorette"><img src="/rallies/bachelorette-pool.jpg" alt="Friends enjoying a sunny weekend together"/><div><small>PLAN A WEEKEND · FREE</small><b>A bachelorette itinerary</b><span>Get the group on one page →</span></div></a><a href="/rally/garden"><img src="/rallies/lush-garden.jpg" alt="A lush planted garden"/><div><small>GROW SOMETHING · FREE</small><b>A garden plan</b><span>Know what to plant and when →</span></div></a></div></section>



    <section className="home-how" aria-label="How Pep Rally works"><div><b>1</b><span><strong>Choose a Rally</strong><small>Find something on your list.</small></span></div><div><b>2</b><span><strong>Make it yours</strong><small>Add your details.</small></span></div><div><b>3</b><span><strong>Keep the result</strong><small>Download it or share it.</small></span></div></section>
    <section className="storefront" id="marketplace"><div className="discovery-tools"><label><span>Search for a project</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try garden, bachelorette, nursing, pricing…"/></label><div>{categories.map((item) => <button className={category === item ? "active" : ""} aria-pressed={category===item} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div></div>{filtering&&<p className="market-result-count" role="status" aria-live="polite">{resultCount} {resultCount===1?"Rally":"Rallies"} found <button onClick={clearFilters}>Clear filters</button></p>}{!resultCount&&<div className="no-ideas"><b>No exact match yet.</b><p>Try a different search or category.</p><button onClick={clearFilters}>Show all Rallies</button></div>}<div id="free"/>{visibleOriginals.length>0&&<><header><small>FREE · READY TO USE</small><h2>Start with something free.</h2><p>Make a plan you can use and download. No account needed. These are two examples of what a Rally can do.</p></header><div className="product-grid">{visibleOriginals.map((product) => { const stat = stats[product.slug]; return <article className={`product-card ${product.color}`} key={product.slug}><div className="product-photo"><img src={product.image} alt=""/><span>{product.price}</span></div><div className="product-copy"><small>{product.eyebrow}</small><h3>{product.title}</h3><p>{product.blurb}</p>{stat&&stat.reviewCount>0&&stat.averageRating!==null&&<div className="product-stats">{stat.runs>=10&&<span>{stat.runs} saved plans</span>}<span>★ {stat.averageRating.toFixed(1)} from {stat.reviewCount} {stat.reviewCount===1?"review":"reviews"}</span></div>}<a className="primary full center-link" href={product.appHref}>{product.slug==="bachelorette-blueprint"?"Plan my bachelorette":"Plan my garden"} →</a><a href={product.slug==="bachelorette-blueprint"?"/s/sample-bachelorette-blueprint":"/s/sample-garden-planner"}>{product.slug==="bachelorette-blueprint"?"See a finished Trip HQ":"See a sample garden plan"}</a><a className="product-details-link" href={`/shop/${product.slug}`}>What's included</a></div></article>; })}</div></>}</section>

    <section className="community-marketplace" id="more-rallies">{(visibleListings.length>0||visibleRallies.length>0)&&<header><div><small>EXPLORE THE MARKETPLACE</small><h2>What’s on your list?</h2><p>Try a preview first. If a Rally is for sale, its listing tells you what you’ll get.</p></div></header>}{visibleListings.length > 0 && <><div className="ready-divider"><span>FROM PEP RALLY CREATORS</span><p>Explore apps shared by the community.</p></div><div className="community-grid">{visibleListings.map((listing, index) => <article key={listing.id} className={`community-card tone-${index % 4}`}><div className="community-card-top"><span>Made by {listing.creatorName}</span><b>{listing.accessModel === "free" ? "Free" : formatPrice(listing.priceCents)}</b></div><div className="community-icon">{listing.name.slice(0, 1).toUpperCase()}</div><h3>{listing.name}</h3><p>{listing.outcome}</p><small>{listing.proof}</small>{listing.accessModel === "free" && listing.sourceUrl ? <a className="primary center-link" href={listing.sourceUrl} target="_blank" rel="noreferrer">Open free Rally →</a> : <span>Paid access coming later</span>}<p>Hosted and supported by the creator.</p><a href={`/support?rally=${encodeURIComponent(listing.name)}`}>Report a problem</a></article>)}</div></>}{visibleRallies.length>0&&<><div className="ready-divider"><span>PREVIEWS TO EXPLORE</span><p>Try a preview. Each listing explains what’s included.</p></div><div className="idea-grid">{visibleRallies.map((rally) => <a href={`/discover/${rally.slug}`} className={`idea-card idea-${rally.accent}`} key={rally.slug}><div><span>{rally.monogram}</span><small>{rally.category} · Free preview</small></div><h3>{rally.title}</h3><p>{rally.promise}</p><b>Try preview →</b></a>)}</div></>}{marketStatus && <p className="market-status">{marketStatus}</p>}<WaitlistForm audience="buyer" /></section>


    <section className="creator-path" id="creators">
      <div>
        <small>FOR PEOPLE WHO MAKE THINGS</small>
        <h2>Made something that makes life easier?<br/><em>Share it as a Rally.</em></h2>
        <p>Already made an app in ChatGPT, Replit or Lovable? Bring the link. We’ll show it in the marketplace for free.</p>
        <a className="primary center-link" href="/build">List your app →</a>
        <WaitlistForm audience="creator" />
      </div>
    </section>

    <section className="consumer-faq" id="faq"><header><small>PEP RALLY FAQ</small><h2>FAQ</h2></header><div><details><summary>What exactly is Pep Rally?</summary><p>Pep Rally is a place to find small, working apps for everyday jobs: planning a weekend, organizing a garden, pricing what you sell. Each one was made by someone who solved that problem for themselves. Try one for something on your list, or publish a free listing for a tool you made.</p></details><details><summary>What do I get when I pay?</summary><p>The free planners include a plan you can keep and edit. For a paid Rally, the listing tells you what you get before you buy. There’s no subscription for a one-time purchase.</p></details><details><summary>Can I try a Rally first?</summary><p>Yes. Free Rallies and paid previews open without sign-in. Free examples include downloads without sign-in. Sign in to save progress across devices.</p></details><details><summary>How do creators make money?</summary><p>You can publish a free working app today. Paid selling is not available yet; fees and payout terms will be shown before you enable it.</p></details><details><summary>Do I have to build it inside Pep Rally?</summary><p>No. Link a working mini-app to publish a free listing. You can also save a build brief or upload a project for review; these paths do not automatically build or host an app.</p></details><details><summary>Why do I sign in?</summary><p>Sign in to keep your Rallies and return to saved progress. You do not need an account to try the free examples or download their plans.</p></details></div></section>

    <footer className="consumer-footer"><a href="#top" className="brand"><span className="brand-mark">P</span>Pep Rally</a><p>Working apps, made by people who know the problem.</p><div><a href="#marketplace">Explore Rallies</a><a href="#creators">For creators</a><a href="/policies">Trust + policies</a><a href="/support">Support</a></div><span>Open. Finish. Keep.</span></footer>
  </main>;
}

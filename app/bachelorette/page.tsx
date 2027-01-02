import type { Metadata } from "next";
import WaitlistForm from "../WaitlistForm";
import "./launch.css";

export const metadata: Metadata = {
  title: "Free Bachelorette Weekend Planner | Pep Rally",
  description: "Plan a bachelorette weekend your group can agree on. Build an itinerary, estimate the cost per person, and download a free PDF.",
  alternates: { canonical: "/bachelorette" },
  openGraph: {
    title: "Plan a bachelorette weekend your group can agree on",
    description: "Make an itinerary and see an estimated cost per person before anyone books.",
    images: ["/rallies/bachelorette-pool.jpg"],
  },
};

export default function BacheloretteLaunchPage() {
  return (
    <main className="consumer-home bach-launch">
      <nav className="store-nav" aria-label="Pep Rally">
        <a href="/" className="brand"><span className="brand-mark">P</span>Pep Rally</a>
        <a className="nav-button center-link" href="/sign-in">Sign in</a>
      </nav>
      <section className="shop-hero bach-launch-hero">
        <div className="shop-hero-copy">
          <span className="eyebrow">THE BACHELORETTE BLUEPRINT</span>
          <h1>Plan the bachelorette. <em>Enjoy the weekend.</em></h1>
          <p>Tell us where you're going, what she loves and what everyone's comfortable spending. We'll suggest places to stay, eat and go out. Put it all together, split the bills and send everyone one link.</p>
          <div><a className="primary center-link" href="/rally/bachelorette">Plan your weekend</a></div>
          <p className="bach-launch-note">It’s free. No account needed to start or download your plan. Sign in when you’re ready to save and share it.</p>
        </div>
        <article className="trip-card bach-launch-example" aria-label="Example weekend estimate">
          <small>EXAMPLE · PALM SPRINGS · 6 PEOPLE</small>
          <h2>A poolside weekend</h2>
          <p>Friday check-in, Saturday pool time and dinner, Sunday brunch.</p>
          <dl>
            <div><dt>Stay, 2 nights</dt><dd>$200 / person</dd></div>
            <div><dt>Dinner and brunch</dt><dd>$95 / person</dd></div>
            <div><dt>Activities</dt><dd>$65 / person</dd></div>
            <div className="bach-launch-total"><dt>Estimated total</dt><dd>$360 / person</dd></div>
          </dl>
          <p>Illustrative numbers, not live prices. Travel isn’t included.</p>
        </article>
      </section>
      <section className="bach-launch-updates" aria-label="Optional updates">
        <WaitlistForm audience="buyer" source="bachelorette-launch" />
      </section>
      <footer className="consumer-footer">
        <a href="/" className="brand"><span className="brand-mark">P</span>Pep Rally</a>
        <div><a href="/rally/garden">Garden Planner</a><a href="/policies">Trust + policies</a><a href="/support">Support</a></div>
      </footer>
    </main>
  );
}

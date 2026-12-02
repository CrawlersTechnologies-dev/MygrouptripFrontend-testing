import SectionHeader from "./SectionHeader";
import "../../MyGroupTrip.css";

export default function HowItWorks() {
  const steps = [
    { num: '1', title: 'Create Room', desc: 'Create a trip room in seconds with your trip name and destination.' },
    { num: '2', title: 'Share Link', desc: 'Share the invite link with your group via any messaging app.' },
    { num: '3', title: 'Friends Join', desc: 'Everyone joins with just their name — no account needed.' },
    { num: '4', title: 'Track & Chat Live', desc: 'See live map + send updates in the trip conversation.' },
  ];
  return (
    <section className="section" id="how-it-works">
      <SectionHeader label="How It Works" title="Get your group on the same map in seconds" desc="No downloads, no signups, no friction. Just create, share, and go." />
      <div className="steps-container">
        <div className="steps-line"></div>
        {steps.map((s, i) => (
          <div className="step-card animate-on-scroll" key={i}>
            <div className="step-number">{s.num}</div>
            <h3 className="heading-h4">{s.title}</h3>
            <p className="body text-muted-foreground">{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
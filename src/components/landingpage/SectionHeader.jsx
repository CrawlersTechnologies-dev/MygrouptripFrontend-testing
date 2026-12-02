
export default function SectionHeader({ label, title, desc }) {
  return (
    <div className="text-center max-w-3xl mx-auto mb-10 space-y-2">
      {label && <div className="caption font-bold uppercase tracking-wider text-primary">{label}</div>}
      <h2 className="heading-h2">{title}</h2>
      {desc && <p className="subtitle">{desc}</p>}
    </div>
  );
}
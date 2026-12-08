const ITEMS = ["Caneca com nome", "Retrato do pet", "Caneca mágica", "Casal", "Estampa 360°", "Presente de última hora", "Brinde pra empresa", "Chá revelação"];

export default function Marquee({ variant = "pink", reverse = false }: { variant?: "pink" | "cobalt"; reverse?: boolean }) {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className={`marquee marquee--${variant}`} data-reverse={reverse || undefined} aria-hidden>
      <div className="marquee__track">
        {row.map((t, i) => (
          <span key={i}>
            {t}
            <i>✦</i>
          </span>
        ))}
      </div>
    </div>
  );
}

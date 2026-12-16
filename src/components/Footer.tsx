import { SITE, whatsappLink } from "@/lib/site";
import { Smiley, Sparkle } from "./Doodles";

export default function Footer() {
  return (
    <footer className="end">
      <div className="end__cta">
        <Sparkle className="end__spark" />
        <h2 className="end__big">BORA?</h2>
        <p>Chama no WhatsApp e conta a ideia. A gente responde rapidinho.</p>
        <a className="btn btn--cream btn--lg" href={whatsappLink("Oi! Quero fazer uma caneca personalizada.")} target="_blank" rel="noreferrer">
          Chamar no WhatsApp
        </a>
        <a className="end__insta" href={SITE.instagram} target="_blank" rel="noreferrer">
          Veja mais artes no Instagram <b>{SITE.instagramUser}</b>
        </a>
        <Smiley className="end__smile" />
      </div>
      <div className="end__bar">
        <span>© {new Date().getFullYear()} {SITE.name}</span>
        <a href={SITE.instagram} target="_blank" rel="noreferrer">
          Instagram {SITE.instagramUser}
        </a>
        <span>feito com café ☕</span>
      </div>
    </footer>
  );
}

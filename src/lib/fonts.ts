import {
  Bagel_Fat_One,
  Bebas_Neue,
  Bricolage_Grotesque,
  Caveat,
  Fredoka,
  Great_Vibes,
  JetBrains_Mono,
  Lobster,
  Pacifico,
  Permanent_Marker,
  Playfair_Display,
  Rubik_Mono_One,
} from "next/font/google";

/* fontes do site */
export const display = Rubik_Mono_One({ weight: "400", subsets: ["latin"], variable: "--font-display" });
export const body = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-body" });
export const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
export const fat = Bagel_Fat_One({ weight: "400", subsets: ["latin"], variable: "--font-fat" });

/* fontes extras do estúdio (só baixam quando alguém usa) */
const pacifico = Pacifico({ weight: "400", subsets: ["latin"], variable: "--font-pacifico", preload: false });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", preload: false });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-bebas", preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", preload: false, style: ["normal", "italic"] });
const marker = Permanent_Marker({ weight: "400", subsets: ["latin"], variable: "--font-marker", preload: false });
const lobster = Lobster({ weight: "400", subsets: ["latin"], variable: "--font-lobster", preload: false });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", preload: false });
const vibes = Great_Vibes({ weight: "400", subsets: ["latin"], variable: "--font-vibes", preload: false });

export const fontVariables = [display, body, mono, fat, pacifico, caveat, bebas, playfair, marker, lobster, fredoka, vibes]
  .map((f) => f.variable)
  .join(" ");

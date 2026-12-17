import type { Metadata, Viewport } from "next";
import SmoothScroll from "@/components/SmoothScroll";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Canecas Boyarte — canecas personalizadas com a sua cara",
  description: "Canecas personalizadas com nome, foto, pet, mágicas e estampa 360°. Monte a sua e peça pelo WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#0032A8",
  // avisa que o site cuida das próprias cores: sem isso o modo escuro do navegador repinta tudo
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={fontVariables}>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}

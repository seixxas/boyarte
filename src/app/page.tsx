import Footer from "@/components/Footer";
import Gallery from "@/components/Gallery";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import Marquee from "@/components/Marquee";
import Studio from "@/components/Studio";

export default function Home() {
  return (
    <main>
      <Hero />
      <Marquee />
      <Studio />
      <Marquee variant="cobalt" reverse />
      <Gallery />
      <HowItWorks />
      <Footer />
    </main>
  );
}

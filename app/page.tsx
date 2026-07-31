import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HeroMedia from "@/components/HeroMedia";
import Manifesto from "@/components/Manifesto";
import Experience from "@/components/Experience";
import ImmersiveSection from "@/components/ImmersiveSection";
import Schedule from "@/components/Schedule";
import Venue from "@/components/Venue";
import Audience from "@/components/Audience";
import Gallery from "@/components/Gallery";
import TicketSection from "@/components/TicketSection";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import MobileCta from "@/components/MobileCta";
import Partners from "@/components/Partners";
import TicketRedeemSection from "@/components/TicketRedeemSection";

export default function Home() {
  return (
    <>
      <Header />
      <main id="conteudo" className="pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <Hero media={<HeroMedia />} />
        <Manifesto />
        <Experience />
        <ImmersiveSection />
        <Schedule />
        <Venue />
        <Audience />
        <Gallery />
        <TicketSection />
        <Partners />
        <Faq />
        <TicketRedeemSection />
      </main>
      <Footer />
      <MobileCta />
    </>
  );
}

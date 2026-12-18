import { Faq } from "@/components/landing/Faq";
import { FeatureSection } from "@/components/landing/FeatureSection";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Networks } from "@/components/landing/Networks";
import { Security } from "@/components/landing/Security";
import { Stats } from "@/components/landing/Stats";
import { PRINCIPLES, USE_CASES } from "@/lib/content/landing";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Stats />
      <HowItWorks />
      <FeatureSection {...PRINCIPLES} />
      <Security />
      <FeatureSection {...USE_CASES} />
      <Networks />
      <Faq />
      <FinalCta />
      <Footer />
    </>
  );
}

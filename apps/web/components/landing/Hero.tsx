import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Scramble } from "@/components/ui/Scramble";
import { HERO } from "@/lib/content/landing";
import { APP_HOME } from "@/lib/content/navigation";
import { CaBadge } from "./CaBadge";
import { HeroMarkets } from "./HeroMarkets";
import { RoutePreview } from "./RoutePreview";
import styles from "./Hero.module.css";

export function Hero() {
  const caFlux = process.env.CA_FLUX?.trim();
  return (
    <header id="top" className={styles.hero}>
      <div className={styles.copy}>
        {caFlux ? <CaBadge address={caFlux} /> : null}
        <Scramble as="p" className={styles.eyebrow} text={HERO.eyebrow} delay={200} />
        <h1 className={styles.title}>{HERO.title}</h1>
        <p className={styles.description}>{HERO.description}</p>
        <div className={styles.actions}>
          <ButtonLink href={APP_HOME} size="lg" notched>
            {HERO.primaryCta}
            <Icon name="arrowRight" size="sm" />
          </ButtonLink>
          <ButtonLink href="#how-it-works" variant="secondary" size="lg">
            {HERO.secondaryCta}
          </ButtonLink>
        </div>
      </div>
      <RoutePreview />
      <HeroMarkets />
    </header>
  );
}

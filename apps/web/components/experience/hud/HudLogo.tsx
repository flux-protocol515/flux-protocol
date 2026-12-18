import Link from "next/link";
import { LogoFrame } from "@/components/ui/LogoFrame";

export function HudLogo({ href }: { href: string }) {
  return (
    <Link href={href} className="hud-logo" aria-label="FLUX home">
      <LogoFrame markClassName="hud-logo-mark" />
    </Link>
  );
}

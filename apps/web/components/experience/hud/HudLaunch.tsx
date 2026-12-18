import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { HoverScramble } from "@/components/ui/Scramble";
import { APP_HOME } from "@/lib/content/navigation";

/** Primary call to action, always visible in the top-right corner. */
export function HudLaunch() {
  return (
    <Link href={APP_HOME} className="hud-launch">
      <HoverScramble text="Launch app" />
      <Icon name="arrowRight" size="sm" />
    </Link>
  );
}

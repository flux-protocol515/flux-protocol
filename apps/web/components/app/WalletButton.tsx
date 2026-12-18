import { Icon } from "@/components/ui/Icon";
import { WALLET } from "@/lib/content/app";

/** HUD-style wallet button. Disabled until Sui wallet integration lands. */
export function WalletButton() {
  return (
    <button type="button" className="hud-launch" disabled title={WALLET.unavailable}>
      <Icon name="wallet" size="sm" />
      {WALLET.connect}
    </button>
  );
}

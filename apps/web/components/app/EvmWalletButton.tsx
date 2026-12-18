"use client";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Icon } from "@/components/ui/Icon";

/** HUD-style EVM wallet button powered by RainbowKit. */
export function EvmWalletButton() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
        if (!mounted) return null;
        if (!account || !chain)
          return (
            <button type="button" className="hud-launch" onClick={openConnectModal}>
              <Icon name="wallet" size="sm" />
              EVM wallet
            </button>
          );
        if (chain.unsupported)
          return (
            <button type="button" className="hud-launch" onClick={openChainModal}>
              Switch EVM
            </button>
          );
        return (
          <button type="button" className="hud-launch" onClick={openAccountModal}>
            <Icon name="wallet" size="sm" />
            {account.displayName}
          </button>
        );
      }}
    </ConnectButton.Custom>
  );
}

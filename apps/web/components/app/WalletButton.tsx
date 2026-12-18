"use client";
import { useState } from "react";
import { useDAppKit, useWalletConnection, useWallets } from "@mysten/dapp-kit-react";
import { Icon } from "@/components/ui/Icon";
import { WALLET } from "@/lib/content/app";
import { shortAddress } from "@/lib/sui";
import styles from "./WalletButton.module.css";

function WalletMenu({ onClose }: { onClose: () => void }) {
  const wallets = useWallets();
  const walletKit = useDAppKit();
  if (wallets.length === 0) return <p className={styles.menu}>{WALLET.noWallet}</p>;
  return (
    <ul className={styles.menu} aria-label={WALLET.choose}>
      {wallets.map((wallet) => (
        <li key={wallet.name}>
          <button
            type="button"
            className={styles.option}
            onClick={() => {
              onClose();
              // Closing the wallet prompt is not an error worth showing.
              walletKit.connectWallet({ wallet }).catch(() => undefined);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- wallet icons are data URLs provided by the wallet */}
            <img src={wallet.icon} alt="" width={20} height={20} />
            {wallet.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** HUD-style Sui wallet button: connect from a list of installed wallets, click again to disconnect. */
export function WalletButton() {
  const connection = useWalletConnection();
  const walletKit = useDAppKit();
  const [open, setOpen] = useState(false);

  if (connection.isConnected)
    return (
      <button
        type="button"
        className="hud-launch"
        title={WALLET.disconnect}
        onClick={() => walletKit.disconnectWallet()}
      >
        <Icon name="wallet" size="sm" />
        {shortAddress(connection.account.address)}
      </button>
    );

  const busy = connection.isConnecting || connection.isReconnecting;
  return (
    <div className={styles.root}>
      <button
        type="button"
        className="hud-launch"
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen(!open)}
      >
        <Icon name="wallet" size="sm" />
        {busy ? WALLET.connecting : WALLET.connect}
      </button>
      {open && <WalletMenu onClose={() => setOpen(false)} />}
    </div>
  );
}

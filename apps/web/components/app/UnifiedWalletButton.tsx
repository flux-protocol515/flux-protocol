"use client";
import { useState } from "react";
import { useDAppKit, useWalletConnection, useWallets } from "@mysten/dapp-kit-react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import { Icon } from "@/components/ui/Icon";
import { WALLET } from "@/lib/content/app";
import { shortAddress } from "@/lib/sui";
import styles from "./WalletButton.module.css";

function SuiSection({ onClose }: { onClose: () => void }) {
  const connection = useWalletConnection();
  const walletKit = useDAppKit();
  const wallets = useWallets();

  if (connection.isConnected)
    return (
      <button
        type="button"
        className={styles.option}
        onClick={() => {
          onClose();
          void walletKit.disconnectWallet();
        }}
      >
        <Icon name="wallet" size="sm" />
        <span>
          <strong>{shortAddress(connection.account.address)}</strong>
          <small>{WALLET.disconnect}</small>
        </span>
      </button>
    );

  if (wallets.length === 0) return <p className={styles.message}>{WALLET.noWallet}</p>;
  return wallets.map((wallet) => (
    <button
      key={wallet.name}
      type="button"
      className={styles.option}
      onClick={() => {
        onClose();
        walletKit.connectWallet({ wallet }).catch(() => undefined);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- wallet icons are data URLs provided by the wallet */}
      <img src={wallet.icon} alt="" width={20} height={20} />
      <span>{wallet.name}</span>
    </button>
  ));
}

function EvmSection({ onClose }: { onClose: () => void }) {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
        if (!mounted) return null;
        if (!account || !chain)
          return (
            <button
              type="button"
              className={styles.option}
              onClick={() => {
                onClose();
                openConnectModal();
              }}
            >
              <Icon name="wallet" size="sm" />
              <span>Connect EVM wallet</span>
            </button>
          );
        const onClick = chain.unsupported ? openChainModal : openAccountModal;
        return (
          <button
            type="button"
            className={styles.option}
            onClick={() => {
              onClose();
              onClick();
            }}
          >
            <Icon name="wallet" size="sm" />
            <span>
              <strong>{account.displayName}</strong>
              <small>{chain.unsupported ? "Switch network" : "Manage EVM wallet"}</small>
            </span>
          </button>
        );
      }}
    </ConnectButton.Custom>
  );
}

function buttonLabel(suiAddress: string | undefined, evmAddress: string | undefined): string {
  if (suiAddress && evmAddress) return "2 wallets";
  if (suiAddress) return shortAddress(suiAddress);
  if (evmAddress) return shortAddress(evmAddress);
  return "Wallets";
}

/** Single HUD wallet button opening a unified menu for Sui wallets and RainbowKit EVM wallets. */
export function UnifiedWalletButton() {
  const sui = useWalletConnection();
  const evm = useAccount();
  const [open, setOpen] = useState(false);
  const label = buttonLabel(sui.isConnected ? sui.account.address : undefined, evm.address);

  return (
    <div className={styles.root}>
      <button
        type="button"
        className="hud-launch"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Icon name="wallet" size="sm" />
        {label}
      </button>
      {open && (
        <div className={styles.menu} role="dialog" aria-label="Wallets">
          <p className={styles.section}>Sui Wallet</p>
          <SuiSection onClose={() => setOpen(false)} />
          <hr className={styles.divider} />
          <p className={styles.section}>EVM Wallet (Robinhood)</p>
          <EvmSection onClose={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

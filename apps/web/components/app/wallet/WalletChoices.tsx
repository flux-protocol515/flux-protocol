"use client";
import { useState } from "react";
import { useDAppKit } from "@mysten/dapp-kit-react";
import { WalletButton as RainbowWalletButton } from "@rainbow-me/rainbowkit";
import { useConnect } from "wagmi";
import { DEPLOYMENTS, type ChainId } from "@flux/domain";
import { ChainLogo } from "@/components/ui/ChainBadge";
import { Icon } from "@/components/ui/Icon";
import { WALLET } from "@/lib/content/app";
import { publicEnv } from "@/lib/public-env";
import { useNetwork } from "../NetworkProvider";
import styles from "../WalletButton.module.css";
import { useWalletOptions, type WalletOption } from "./useWalletOptions";

const optionsByChain = [
  { chain: "sui", label: "Sui" },
  { chain: "robinhood", label: "Robinhood Chain" },
] as const;

function WalletRow({
  wallet,
  disabled,
  onSelect,
}: {
  wallet: WalletOption;
  disabled: boolean;
  onSelect: () => void;
}) {
  const chains = [wallet.sui && "Sui", wallet.evm && "Robinhood Chain"].filter(Boolean).join(", ");
  return (
    <button type="button" className={styles.option} disabled={disabled} onClick={onSelect}>
      {wallet.icon ? (
        // eslint-disable-next-line @next/next/no-img-element -- the connector supplies this icon URL
        <img src={wallet.icon} alt="" width={24} height={24} />
      ) : (
        <Icon name="wallet" size="md" />
      )}
      <span>
        <strong>{wallet.name}</strong>
        <small>{chains}</small>
      </span>
    </button>
  );
}

function WalletConnectOption({ disabled }: { disabled: boolean }) {
  if (!publicEnv.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID) return null;
  return (
    <RainbowWalletButton.Custom wallet="walletConnect">
      {({ ready, loading, connect }) => (
        <button
          type="button"
          className={styles.option}
          disabled={disabled || !ready || loading}
          onClick={() => void connect()}
        >
          <Icon name="wallet" size="md" />
          <span>
            <strong>WalletConnect</strong>
            <small>Robinhood Chain</small>
          </span>
        </button>
      )}
    </RainbowWalletButton.Custom>
  );
}

function useConnectWallet(onClose: () => void) {
  const { network, selectInitialSource } = useNetwork();
  const kit = useDAppKit();
  const { connectAsync } = useConnect();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function connect(wallet: WalletOption, chain: ChainId) {
    setBusy(true);
    setError(false);
    try {
      if (chain === "sui" && wallet.sui) await kit.connectWallet({ wallet: wallet.sui });
      if (chain === "robinhood" && wallet.evm) {
        await connectAsync({ connector: wallet.evm, chainId: DEPLOYMENTS[network].robinhood.chainId });
      }
      selectInitialSource(chain);
      onClose();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, connect };
}

function WalletChains({
  wallet,
  busy,
  onBack,
  onConnect,
}: {
  wallet: WalletOption;
  busy: boolean;
  onBack: () => void;
  onConnect: (chain: ChainId) => void;
}) {
  return (
    <>
      <button type="button" className={styles.option} disabled={busy} onClick={onBack}>
        <Icon name="arrowLeft" size="sm" />
        {wallet.name}
      </button>
      <p className={styles.heading}>Choose an account network</p>
      {optionsByChain.map(({ chain, label }) => (
        <button
          key={chain}
          type="button"
          className={styles.option}
          disabled={busy}
          onClick={() => onConnect(chain)}
        >
          <ChainLogo chainId={chain} size={24} />
          {label}
        </button>
      ))}
    </>
  );
}

export function WalletChoices({ onClose }: { onClose: () => void }) {
  const wallets = useWalletOptions();
  const [selected, setSelected] = useState<WalletOption | null>(null);
  const { busy, error, connect } = useConnectWallet(onClose);

  function choose(wallet: WalletOption) {
    if (wallet.sui && wallet.evm) setSelected(wallet);
    else void connect(wallet, wallet.sui ? "sui" : "robinhood");
  }

  return (
    <div aria-busy={busy}>
      {selected ? (
        <WalletChains
          wallet={selected}
          busy={busy}
          onBack={() => setSelected(null)}
          onConnect={(chain) => void connect(selected, chain)}
        />
      ) : (
        <>
          <p className={styles.heading}>{WALLET.choose}</p>
          {wallets.map((wallet) => (
            <WalletRow key={wallet.id} wallet={wallet} disabled={busy} onSelect={() => choose(wallet)} />
          ))}
          <WalletConnectOption disabled={busy} />
          {!wallets.length && !publicEnv.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID && (
            <p className={styles.message}>No compatible browser wallet found.</p>
          )}
        </>
      )}
      {error && (
        <p className={styles.message} role="status">
          Wallet connection could not be completed. Try again.
        </p>
      )}
    </div>
  );
}

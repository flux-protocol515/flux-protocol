"use client";
import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { useDAppKit, useWalletConnection } from "@mysten/dapp-kit-react";
import { useAccountModal, useChainModal } from "@rainbow-me/rainbowkit";
import { useAccount, useAccountEffect } from "wagmi";
import { DEPLOYMENTS, type ChainId } from "@flux/domain";
import { ChainLogo } from "@/components/ui/ChainBadge";
import { Icon } from "@/components/ui/Icon";
import { WALLET } from "@/lib/content/app";
import { shortAddress } from "@/lib/sui";
import { useNetwork } from "./NetworkProvider";
import { WalletChoices } from "./wallet/WalletChoices";
import styles from "./WalletButton.module.css";

function useWalletPanel(restoreFocus: () => void) {
  const [open, setOpen] = useState(false);
  const id = useId();

  function close() {
    setOpen(false);
    restoreFocus();
  }
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Escape" || !open) return;
    event.preventDefault();
    close();
  }
  return { open, setOpen, id, close, onBlur, onKeyDown };
}

function ConnectedAccount({
  chain,
  address,
  label,
  onClick,
}: {
  chain: ChainId;
  address: string;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button type="button" className={styles.option} disabled={!onClick} onClick={onClick}>
      <ChainLogo chainId={chain} size={24} />
      <span>
        <strong>{shortAddress(address)}</strong>
        <small>{label}</small>
      </span>
    </button>
  );
}

function ConnectedWallets({ onClose }: { onClose: () => void }) {
  const { network } = useNetwork();
  const sui = useWalletConnection();
  const kit = useDAppKit();
  const evm = useAccount();
  const { openAccountModal } = useAccountModal();
  const { openChainModal } = useChainModal();
  const switchNetwork = evm.chainId !== DEPLOYMENTS[network].robinhood.chainId;
  const evmAction = switchNetwork ? openChainModal : openAccountModal;
  if (!sui.account && !evm.address) return null;
  const closeAndRun = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <div className={styles.connected}>
      <p className={styles.heading}>Connected accounts</p>
      {sui.account && (
        <ConnectedAccount
          chain="sui"
          address={sui.account.address}
          label="Disconnect Sui account"
          onClick={closeAndRun(() => void kit.disconnectWallet())}
        />
      )}
      {evm.address && (
        <ConnectedAccount
          chain="robinhood"
          address={evm.address}
          label={switchNetwork ? "Switch Robinhood network" : "Manage Robinhood account"}
          onClick={evmAction && closeAndRun(evmAction)}
        />
      )}
    </div>
  );
}

/** One entry point for managing both wallet connections. */
export function WalletButton() {
  const { sourceChain, selectInitialSource } = useNetwork();
  const sui = useWalletConnection();
  const evm = useAccount();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useWalletPanel(() => trigger.current?.focus());
  const address = sourceChain === "sui" ? sui.account?.address : evm.address;
  const chainName = sourceChain === "sui" ? "Sui" : "Robinhood Chain";

  useAccountEffect({
    onConnect({ isReconnected }) {
      if (!isReconnected) selectInitialSource("robinhood");
    },
  });

  return (
    <div className={styles.root} onBlur={menu.onBlur} onKeyDown={menu.onKeyDown}>
      <button
        ref={trigger}
        type="button"
        className="hud-launch"
        aria-label={address ? `${chainName} wallet ${shortAddress(address)}` : WALLET.connect}
        aria-expanded={menu.open}
        aria-controls={menu.open ? menu.id : undefined}
        onClick={() => menu.setOpen(!menu.open)}
      >
        {address ? <ChainLogo chainId={sourceChain} size={20} /> : <Icon name="wallet" size="sm" />}
        {address ? shortAddress(address) : WALLET.connect}
      </button>
      {menu.open && (
        <div id={menu.id} className={styles.menu} aria-label={WALLET.choose}>
          <WalletChoices onClose={menu.close} />
          <ConnectedWallets onClose={menu.close} />
        </div>
      )}
    </div>
  );
}

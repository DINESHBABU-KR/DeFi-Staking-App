import { useState } from "react";
import { useWallet } from "../hooks/useWallet.js";
import "./Nav.css";

const navigationItems = [
  // { label: "MINT", href: "#mint" },
  // { label: "STAKE", href: "#stake" },
  // { label: "WITHDRAW", href: "#withdraw" },
  // { label: "CLAIM", href: "#claim" },
];

function Nav() {
  const {
    address,
    isConnected,
    isConnecting,
    isSwitchingChain,
    isWrongNetwork,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
  } = useWallet();
  const [walletError, setWalletError] = useState("");

  async function handleWalletAction(action) {
    setWalletError("");
    try {
      await action();
    } catch (error) {
      setWalletError(error.shortMessage || error.message || "Wallet action failed.");
    }
  }

  return (
    <header className="site-header">
      <a className="site-brand" href="#home">
        DEFI<span>STACK</span>
      </a>
      <nav className="site-nav" aria-label="Main navigation">
        {navigationItems.map(({ label, href }) => (
          <a className="site-nav-link" href={href} key={href}>
            {label}
          </a>
        ))}
      </nav>
      <div className="wallet-actions">
        {isConnected ? (
          <>
            <span className="wallet-address" title={address}>
              {address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Connected"}
            </span>
            {isWrongNetwork && (
              <button
                type="button"
                disabled={isSwitchingChain}
                onClick={() => handleWalletAction(switchToSepolia)}
              >
                {isSwitchingChain ? "Switching..." : "Switch to Sepolia"}
              </button>
            )}
            <button type="button" onClick={() => handleWalletAction(disconnectWallet)}>
              Disconnect
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={isConnecting}
            onClick={() => handleWalletAction(connectWallet)}
          >
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </button>
        )}
      </div>
      {walletError && <p className="wallet-error" role="alert">{walletError}</p>}
    </header>
  );
}

export default Nav;
import { useCallback } from "react";
import { sepolia } from "wagmi/chains";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";

export function useWallet() {
  const { address, chainId, isConnected } = useAccount();
  const {
    connectAsync,
    connectors,
    isPending: isConnecting,
    error: connectError,
  } = useConnect();
  const { disconnectAsync } = useDisconnect();
  const {
    switchChainAsync,
    isPending: isSwitchingChain,
    error: switchError,
  } = useSwitchChain();

  const connectWallet = useCallback(async () => {
    const connector = connectors[0];
    if (!connector) {
      throw new Error("No injected wallet was found. Install or enable a browser wallet.");
    }

    return connectAsync({ connector, chainId: sepolia.id });
  }, [connectAsync, connectors]);

  const disconnectWallet = useCallback(
    () => disconnectAsync(),
    [disconnectAsync],
  );

  const switchToSepolia = useCallback(
    () => switchChainAsync({ chainId: sepolia.id }),
    [switchChainAsync],
  );

  return {
    address,
    chainId,
    isConnected,
    isConnecting,
    isSwitchingChain,
    isWrongNetwork: isConnected && chainId !== sepolia.id,
    connectWallet,
    disconnectWallet,
    switchToSepolia,
    error: connectError ?? switchError,
  };
}

import { useCallback, useMemo, useState } from "react";
import {
  useAccount,
  useBlock,
  usePublicClient,
  useReadContract,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { formatUnits, isAddress, parseUnits, zeroAddress } from "viem";
import stakingABI from "../ABI/stakingABI.json";
import stakingTokenABI from "../ABI/stakingTokenABI.json";
import rewardTokenABI from "../ABI/rewardTokenABI.json";
import {
  contractAddresses,
  contractConfigurationError,
  contractsConfigured,
} from "../config/contracts.js";

function parseTokenAmount(value) {
  if (!value?.trim()) {
    throw new Error("Enter an amount.");
  }

  let amount;
  try {
    amount = parseUnits(value.trim(), 18);
  } catch {
    throw new Error("Enter a valid token amount.");
  }

  if (amount <= 0n) {
    throw new Error("Amount must be greater than zero.");
  }

  return amount;
}

export function useStakingContract() {
  const { address: account, chainId, isConnected } = useAccount();
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const {
    writeContractAsync,
    isPending: isWalletRequestPending,
    error: writeError,
  } = useWriteContract();
  const [isConfirming, setIsConfirming] = useState(false);
  const enabled = isConnected && contractsConfigured && Boolean(account);

  const accountForRead = isAddress(account ?? "") ? account : zeroAddress;
  const stakingAddress = contractAddresses.staking ?? zeroAddress;
  const stakingTokenAddress = contractAddresses.stakingToken ?? zeroAddress;
  const rewardTokenAddress = contractAddresses.rewardToken ?? zeroAddress;

  const latestBlock = useBlock({
    chainId: sepolia.id,
    watch: true,
    query: { enabled: contractsConfigured },
  });
  const stakedBalance = useReadContract({
    address: stakingAddress,
    abi: stakingABI,
    functionName: "stakedBalance",
    args: [accountForRead],
    chainId: sepolia.id,
    query: { enabled },
  });
  const pendingRewards = useReadContract({
    address: stakingAddress,
    abi: stakingABI,
    functionName: "pendingRewards",
    args: [accountForRead],
    chainId: sepolia.id,
    query: { enabled },
  });
  const lastUpdated = useReadContract({
    address: stakingAddress,
    abi: stakingABI,
    functionName: "lastUpdated",
    args: [accountForRead],
    chainId: sepolia.id,
    query: { enabled },
  });
  const apr = useReadContract({
    address: stakingAddress,
    abi: stakingABI,
    functionName: "APR",
    chainId: sepolia.id,
    query: { enabled: contractsConfigured },
  });
  const stakingTokenBalance = useReadContract({
    address: stakingTokenAddress,
    abi: stakingTokenABI,
    functionName: "balanceOf",
    args: [accountForRead],
    chainId: sepolia.id,
    query: { enabled },
  });
  const rewardTokenBalance = useReadContract({
    address: rewardTokenAddress,
    abi: rewardTokenABI,
    functionName: "balanceOf",
    args: [accountForRead],
    chainId: sepolia.id,
    query: { enabled },
  });

  const currentPendingRewards = useMemo(() => {
    if (
      pendingRewards.data === undefined ||
      stakedBalance.data === undefined ||
      lastUpdated.data === undefined ||
      apr.data === undefined ||
      latestBlock.data === undefined
    ) {
      return undefined;
    }

    const elapsed = latestBlock.data.timestamp - lastUpdated.data;
    if (elapsed <= 0n) {
      return pendingRewards.data;
    }

    const yearInSeconds = 365n * 24n * 60n * 60n;
    const accrued =
      (stakedBalance.data * apr.data * elapsed) / (100n * yearInSeconds);
    return pendingRewards.data + accrued;
  }, [
    apr.data,
    lastUpdated.data,
    latestBlock.data,
    pendingRewards.data,
    stakedBalance.data,
  ]);

  const refreshBalances = useCallback(
    async () => Promise.all([
      stakedBalance.refetch(),
      pendingRewards.refetch(),
      lastUpdated.refetch(),
      apr.refetch(),
      stakingTokenBalance.refetch(),
      rewardTokenBalance.refetch(),
      latestBlock.refetch(),
    ]),
    [
      apr.refetch,
      lastUpdated.refetch,
      latestBlock.refetch,
      pendingRewards.refetch,
      rewardTokenBalance.refetch,
      stakingTokenBalance.refetch,
      stakedBalance.refetch,
    ],
  );

  const sendAndConfirm = useCallback(async (request) => {
    if (!contractsConfigured) {
      throw new Error(contractConfigurationError);
    }
    if (!isConnected || !account) {
      throw new Error("Connect a wallet before sending a transaction.");
    }
    if (chainId !== sepolia.id) {
      throw new Error("Switch your wallet to Sepolia before sending a transaction.");
    }
    if (!publicClient) {
      throw new Error("Sepolia RPC client is unavailable.");
    }

    const hash = await writeContractAsync(request);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status === "reverted") {
      throw new Error("The transaction reverted on Sepolia.");
    }

    return hash;
  }, [account, chainId, isConnected, publicClient, writeContractAsync]);

  const runAction = useCallback(async (action) => {
    setIsConfirming(true);
    try {
      const result = await action();
      await refreshBalances();
      return result;
    } finally {
      setIsConfirming(false);
    }
  }, [refreshBalances]);

  const mintStakingTokens = useCallback(async (value) => {
    if (!account) {
      throw new Error("Connect a wallet before minting.");
    }
    const amount = parseTokenAmount(value);
    return runAction(() => sendAndConfirm({
      address: stakingTokenAddress,
      abi: stakingTokenABI,
      functionName: "mint",
      args: [account, amount],
    }));
  }, [account, runAction, sendAndConfirm, stakingTokenAddress]);

  const stakeTokens = useCallback(async (value) => {
    if (!contractAddresses.staking) {
      throw new Error(contractConfigurationError);
    }
    const amount = parseTokenAmount(value);
    return runAction(async () => {
      await sendAndConfirm({
        address: stakingTokenAddress,
        abi: stakingTokenABI,
        functionName: "approve",
        args: [stakingAddress, amount],
      });
      return sendAndConfirm({
        address: stakingAddress,
        abi: stakingABI,
        functionName: "stake",
        args: [amount],
      });
    });
  }, [runAction, sendAndConfirm, stakingAddress, stakingTokenAddress]);

  const withdrawTokens = useCallback(async (value) => {
    const amount = parseTokenAmount(value);
    return runAction(() => sendAndConfirm({
      address: stakingAddress,
      abi: stakingABI,
      functionName: "withdraw",
      args: [amount],
    }));
  }, [runAction, sendAndConfirm, stakingAddress]);

  const claimRewards = useCallback(
    () => runAction(() => sendAndConfirm({
      address: stakingAddress,
      abi: stakingABI,
      functionName: "claimRewards",
    })),
    [runAction, sendAndConfirm, stakingAddress],
  );

  const readError = [
    stakedBalance.error,
    pendingRewards.error,
    lastUpdated.error,
    apr.error,
    stakingTokenBalance.error,
    rewardTokenBalance.error,
    latestBlock.error,
  ].find(Boolean);

  return {
    account,
    apr: apr.data,
    stakedBalance: stakedBalance.data,
    pendingRewards: currentPendingRewards,
    stakingTokenBalance: stakingTokenBalance.data,
    rewardTokenBalance: rewardTokenBalance.data,
    isLoading: [
      stakedBalance.isLoading,
      pendingRewards.isLoading,
      lastUpdated.isLoading,
      apr.isLoading,
      stakingTokenBalance.isLoading,
      rewardTokenBalance.isLoading,
      latestBlock.isLoading,
    ].some(Boolean),
    isPending: isWalletRequestPending || isConfirming,
    readError,
    writeError,
    // configurationError,
    formatTokenAmount: (value, decimals = 2) => {
      if (value === undefined) {
        return "—";
      }
      const [whole, fraction = ""] = formatUnits(value, 18).split(".");
      return `${whole}.${fraction.padEnd(decimals, "0").slice(0, decimals)}`;
    },
    mintStakingTokens,
    stakeTokens,
    withdrawTokens,
    claimRewards,
  };
}

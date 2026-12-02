import { useState } from "react";
import {toast} from 'react-toastify';
import { useWallet } from "../hooks/useWallet.js";
import { useStakingContract } from "../hooks/useStakingContract.js";
import "./Home.css";

function Metric({ label, value, unit }) {
  return (
    <article className="metric-card">
      <h2>{label}</h2>
      <p>
        <strong>{value}</strong>
      </p>
      <span>{unit}</span>
    </article>
  );
}

function ContractAction({
  id,
  title,
  description,
  requiresAmount = true,
  disabled,
  disabledReason,
  isPending,
  onSubmit,
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      let id = toast.loading("Waiting for transaction confirmation...");
      await onSubmit(amount);
      toast.update(id, { render: "Transaction confirmed.", type: "success", isLoading: false });
      setAmount("");
    } catch (actionError) {
      toast.update(id, { render: "Transaction failed.", type: "error", isLoading: false });
      setError(
        actionError.shortMessage ||
          actionError.message ||
          "Transaction failed.",
      );
    }
  }

  return (
    <section className="contract-action" id={id}>
      <h2>{title}</h2>
      <p>{description}</p>
      <form onSubmit={handleSubmit}>
        {requiresAmount && (
          <label>
            Amount (STK)
            <input
              type="number"
              min="0"
              step="any"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
        )}
        <button type="submit" disabled={disabled || isPending}>
          {isPending ? "Confirm in wallet..." : title}
        </button>
      </form>
      {disabled && disabledReason && <p>{disabledReason}</p>}
      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}
    </section>
  );
}

function Home() {
  const wallet = useWallet();
  const contract = useStakingContract();
  const disabledReason = !wallet.isConnected
    ? "Connect your wallet to use the contract."
    : wallet.isWrongNetwork
      ? "Switch to Sepolia to use the contract."
      : contract?.configurationError;
  const actionsDisabled = Boolean(disabledReason);
  const displayTokenAmount = contract.formatTokenAmount;
  const apr =
    contract.apr === undefined ? "—" : `${contract.apr.toString()}%`;
  const readError =
    contract.readError?.shortMessage || contract.readError?.message;

  return (
    <main className="home-dashboard" id="home">
      <section className="wallet-panel" aria-label="Wallet connection">
        <p aria-live="polite">
          {wallet.isConnected ? "Connected" : "Not connected"}
        </p>
        <p>
          <strong>Wallet:</strong>{" "}
          {wallet.isConnected
            ? wallet.address || "Wallet address unavailable"
            : "Not connected"}
        </p>
      </section>

      {contract?.configurationError && (
        <p role="alert">{contract?.configurationError}</p>
      )}
      {readError && <p role="alert">Contract read failed: {readError}</p>}

      <section className="staking-summary" aria-label="Staking summary">
        <Metric
          label="STK Balance"
          value={displayTokenAmount(contract?.stakingTokenBalance)}
          unit="STK"
        />
        <Metric
          label="Staked"
          value={displayTokenAmount(contract?.stakedBalance)}
          unit="STK"
        />
        <Metric
          label="Pending Rewards"
          value={displayTokenAmount(contract?.pendingRewards, 8)}
          unit="RWD"
        />
        <Metric
          label="RWD Balance"
          value={displayTokenAmount(contract?.rewardTokenBalance, 6)}
          unit="RWD"
        />
        <Metric label="APR" value={apr} unit="Annual Rate" />
      </section>

      <section className="contract-actions" aria-label="Contract actions">
        <ContractAction
          id="mint"
          title="Mint STK"
          description="Mint STK tokens to the connected wallet. The contract currently allows anyone to mint."
          disabled={actionsDisabled}
          disabledReason={disabledReason}
          isPending={contract?.isPending}
          onSubmit={contract.mintStakingTokens}
        />
        <ContractAction
          id="stake"
          title="Stake"
          description="Approve and stake STK tokens."
          disabled={actionsDisabled}
          disabledReason={disabledReason}
          isPending={contract?.isPending}
          onSubmit={contract.stakeTokens}
        />
        <ContractAction
          id="withdraw"
          title="Withdraw"
          description="Withdraw STK tokens from your stake."
          disabled={actionsDisabled}
          disabledReason={disabledReason}
          isPending={contract?.isPending}
          onSubmit={contract.withdrawTokens}
        />
        <ContractAction
          id="claim"
          title="Claim Rewards"
          description="Claim the pending RWD rewards for this wallet."
          requiresAmount={false}
          disabled={actionsDisabled}
          disabledReason={disabledReason}
          isPending={contract?.isPending}
          onSubmit={contract.claimRewards}
        />
      </section>
    </main>
  );
}

export default Home;

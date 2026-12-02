import { isAddress } from "viem";

const rawAddresses = {
  staking: import.meta.env.VITE_STAKING_ADDRESS,
  stakingToken: import.meta.env.VITE_STAKING_TOKEN_ADDRESS,
  rewardToken: import.meta.env.VITE_REWARD_TOKEN_ADDRESS,
};

function validAddress(value) {
  const address = value?.trim();
  return address && isAddress(address) ? address : undefined;
}

export const contractAddresses = {
  staking: validAddress(rawAddresses.staking),
  stakingToken: validAddress(rawAddresses.stakingToken),
  rewardToken: validAddress(rawAddresses.rewardToken),
};

export const contractsConfigured = Object.values(contractAddresses).every(Boolean);

export const contractConfigurationError = contractsConfigured
  ? ""
  : "Set valid VITE_STAKING_ADDRESS, VITE_STAKING_TOKEN_ADDRESS, and VITE_REWARD_TOKEN_ADDRESS values.";

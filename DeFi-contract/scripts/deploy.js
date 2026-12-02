import { network } from "hardhat";

const { ethers } = await network.create();
const [deployer] = await ethers.getSigners();

console.log(`Deploying contracts with ${deployer.address}`);

const stakingToken = await ethers.deployContract("StakingToken");
await stakingToken.waitForDeployment();
const stakingTokenAddress = await stakingToken.getAddress();
console.log(`StakingToken deployed to ${stakingTokenAddress}`);

const rewardToken = await ethers.deployContract("RewardToken");
await rewardToken.waitForDeployment();
const rewardTokenAddress = await rewardToken.getAddress();
console.log(`RewardToken deployed to ${rewardTokenAddress}`);

const staking = await ethers.deployContract("Staking", [
  stakingTokenAddress,
  rewardTokenAddress,
]);
await staking.waitForDeployment();
const stakingAddress = await staking.getAddress();
console.log(`Staking deployed to ${stakingAddress}`);

const setStakingContractTx = await rewardToken.setStakingContract(stakingAddress);
await setStakingContractTx.wait();
console.log(`RewardToken staking contract set to ${await rewardToken.stakingContract()}`);


import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

describe("Staking", function () {
  const yearInSeconds = 365 * 24 * 60 * 60;
  const stakeAmount = ethers.parseEther("100");
  let owner;
  let user;
  let stakingToken;
  let rewardToken;
  let staking;

  beforeEach(async function () {
    [owner, user] = await ethers.getSigners();

    stakingToken = await ethers.deployContract("StakingToken");
    rewardToken = await ethers.deployContract("RewardToken");
    staking = await ethers.deployContract("Staking", [
      await stakingToken.getAddress(),
      await rewardToken.getAddress(),
    ]);

    await stakingToken.transfer(user.address, stakeAmount * 10n);
    await rewardToken.transfer(await staking.getAddress(), ethers.parseEther("100000"));
    await stakingToken
      .connect(user)
      .approve(await staking.getAddress(), stakeAmount * 10n);
  });

  async function getBlockTimestamp(receipt) {
    const block = await ethers.provider.getBlock(receipt.blockNumber);
    return block.timestamp;
  }

  function calculateReward(elapsedSeconds) {
    return (stakeAmount * 10n * BigInt(elapsedSeconds)) / (100n * BigInt(yearInSeconds));
  }

  it("deploys with the configured tokens and an APR of 10%", async function () {
    expect(await staking.stakingToken()).to.equal(await stakingToken.getAddress());
    expect(await staking.rewardToken()).to.equal(await rewardToken.getAddress());
    expect(await staking.APR()).to.equal(10n);
    expect(await staking.owner()).to.equal(owner.address);
  });

  it("stakes tokens, updates balances, and emits Staked", async function () {
    await expect(staking.connect(user).stake(stakeAmount))
      .to.emit(staking, "Staked")
      .withArgs(user.address, stakeAmount);

    expect(await staking.stakedBalance(user.address)).to.equal(stakeAmount);
    expect(await staking.publicStake()).to.equal(stakeAmount);
    expect(await stakingToken.balanceOf(await staking.getAddress())).to.equal(stakeAmount);
  });

  it("reverts staking with a zero amount", async function () {
    await expect(staking.connect(user).stake(0)).to.be.revertedWithCustomError(
      staking,
      "ZeroAmount",
    );
  });

  it("accrues rewards at 10% APR and claims them", async function () {
    const stakeReceipt = await (await staking.connect(user).stake(stakeAmount)).wait();
    const stakedAt = await getBlockTimestamp(stakeReceipt);
    await networkHelpers.time.increase(yearInSeconds);

    const claimTransaction = await staking.connect(user).claimRewards();
    const claimReceipt = await claimTransaction.wait();
    const expectedReward = calculateReward(
      (await getBlockTimestamp(claimReceipt)) - stakedAt,
    );

    await expect(claimTransaction)
      .to.emit(staking, "RewardClaimed")
      .withArgs(user.address, expectedReward);

    expect(await rewardToken.balanceOf(user.address)).to.equal(expectedReward);
    expect(await staking.pendingRewards(user.address)).to.equal(0n);
  });

  it("does not accrue rewards twice after a claim", async function () {
    const stakeReceipt = await (await staking.connect(user).stake(stakeAmount)).wait();
    const stakedAt = await getBlockTimestamp(stakeReceipt);
    await networkHelpers.time.increase(yearInSeconds);
    const firstClaim = await (await staking.connect(user).claimRewards()).wait();
    const firstClaimedAt = await getBlockTimestamp(firstClaim);

    await networkHelpers.time.increase(yearInSeconds);
    const secondClaim = await (await staking.connect(user).claimRewards()).wait();
    const secondClaimedAt = await getBlockTimestamp(secondClaim);
    const expectedRewards =
      calculateReward(firstClaimedAt - stakedAt) +
      calculateReward(secondClaimedAt - firstClaimedAt);

    expect(await rewardToken.balanceOf(user.address)).to.equal(expectedRewards);
  });

  it("reverts claims when no rewards are available", async function () {
    await expect(staking.connect(user).claimRewards()).to.be.revertedWithCustomError(
      staking,
      "NoRewards",
    );
  });

  it("withdraws staked tokens and emits Withdrawn", async function () {
    await staking.connect(user).stake(stakeAmount);
    await networkHelpers.time.increase(30 * 24 * 60 * 60);

    await expect(staking.connect(user).withdraw(ethers.parseEther("40")))
      .to.emit(staking, "Withdrawn")
      .withArgs(user.address, ethers.parseEther("40"));

    expect(await staking.stakedBalance(user.address)).to.equal(ethers.parseEther("60"));
    expect(await staking.publicStake()).to.equal(ethers.parseEther("60"));
    expect(await stakingToken.balanceOf(user.address)).to.equal(ethers.parseEther("940"));
  });

  it("reverts withdrawing zero or more than the staked balance", async function () {
    await expect(staking.connect(user).withdraw(0)).to.be.revertedWithCustomError(
      staking,
      "ZeroAmount",
    );

    await staking.connect(user).stake(stakeAmount);
    await expect(staking.connect(user).withdraw(ethers.parseEther("101")))
      .to.be.revertedWithCustomError(staking, "InsufficientStake");
  });

  it("allows only the owner to update APR", async function () {
    await expect(staking.setAPR(20))
      .to.emit(staking, "APRupdated")
      .withArgs(10n, 20n);
    expect(await staking.APR()).to.equal(20n);

    await expect(staking.connect(user).setAPR(30)).to.be.revertedWithCustomError(
      staking,
      "OwnableUnauthorizedAccount",
    );
  });

  it("reverts APR updates of zero", async function () {
    await expect(staking.setAPR(0)).to.be.revertedWithCustomError(staking, "InvalidAPR");
  });

  it("pauses and unpauses staking, withdrawals, and claims", async function () {
    await staking.pause();

    await expect(staking.connect(user).stake(stakeAmount)).to.be.revertedWithCustomError(
      staking,
      "EnforcedPause",
    );
    await expect(staking.connect(user).withdraw(stakeAmount)).to.be.revertedWithCustomError(
      staking,
      "EnforcedPause",
    );
    await expect(staking.connect(user).claimRewards()).to.be.revertedWithCustomError(
      staking,
      "EnforcedPause",
    );

    await staking.unpause();
    await staking.connect(user).stake(stakeAmount);
    expect(await staking.stakedBalance(user.address)).to.equal(stakeAmount);
  });

  it("does not allow non-owners to pause", async function () {
    await expect(staking.connect(user).pause()).to.be.revertedWithCustomError(
      staking,
      "OwnableUnauthorizedAccount",
    );
  });

  it("supports two-step ownership transfer", async function () {
    await staking.transferOwnership(user.address);

    await expect(staking.connect(owner).acceptOwnership()).to.be.revertedWithCustomError(
      staking,
      "NotPendingOwner",
    );

    await staking.connect(user).acceptOwnership();
    expect(await staking.owner()).to.equal(user.address);
  });

  it("rejects the zero address during ownership transfer", async function () {
    await expect(staking.transferOwnership(ethers.ZeroAddress)).to.be.revertedWithCustomError(
      staking,
      "ZeroAddress",
    );
  });
});

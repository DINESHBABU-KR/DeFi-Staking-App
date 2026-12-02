//SPDX-License-Identifier: MIT

pragma solidity ^0.8.39;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

interface IMintableERC20 {
    function mint(address account, uint256 amount) external;
}

contract Staking is Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for ERC20;

    ERC20 public stakingToken;
    ERC20 public rewardToken;
    address private pendingOwner;
    
    uint256 private constant YEAR = 365 * 24 * 60 * 60;
    
    mapping(address => uint256) public stakedBalance;
    mapping(address => uint256) public pendingRewards;
    mapping(address => uint256) public lastUpdated;
    
    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event RewardClaimed(address indexed user, uint256 amount);
    event APRupdated(uint256 oldAPR, uint256 newAPR);

    error ZeroAmount();
    error ZeroAddress();
    error NotPendingOwner();
    error InsufficientStake();
    error NoRewards();
    error InvalidAPR();

    constructor(ERC20 _stakingToken, ERC20 _rewardToken) Ownable(msg.sender) {
        stakingToken = _stakingToken;
        rewardToken = _rewardToken;
    }

    uint256 public APR = 10; // Annual Percentage Rate
    uint256 public publicStake;

    function stake(uint256 amount) external nonReentrant whenNotPaused {
        if(amount == 0){
            revert ZeroAmount();
        }
        _updateRewards(msg.sender);
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        stakedBalance[msg.sender] += amount;
        publicStake += amount;
          lastUpdated[msg.sender] = block.timestamp;
        emit Staked(msg.sender, amount);
    }


  function _updateRewards(address user) internal{
      if(stakedBalance[user] > 0){
            uint256 timeElapsed = block.timestamp - lastUpdated[user];
            uint256 reward = (stakedBalance[user] * APR * timeElapsed) / (100 * YEAR);
            pendingRewards[user] += reward;
            lastUpdated[user] = block.timestamp;
            return;
      } else if(stakedBalance[user] == 0){
            lastUpdated[user] = block.timestamp;
            return;
      }
  }

  function withdraw(uint256 amount) external nonReentrant whenNotPaused {
        
        if(amount == 0){
            revert ZeroAmount();
        }

        if(stakedBalance[msg.sender] < amount){
            revert InsufficientStake();
        }

        _updateRewards(msg.sender);

        stakedBalance[msg.sender] -= amount;
        publicStake -= amount;

        stakingToken.safeTransfer(msg.sender, amount);

        lastUpdated[msg.sender] = block.timestamp;
        emit Withdrawn(msg.sender, amount);
  }

  function claimRewards() external nonReentrant whenNotPaused {
        _updateRewards(msg.sender);
        uint256 rewards = pendingRewards[msg.sender];
        if(rewards == 0){
            revert NoRewards();
        }
        pendingRewards[msg.sender] = 0;
        lastUpdated[msg.sender] = block.timestamp;
        IMintableERC20(address(rewardToken)).mint(msg.sender, rewards);
        emit RewardClaimed(msg.sender, rewards);
    }

    function setAPR(uint256 newAPR) external onlyOwner {
        if(newAPR == 0){
            revert InvalidAPR();
        }
        uint256 oldAPR = APR;
        APR = newAPR;
        emit APRupdated(oldAPR, newAPR);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function transferOwnership(address newOwner) public override onlyOwner {
        if(newOwner == address(0)){
            revert ZeroAddress();
        }
        pendingOwner = newOwner;
    }

    function acceptOwnership() external {
        if(msg.sender == pendingOwner){
            _transferOwnership(pendingOwner);
        } else {
            revert NotPendingOwner();
        }
    }
  
}
//SPDX-License-Identifier: MIT

pragma solidity ^0.8.39;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract RewardToken is ERC20, Ownable {

    address public stakingContract;

    error NotStakingContract();
    error ZeroAddress();

    constructor() ERC20("RewardToken", "RWD") Ownable(msg.sender) {
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

   modifier onlyStakingContract() {
        if(msg.sender != stakingContract) {
            revert NotStakingContract();
        }
        _;
    }

    function mint(address to, uint256 amount) external onlyStakingContract {
        _mint(to, amount);
    }

    function setStakingContract(address _stakingContract) external onlyOwner {
        if(_stakingContract == address(0)) {
            revert ZeroAddress();
        }
        stakingContract = _stakingContract;
    }
}
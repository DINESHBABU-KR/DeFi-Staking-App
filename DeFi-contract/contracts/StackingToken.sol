//SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract StakingToken is ERC20, Ownable {
    constructor() ERC20("StakingToken", "STK") Ownable(msg.sender) {
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }
    
    //for testing purpose, minting function is added. 
    // Production we will remove this function and only owner can mint the tokens.
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
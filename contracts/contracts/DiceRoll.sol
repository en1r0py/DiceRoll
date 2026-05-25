// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract DiceRoll {
    struct Roll {
        address player;
        uint8 prediction;
        uint8 result;
        bool won;
        uint256 amount;
        uint256 createdAt;
    }

    Roll[] public rolls;
    uint256 public houseBalance;
    mapping(address => uint256) public totalWon;
    mapping(address => uint256) public totalLost;

    function deposit() external payable { houseBalance += msg.value; }

    function roll(uint8 prediction) external payable returns (uint256) {
        require(prediction >= 1 && prediction <= 6, "Predict 1-6");
        require(msg.value > 0, "Bet required");
        require(houseBalance >= msg.value * 5, "House limit");
        uint8 result = uint8((uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender, rolls.length))) % 6) + 1);
        bool won = (prediction == result);
        rolls.push(Roll(msg.sender, prediction, result, won, msg.value, block.timestamp));
        if (won) {
            uint256 prize = msg.value * 5;
            houseBalance -= prize;
            totalWon[msg.sender] += prize;
            payable(msg.sender).transfer(msg.value + prize);
        } else {
            houseBalance += msg.value;
            totalLost[msg.sender] += msg.value;
        }
        return rolls.length - 1;
    }

    function getRoll(uint256 id) external view returns (Roll memory) { return rolls[id]; }
    function totalRolls() external view returns (uint256) { return rolls.length; }
}

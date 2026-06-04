// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title OpenLetter — Public on-chain letters to any wallet address
contract OpenLetter {
    struct Letter {
        uint256 id;
        address from;
        address to;       // address(0) = open letter to everyone
        string subject;
        string body;
        uint256 timestamp;
    }

    Letter[] public letters;
    mapping(address => uint256[]) public inbox;   // to => letter ids
    mapping(address => uint256[]) public outbox;  // from => letter ids

    event LetterSent(uint256 indexed id, address indexed from, address indexed to, string subject);

    function send(address to, string calldata subject, string calldata body) external returns (uint256) {
        require(bytes(subject).length > 0, "Subject required");
        require(bytes(body).length > 0, "Body required");
        uint256 id = letters.length;
        letters.push(Letter(id, msg.sender, to, subject, body, block.timestamp));
        if (to != address(0)) inbox[to].push(id);
        outbox[msg.sender].push(id);
        emit LetterSent(id, msg.sender, to, subject);
        return id;
    }

    function getInbox(address user) external view returns (uint256[] memory) { return inbox[user]; }
    function getOutbox(address user) external view returns (uint256[] memory) { return outbox[user]; }
    function getLetter(uint256 id) external view returns (Letter memory) {
        require(id < letters.length, "Not found");
        return letters[id];
    }

    function getRecent(uint256 count) external view returns (Letter[] memory) {
        uint256 len = letters.length;
        uint256 n = count > len ? len : count;
        Letter[] memory result = new Letter[](n);
        for (uint256 i = 0; i < n; i++) result[i] = letters[len - 1 - i];
        return result;
    }

    function total() external view returns (uint256) { return letters.length; }
}

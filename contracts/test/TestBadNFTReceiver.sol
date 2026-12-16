// SPDX-License-Identifier: ISC
pragma solidity ^0.8.39;

contract TestBadNFTReceiver {
    fallback() external payable {}

    receive() external payable {}
}

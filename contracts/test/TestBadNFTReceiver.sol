// SPDX-License-Identifier: ISC
pragma solidity ^0.9.0;

contract TestBadNFTReceiver {
    fallback() external payable {}

    receive() external payable {}
}

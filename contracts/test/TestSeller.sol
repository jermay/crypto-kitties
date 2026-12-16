// SPDX-License-Identifier: ISC
pragma solidity ^0.9.0;
import "../IERC721.sol";

/// A contract that sells on the market. Its `receive` writes to storage, so it needs more than the
/// 2,300 gas that `transfer` forwards, and it records who owned `watchedTokenId` when it was paid.
contract TestSeller {
    IERC721 internal _kitties;
    uint256 internal _watchedTokenId;
    bool internal _rejectPayment;

    uint256 public received;
    address public watchedOwnerWhenPaid;

    constructor(IERC721 kitties) {
        _kitties = kitties;
    }

    function setRejectPayment(bool reject) external {
        _rejectPayment = reject;
    }

    function watch(uint256 tokenId) external {
        _watchedTokenId = tokenId;
    }

    receive() external payable {
        require(!_rejectPayment, "payment rejected");
        received += msg.value;
        watchedOwnerWhenPaid = _kitties.ownerOf(_watchedTokenId);
    }
}

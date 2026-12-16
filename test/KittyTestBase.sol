// SPDX-License-Identifier: ISC
pragma solidity ^0.8.39;

import {Test} from "forge-std/Test.sol";

import {KittyContract} from "../contracts/KittyContract.sol";
import {TestKittyFactory} from "../contracts/test/TestKittyFactory.sol";

/**
 * Shared setup for the forge tests (replaces test/kittyUtils.js).
 *
 * The tests deploy the contracts with `new` (after `vm.prank(contractOwner)`, so that account is the
 * Ownable owner). The helpers in contracts/test/ extend the contracts to expose internal state.
 */
abstract contract KittyTestBase is Test {
    /// Test data for one kitty, like the `kitty` objects in the JS tests.
    struct KittyData {
        uint256 kittyId;
        uint256 mumId;
        uint256 dadId;
        uint256 generation;
        uint256 genes;
        uint256 cooldownIndex;
        address owner;
    }

    /// accounts[0..3] in the JS tests. accounts[0] deployed the contracts there, so it is the owner.
    address internal contractOwner = makeAddr("contractOwner");
    address internal account1 = makeAddr("account1");
    address internal account2 = makeAddr("account2");
    address internal account3 = makeAddr("account3");

    /// TestKittyFactory.createKitty for `kitty` (kittyUtils.createKitty).
    function createKitty(TestKittyFactory factory, KittyData memory kitty) internal returns (uint256) {
        return factory.createKitty(kitty.mumId, kitty.dadId, kitty.generation, kitty.genes, kitty.owner);
    }

    /// setApprovalForAll as `kittyOwner` (kittyUtils.setOperator).
    function setOperator(KittyContract kittyContract, address kittyOwner, address operator, bool isApproved)
        internal
    {
        vm.prank(kittyOwner);
        kittyContract.setApprovalForAll(operator, isApproved);
    }
}

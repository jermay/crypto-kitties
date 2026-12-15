// SPDX-License-Identifier: ISC
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";

import {ITestKittyFactory} from "./interfaces/ITestHelpers.sol";
import {IKittyContract} from "./interfaces/IKittyFactory.sol";

/**
 * Shared setup for the forge tests (replaces test/kittyUtils.js).
 *
 * The contracts are Solidity 0.5 and the tests 0.8, so contracts are deployed from their
 * compiled artifacts (`deploy`) and called through the interfaces in test/interfaces/.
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

    /**
     * Deploys a contract from its artifact as `deployer` (msg.sender in its constructor, so the
     * Ownable owner). `artifact` is "File.sol:Contract"; `args` the abi-encoded constructor args.
     * Uses CREATE from this contract rather than deployCode so vm.prank applies.
     */
    function deploy(address deployer, string memory artifact, bytes memory args) internal returns (address addr) {
        bytes memory code = abi.encodePacked(vm.getCode(artifact), args);
        vm.prank(deployer);
        assembly {
            addr := create(0, add(code, 0x20), mload(code))
        }
        require(addr != address(0), string.concat("deploy failed: ", artifact));
    }

    function deploy(address deployer, string memory artifact) internal returns (address) {
        return deploy(deployer, artifact, "");
    }

    /// TestKittyFactory.createKitty for `kitty` (kittyUtils.createKitty).
    function createKitty(ITestKittyFactory factory, KittyData memory kitty) internal returns (uint256) {
        return factory.createKitty(kitty.mumId, kitty.dadId, kitty.generation, kitty.genes, kitty.owner);
    }

    /// setApprovalForAll as `kittyOwner` (kittyUtils.setOperator).
    function setOperator(IKittyContract kittyContract, address kittyOwner, address operator, bool isApproved)
        internal
    {
        vm.prank(kittyOwner);
        kittyContract.setApprovalForAll(operator, isApproved);
    }
}

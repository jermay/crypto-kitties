// SPDX-License-Identifier: ISC
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";

/**
 * Deploys KittyFactory and KittyMarketPlace (replaces the Truffle migrations).
 * The broadcasting account deploys both, so it is the contract owner and the first kitty creator.
 *
 * Run it through `npm run deploy:local`, which also switches Anvil to automine while deploying and
 * writes the addresses to public/contract-addresses.json (from the `returns` in the broadcast file).
 *
 * The contracts are Solidity 0.5 and this script 0.8, so they are deployed from their artifacts.
 */
contract Deploy is Script {
    function run() external returns (address kitty, address market) {
        vm.startBroadcast();
        kitty = create(vm.getCode("KittyFactory.sol:KittyFactory"));
        market = create(abi.encodePacked(vm.getCode("KittyMarketPlace.sol:KittyMarketPlace"), abi.encode(kitty)));
        vm.stopBroadcast();
    }

    function create(bytes memory code) internal returns (address addr) {
        assembly {
            addr := create(0, add(code, 0x20), mload(code))
        }
        require(addr != address(0), "deploy failed");
    }
}

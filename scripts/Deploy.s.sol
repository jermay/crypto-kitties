// SPDX-License-Identifier: ISC
pragma solidity ^0.8.39;

import {Script} from "forge-std/Script.sol";

import {KittyFactory} from "../contracts/KittyFactory.sol";
import {KittyMarketPlace} from "../contracts/KittyMarketPlace.sol";

/**
 * Deploys KittyFactory and KittyMarketPlace (replaces the Truffle migrations).
 * The broadcasting account deploys both, so it is the contract owner and the first kitty creator.
 *
 * Run it through `npm run deploy:local`, which also switches Anvil to automine while deploying and
 * writes the addresses to public/contract-addresses.json (from the `returns` in the broadcast file).
 */
contract Deploy is Script {
    function run() external returns (address kitty, address market) {
        vm.startBroadcast();
        kitty = address(new KittyFactory());
        market = address(new KittyMarketPlace(kitty));
        vm.stopBroadcast();
    }
}

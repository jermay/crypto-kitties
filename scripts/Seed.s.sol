// SPDX-License-Identifier: ISC
pragma solidity ^0.8.39;

import {Script, console} from "forge-std/Script.sol";

import {KittyFactory} from "../contracts/KittyFactory.sol";
import {KittyMarketPlace} from "../contracts/KittyMarketPlace.sol";

/**
 * Seeds the local chain with test data (replaces scripts/seed.js):
 *  - gen 0 kitties with random DNA, created by the contract owner
 *  - some of them put up for sale and some offered for siring on the marketplace
 *  - a pair given to the buyer (Anvil account 1), so a second wallet can breed and buy straight away
 *
 * Run it through `npm run seed:local`, which passes the addresses and accounts and mines each
 * transaction straight away. Safe to run more than once: each run adds more kitties.
 */
contract Seed is Script {
    uint256 internal constant NUM_KITTIES = 8;
    uint256 internal constant NUM_SELL = 3;
    uint256 internal constant NUM_SIRE = 2;
    uint256 internal constant NUM_TO_BUYER = 2;

    function run(address kittyAddress, address marketAddress, address owner, address buyer) external {
        KittyFactory kitty = KittyFactory(kittyAddress);
        KittyMarketPlace market = KittyMarketPlace(marketAddress);
        uint256[NUM_SELL] memory sellPrices = [uint256(0.1 ether), 0.25 ether, 0.5 ether];
        uint256[NUM_SIRE] memory sirePrices = [uint256(0.05 ether), 0.1 ether];

        require(
            kitty.isKittyCreator(owner),
            "owner is not a kitty creator: run against a chain where it deployed the contracts"
        );

        vm.startBroadcast(owner);

        console.log("Creating %s gen 0 kitties as %s...", NUM_KITTIES, owner);
        uint256[NUM_KITTIES] memory ids;
        for (uint256 i = 0; i < NUM_KITTIES; i++) {
            uint256 dna = randomDna();
            ids[i] = kitty.createKittyGen0(dna);
            console.log("  kitty #%s dna %s", ids[i], dna);
        }

        // the marketplace must be an approved operator before offers can be made
        if (!kitty.isApprovedForAll(owner, marketAddress)) {
            kitty.setApprovalForAll(marketAddress, true);
        }

        console.log("Creating sell offers...");
        for (uint256 i = 0; i < NUM_SELL; i++) {
            market.setOffer(sellPrices[i], ids[i]);
            console.log("  kitty #%s for %s wei", ids[i], sellPrices[i]);
        }

        console.log("Creating sire offers...");
        for (uint256 i = 0; i < NUM_SIRE; i++) {
            uint256 id = ids[NUM_SELL + i];
            market.setSireOffer(sirePrices[i], id);
            console.log("  kitty #%s sire rites for %s wei", id, sirePrices[i]);
        }

        console.log("Giving kitties to %s...", buyer);
        for (uint256 i = 0; i < NUM_TO_BUYER; i++) {
            uint256 id = ids[NUM_SELL + NUM_SIRE + i];
            kitty.transferFrom(owner, buyer, id);
            console.log("  kitty #%s", id);
        }

        vm.stopBroadcast();
        console.log("Done.");
    }

    /**
     * Random 16 digit DNA within the ranges the front end supports
     * (see src/components/js/dna.js and the DNA table in the README)
     */
    function randomDna() internal view returns (uint256 dna) {
        dna = color(); // body color
        dna = dna * 100 + color(); // accent color
        dna = dna * 100 + color(); // eye color
        dna = dna * 100 + color(); // ear color
        dna = dna * 10 + vm.randomUint(1, 7); // eye shape
        dna = dna * 10 + vm.randomUint(0, 3); // pattern
        dna = dna * 100 + color(); // pattern color
        dna = dna * 100 + color(); // pattern accent color
        dna = dna * 10 + vm.randomUint(0, 4); // animation
        dna = dna * 10 + vm.randomUint(0, 7); // mysterious
    }

    function color() internal view returns (uint256) {
        return vm.randomUint(10, 99);
    }
}

/* eslint-disable no-console, no-await-in-loop */
/* eslint-env node */
/**
 * Seeds a local chain with test data:
 *  - gen 0 kitties with random DNA, created by the contract owner (accounts[0])
 *  - some of them put up for sale and some offered for siring on the marketplace
 *  - a pair given to accounts[1], so a second wallet can breed and buy straight away
 *
 * Usage: truffle exec scripts/seed.js --network ganache
 * (`npm run seed:local`). Safe to run more than once: each run adds more kitties.
 */
const KittyFactory = artifacts.require('KittyFactory');
const KittyMarketPlace = artifacts.require('KittyMarketPlace');

const NUM_KITTIES = 8;
const SELL_PRICES_ETH = ['0.1', '0.25', '0.5'];
const SIRE_PRICES_ETH = ['0.05', '0.1'];

const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

/**
 * Random 16 digit DNA within the ranges the front end supports
 * (see src/components/js/dna.js and the DNA table in the README)
 */
function randomDna() {
  const color = () => String(randInt(10, 99));
  return [
    color(), // body color
    color(), // accent color
    color(), // eye color
    color(), // ear color
    String(randInt(1, 7)), // eye shape
    String(randInt(0, 3)), // pattern
    color(), // pattern color
    color(), // pattern accent color
    String(randInt(0, 4)), // animation
    String(randInt(0, 7)), // mysterious
  ].join('');
}

const kittyIdFrom = (tx) => {
  const birth = tx.logs.find((log) => log.event === 'Birth');
  return birth.args.kittyId.toString();
};

module.exports = async function seed(callback) {
  try {
    const accounts = await web3.eth.getAccounts();
    const [owner, buyer] = accounts;
    const kitty = await KittyFactory.deployed();
    const market = await KittyMarketPlace.deployed();

    if (!(await kitty.isKittyCreator(owner))) {
      throw new Error(`${owner} is not a kitty creator. Run this against a chain where accounts[0] deployed the contracts.`);
    }

    console.log(`Creating ${NUM_KITTIES} gen 0 kitties as ${owner}...`);
    const ids = [];
    for (let i = 0; i < NUM_KITTIES; i += 1) {
      const dna = randomDna();
      const tx = await kitty.createKittyGen0(dna, { from: owner, });
      const id = kittyIdFrom(tx);
      ids.push(id);
      console.log(`  kitty #${id} dna ${dna}`);
    }

    // the marketplace must be an approved operator before offers can be made
    if (!(await kitty.isApprovedForAll(owner, market.address))) {
      await kitty.setApprovalForAll(market.address, true, { from: owner, });
    }

    const forSale = ids.slice(0, SELL_PRICES_ETH.length);
    const forSire = ids.slice(forSale.length, forSale.length + SIRE_PRICES_ETH.length);
    const toBuyer = ids.slice(forSale.length + forSire.length, forSale.length + forSire.length + 2);

    console.log('Creating sell offers...');
    for (let i = 0; i < forSale.length; i += 1) {
      await market.setOffer(web3.utils.toWei(SELL_PRICES_ETH[i], 'ether'), forSale[i], { from: owner, });
      console.log(`  kitty #${forSale[i]} for ${SELL_PRICES_ETH[i]} ETH`);
    }

    console.log('Creating sire offers...');
    for (let i = 0; i < forSire.length; i += 1) {
      await market.setSireOffer(web3.utils.toWei(SIRE_PRICES_ETH[i], 'ether'), forSire[i], { from: owner, });
      console.log(`  kitty #${forSire[i]} sire rites for ${SIRE_PRICES_ETH[i]} ETH`);
    }

    if (buyer) {
      console.log(`Giving kitties to ${buyer}...`);
      for (let i = 0; i < toBuyer.length; i += 1) {
        await kitty.transferFrom(owner, buyer, toBuyer[i], { from: owner, });
        console.log(`  kitty #${toBuyer[i]}`);
      }
    }

    console.log('Done.');
    callback();
  } catch (err) {
    callback(err);
  }
};

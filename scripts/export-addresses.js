/* eslint-disable no-console */
/* eslint-env node */
/**
 * Writes the deployed contract addresses for the current network to
 * public/contract-addresses.json, keyed by hex chainId, for the front end to load.
 * Other chainIds already in the file are kept.
 *
 * Usage: truffle exec scripts/export-addresses.js --network ganache
 * (run by `npm run deploy:local` after the migrations)
 */
const fs = require('fs');
const path = require('path');

const KittyFactory = artifacts.require('KittyFactory');
const KittyMarketPlace = artifacts.require('KittyMarketPlace');

const OUTPUT_FILE = path.join(__dirname, '..', 'public', 'contract-addresses.json');

function readExisting() {
  try {
    return JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
  } catch (err) {
    return {};
  }
}

module.exports = async function exportAddresses(callback) {
  try {
    const chainId = `0x${Number(await web3.eth.getChainId()).toString(16)}`;
    const kitty = await KittyFactory.deployed();
    const market = await KittyMarketPlace.deployed();

    const addresses = readExisting();
    addresses[chainId] = {
      kitty: kitty.address,
      market: market.address,
    };

    fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(addresses, null, 2)}\n`);
    console.log(`Wrote contract addresses for chainId ${chainId} to ${OUTPUT_FILE}`);
    console.log(`  kitty (KittyFactory):    ${kitty.address}`);
    console.log(`  market (KittyMarketPlace): ${market.address}`);
    callback();
  } catch (err) {
    callback(err);
  }
};

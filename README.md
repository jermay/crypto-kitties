# crypto-kitties
A Crypto Kitties clone. For fun... and maybe food for the Crypto Zombies tutorial! Mwuahahah!

Original project, check them out!<br>
https://www.cryptokitties.co/

### Contracts
The app runs against a local Ganache chain. (It was originally deployed to the Ropsten test net,
which was shut down in 2022, so that deployment and the hosted site are retired.)

### Tech Stack

Contracts: solidity, truffle, ganache

Front End: react, redux, html, CSS, javascript, react-bootstrap, styled-components, redux-sagas

Testing: mocha, chai, truffle-assertions

### Usage

1. Requires an Ethereum wallet like <a href="https://metamask.io/" target="_blank">MetaMask</a>

2. Set up and run the project locally (see [Running the project locally](#running-the-project-locally) below).

3. Make sure your wallet is on the Ganache network. Press the "Connect" button. This will connect the wallet to the app so it can query the blockchain for your kitties.

4. Head over to the Marketplace to get some kitties! Once you have 2 kitties you can breed them and have kittens.

### Academy Kitties DNA

The DNA structure is a 16 digit number with the following breakdown. The Kitten DNA is a random combination of the parent DNA with a chance for a completely random value.

| DNA Digits | Cattribute | Values |
|---|---|---|
|00-01 | Body Color | 10-99 |
|02-03 | Accent Color | 10-99 |
|04-05 | Eye Color | 10-99 |
|06-07 | Ear Color | 10-99 |
| 08 | Eye Shape | 0-7 |
| 09 | Pattern | 0-3 |
| 10-11 | Pattern Color|  10-99 |
| 12-13 | Pattern Accent Color | 10-99 |
| 14 | Animation | 0-4 |
| 15 | Mysterious | 0-7 |

### Cooldown

When parent kitties breed they need time to rest before breeding again. Breed cooldowns are defined below.

https://guide.cryptokitties.co/guide/cat-features/cooldown-speed

| Generation  | Cooldown Name  | Cooldown Time  |
|---|---|---|
| 0, 1 | fast  | 1 minute  |
| 2, 3 | swift | 2 minutes |
| 4, 5 | swift | 5 minutes |
| 6, 7 | snappy | 10 minutes |
| 8, 9 | snappy | 30 minutes |
| 10, 11 | brisk | 1 hour |
| 12, 13 | brisk | 2 hours |
| 14, 15 | plodding | 4 hours |
| 16, 17 | plodding | 8 hours |
| 18, 19 | slow | 16 hours |
| 20, 21 | slow | 24 hours |
| 22, 23 | sluggish | 2 days |
| 24, 25 | sluggish | 4 days |
| 26+ | catatonic | 1 week |

## Running the project locally

1. Have a current Node.js LTS installed
2. Install the Truffle suite globally via `npm install -g truffle`
3. `npm install` to install the project dependencies
4. Run a local ETH blockchain with the Ganache <a href="https://archive.trufflesuite.com/ganache/" target="_blank">graphical interface</a> on port `7545` (the `ganache` network in `truffle-config.js`). Create a new workspace and link the truffle config file `/truffle-config.js` to it.
5. Deploy the contracts: `npm run deploy:local`

   This runs `truffle migrate --reset --network ganache`, then writes the deployed `KittyFactory` and `KittyMarketPlace` addresses to `public/contract-addresses.json` (keyed by chain ID, `0x539` for Ganache), where the app loads them from. The file is not committed, so run this again whenever you redeploy or switch Ganache workspaces.
   To use the Truffle console against Ganache: `truffle console --network ganache`.
6. Optional: seed some test data with `npm run seed:local`. This creates gen 0 kitties as the first Ganache account, puts some up for sale and for siring on the marketplace, and gives two kitties to the second account.
7. In MetaMask, add a network for `http://127.0.0.1:7545` with chain ID `1337`, and import Ganache accounts using their private keys (key icon in the Ganache app). The first account deployed the contracts. It is the contract owner and the only kitty creator, so it sees the Factory and Admin pages.
8. Run the app with `npm start` and open a browser to `http://localhost:3000`

   Until the front end is moved off react-scripts 3, newer Node versions need the legacy OpenSSL provider: `NODE_OPTIONS=--openssl-legacy-provider npm start` (bash) or `$env:NODE_OPTIONS="--openssl-legacy-provider"; npm start` (PowerShell).

#### Bootcamp project template
https://github.com/Ivan-on-Tech-Academy/academy-kitties-template/tree/master

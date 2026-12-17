# crypto-kitties
A Crypto Kitties clone. For fun... and maybe food for the Crypto Zombies tutorial! Mwuahahah!

Original project, check them out!<br>
https://www.cryptokitties.co/

### Contracts
The app runs against a local Anvil chain. (It was originally deployed to the Ropsten test net,
which was shut down in 2022, so that deployment and the hosted site are retired.)

### Tech Stack

Contracts: solidity, foundry (forge, anvil)

Front End: vite, react, viem, redux, html, CSS, javascript, react-bootstrap, styled-components, redux-sagas

Testing: forge tests (Solidity), Playwright (front-end smoke tests)

### Usage

1. Requires an Ethereum wallet like <a href="https://metamask.io/" target="_blank">MetaMask</a>

2. Set up and run the project locally (see [Running the project locally](#running-the-project-locally) below).

3. Make sure your wallet is on the local network (chain ID 1337). Press the "Connect" button. This will connect the wallet to the app so it can query the blockchain for your kitties.

4. Head over to the Marketplace to get some kitties! Once you have 2 kitties you can breed them and have kittens.

### Academy Kitties DNA

The DNA structure is a 16 digit number with the following breakdown. The Kitten DNA is a random combination of the parent DNA with a chance for a completely random value.

| DNA Digits | Cattribute | Values |
|---|---|---|
|00-01 | Body Color | 10-99 |
|02-03 | Accent Color | 10-99 |
|04-05 | Eye Color | 10-99 |
|06-07 | Ear Color | 10-99 |
| 08 | Eye Shape | 1-7 |
| 09 | Pattern | 0-3 |
| 10-11 | Pattern Color|  10-99 |
| 12-13 | Pattern Accent Color | 10-99 |
| 14 | Animation | 0-4 |
| 15 | Mysterious | 0-7 |

`createKittyGen0` rejects DNA with a value outside these ranges ("invalid dna").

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

1. Have a current Node.js LTS and Git installed (on Windows, Git for Windows: the Foundry install needs its `sh`).
2. Clone with the submodules (`git clone --recurse-submodules`), or run `git submodule update --init` in an existing clone. The contract tests need `lib/forge-std`.
3. `npm install` to install the project dependencies.
4. `npm run foundry:install` installs <a href="https://getfoundry.sh/" target="_blank">Foundry</a> (forge, cast, anvil) into `.foundry/` in the project. Nothing is installed globally; run the tools through npm: `npm run forge -- <args>`, `npm run cast -- <args>`.
5. Start the local chain in its own terminal: `npm run chain:local`

   This runs Anvil on `127.0.0.1:7545` with chain ID `1337`, mining a block every 5 seconds. The chain is saved to `.anvil/` and picks up where it left off next time; `npm run chain:local -- --fresh` starts a new, empty chain. Anvil prints its test accounts and their private keys when it starts.
6. Deploy the contracts: `npm run deploy:local`

   This deploys `KittyFactory` and `KittyMarketPlace` as the first Anvil account, then writes their addresses to `public/contract-addresses.json` (keyed by chain ID, `0x539`), where the app loads them from. The file is not committed, so run this again after starting a fresh chain.
7. Optional: seed some test data with `npm run seed:local`. This creates gen 0 kitties as the first account, puts some up for sale and for siring on the marketplace, and gives two kitties to the second account.
8. In MetaMask, add a network for `http://127.0.0.1:7545` with chain ID `1337`, and import Anvil accounts using the private keys Anvil printed. The first account deployed the contracts. It is the contract owner and the only kitty creator, so it sees the Factory and Admin pages. After a fresh chain, clear the account's activity in the wallet (MetaMask: Settings > Advanced > Clear activity tab data) so its nonce starts again at 0.
9. Run the app with `npm start` (Vite dev server) and open a browser to `http://localhost:3000`. `npm run build` builds the front end into `dist/`.

### Contract tests

`npm test` runs the forge tests in `test/*.t.sol` (`npm run forge -- test -vvv` for traces on failures). Contracts, tests and scripts are Solidity 0.9 (one compiler version, `solc_version` in `foundry.toml`); the tests deploy the contracts with `new`, using the helpers in `contracts/test/` where they need internal state.

### Front-end tests

Playwright smoke tests in `e2e/` click through the app in a headless Chromium: connect, My Kitties, breeding (including the cooldown), buying a sire offer, and buying and selling on the Marketplace.

1. Once: `npm run e2e:install` downloads Chromium into `.playwright/` in the project (about 1 GB; nothing is installed globally). Foundry must be installed too (`npm run foundry:install`).
2. `npm run e2e` runs the tests headless. `npm run e2e:ui` opens Playwright's UI to run them one by one and watch them in the browser. After a failure, `playwright-report/` has the report, with a screenshot and a trace for each failed test.

The tests don't need your dev chain, dev server or wallet, and don't change them:

- They start their own Anvil on port `8546` (automine: each transaction is mined right away), deploy and seed it with the same scripts as above, and stop it afterwards. Their contract addresses go to `e2e/.out/`, not `public/`.
- Playwright starts its own Vite dev server on port `3100`, also while `npm start` is running.
- Instead of MetaMask, each page gets a small injected `window.ethereum` that forwards requests to the test Anvil. Anvil's test accounts are unlocked, so it sends transactions without keys.
- Each test starts from the freshly seeded chain (snapshot before, revert after), and the page's clock starts at chain time so cooldowns show correctly.

Set `E2E_RPC_PORT` or `E2E_APP_PORT` if those ports are taken.

#### Bootcamp project template
https://github.com/Ivan-on-Tech-Academy/academy-kitties-template/tree/master

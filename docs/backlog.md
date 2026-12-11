# Backlog

Known bugs and improvements that aren't started yet. Each item gets its own branch when it's picked up.
When an item is done, delete it here; the PR is the record.

Status: ☐ not started · ◐ in progress

## Bugs

### Siring: sire offers in the breeding view don't fill in the breed UI ☐
Choosing a sire only fills in the dad slot when you come from the Marketplace
(`CatAction.jsx` dispatches `sireOfferSelected`). Picking a kitty from the "Sire offers" list on the
breeding page should do the same.
Pointers: `src/components/breed/BreedPage.jsx` (`BreedListType.sire`, `approveParent`),
`src/components/breed/breedSlice.js` (`setParent`, `sireOfferSelected`).

### Siring: breed state isn't reset when switching views ☐
After a successful breed, the success view stays. Buying a sire from the Marketplace then lands on the old
success view, so nothing happens. `breedReset` is only dispatched from a button on the breeding page.
Fix: reset when navigating into or out of the breeding page (or when `sireOfferSelected` fires).

### Siring: "Give them some privacy" reverts with an approval error ☐
No approval is asked for. `KittyMarketPlace.buySireRites` calls `breed` from the marketplace contract, and
`breed` has `onlyApproved(_mumId)`, so the marketplace must be an approved operator for the buyer's mum
kitty (`setApprovalForAll(market, true)`). The sell flow already asks for this (`ApproveMarket.jsx`); the sire
purchase (`BreedPage.jsx`, `breedSaga.js` `onSire`) doesn't.
Fix: check `isApprovedForAll(buyer, market)` before `buySireRites` and show the approval step if needed.

### Contract tests: 5 failing, one hangs for 5 minutes ◐
`truffle test`: 124 passing, 5 failing. A `before each` hook sometimes hangs until a 5-minute timeout.
Mostly un-awaited async calls in the tests (`forEach(async ...)`), plus a wrong revert message.
Also: `contracts/test/TestKitttyMarketPlace.sol` imports `../KittyMarketplace.sol` (wrong case; the file is
`KittyMarketPlace.sol`), which gives a "Duplicate contract names found" warning on Windows.

### Contract: transfer and approval bugs ◐
Found while triaging the tests above. `KittyContract.transfer` passes `msg.sender` as `_from`, so a transfer by
an approved address or operator changes the wrong account's kitty count. The per-kitty approval isn't
cleared when a kitty changes owner (ERC-721 requires it). `KittyFactory.kittiesOf` uses `||` instead of `&&`
in its loop, so a wrong kitty count makes it run out of gas.

## Improvements

### Contract: validate DNA in `createKittyGen0` ☐
Gen-0 kitties can still be created with out-of-range DNA. Their kittens come out valid (`_mixDna` maps every
gene into range), but the gen-0 kitty itself doesn't. The front end's factory only produces valid DNA.

### Dev tooling: faster `deploy:local` / `seed:local` with interval mining ☐
With Ganache mining a block every 5 s, every transaction in deploy and seed waits for the next block.
Ganache 7 can't switch automine at runtime, but it accepts `evm_mine`, which mines a block right away.
Idea: a wrapper script that calls `evm_mine` every ~100 ms while it runs `truffle migrate` / `truffle exec`.
Would go away if we move to Anvil (see next item).

### Dev tooling: replace Truffle + Ganache ☐
Both are sunset (no more releases). Options: Foundry (Anvil as the local chain; `anvil --block-time 5`, and
`evm_setAutomine` / `evm_setIntervalMining` switch mining mode at runtime) or Hardhat. Affects
`truffle-config.js`, migrations, `scripts/`, npm scripts, and the tests (Truffle's `contract()` / `artifacts`).
Big change: needs its own spec.

### Dependencies: remaining `npm audit` findings ☐
7 moderate, all ESLint 7 dev tooling. The fix needs ESLint 9+ (flat config), which `eslint-config-airbnb`
doesn't support. Needs a different lint config.

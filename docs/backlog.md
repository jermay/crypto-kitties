# Backlog

Bugs and planned work are tracked in [GitHub Issues](https://github.com/jermay/crypto-kitties/issues).
Each issue gets its own branch when it's picked up; write `Fixes #N` in the PR description so the issue
closes when the PR is merged.

Open as of 2026-12-16 (#63 is fixed on `fix/single-transaction` and closes when that PR is merged):

| Issue | Title | Labels |
|---|---|---|
| #63 | Multiple simultaneous trans state inconsistency | bug, UI |
| #100 | Contract: validate DNA in `createKittyGen0` | enhancement, Contract |
| #108 | Contracts: upgrade Solidity 0.5.12 → 0.8 (after #102) | enhancement, Contract |

## Ideas (not ready for an issue yet)
Add rough ideas here; open an issue once one is clear enough to work on.

- **Testnet: transactions that hang** (if testnet support comes back). A transaction with too low a gas
  price can stay pending for a long time. Since #63 the app gives up waiting after 2 minutes
  (`TRANSACTION_TIMEOUT_MS`) and unlocks, but the transaction is still pending in the wallet. Ideas: show
  its hash / a block explorer link, keep watching it in the background, guide the user to speed up or cancel
  it in the wallet (replacement transactions change the hash).
- **`KittyMarketplaceService.unsubscribe` never finds the callback**: `marketSubscriptions.findIndex(callback)`
  uses the callback as a predicate; should be `indexOf(callback)`. No visible effect today (the market channel
  is never closed).
- **`sireKitty` thunk prefix is `offer/sireKitty`**, the other offer thunks use `offers/…`, so
  `offerRejectedActionMatcher` (offerSaga) misses its rejections. Harmless today; rename for consistency
  (also changes the action type the toast watcher uses, via `typePrefix`).
- **`dispatchAlertOnEventMatch` (offerSaga) stops on any `offers/*/rejected`**, not just its own request,
  e.g. a failed `getOffers` reload drops the "Successfully purchased" message of a pending buy. Match the
  thunk's requestId instead.
- **A timed-out breed that is mined later shows no birth view**: the breed saga stopped waiting at the timeout,
  so the breed page stays at READY with parents now on cooldown (the kitten does appear in My Kitties).
- **Cat Factory: the design resets when leaving the page** (local component state), also while its create
  transaction is pending; the birth alert still shows the new kitten. Cosmetic.
- **Redux Toolkit: `extraReducers` object notation is deprecated** (warning on every page load, removed in
  RTK 2): switch catSlice, offerSlice, walletSlice, kittyCreatorSlice to the builder callback.

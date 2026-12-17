# Backlog

Bugs and planned work are tracked in [GitHub Issues](https://github.com/jermay/crypto-kitties/issues).
Each issue gets its own branch when it's picked up; write `Fixes #N` in the PR description so the issue
closes when the PR is merged.

Open as of 2026-12-17: none (#100 is fixed on `feat/gen0-dna-validation` and closes when that PR is merged).

## Ideas (not ready for an issue yet)
Add rough ideas here; open an issue once one is clear enough to work on.

- **Testnet: transactions that hang** (if testnet support comes back). A transaction with too low a gas
  price can stay pending for a long time. Since #63 the app gives up waiting after 2 minutes
  (`TRANSACTION_TIMEOUT_MS`) and unlocks, but the transaction is still pending in the wallet. Ideas: show
  its hash / a block explorer link, keep watching it in the background, guide the user to speed up or cancel
  it in the wallet (replacement transactions change the hash).
- **A timed-out breed that is mined later shows no birth view**: the breed saga stopped waiting at the timeout,
  so the breed page stays at READY with parents now on cooldown (the kitten does appear in My Kitties).
- **`forge lint contracts` findings** (33 warnings, from before the 0.9 upgrade; `lint_on_build` is off):
  unsafe-typecast 20 (the narrowing casts, e.g. `uint16(...)`), missing-events-access-control 8 (approval and
  kitty creator state changes without an event), locked-ether 1, block-timestamp 1 (cooldowns: fine for a
  demo), arbitrary-send-eth 1 (paying the seller: by design). Fix or silence each with a reason, then turn
  `lint_on_build` on.
- **Cat Factory: the sliders don't follow Default Kitty / Random Kitty.** `CatSettings` renders the range
  inputs with `defaultValue` (uncontrolled), so after those buttons the cat and the value badges change but the
  slider handles stay where they were. Fix: controlled `value`. Also its labels use `htmlFor="formControlRange"`,
  so no slider has an accessible name (the e2e uses `#eyeShape`).
- **Cat Factory: Random Kitty never picks a gene's max value** (`CatModel.getRandom`:
  `Math.floor(Math.random() * (max - min)) + min`), e.g. never eye shape 7 or colour 99.
- **Gas: gene tables as packed constants** (for a gas optimization pass). `_geneRanges()` builds three
  `uint256[10]` memory arrays on every call; the gen-0 DNA check adds ~18.8k gas to `createKittyGen0`.
  Measured (optimizer off): memory arrays 24.6k per check, packed `constant`s (one byte per gene, shift +
  mask, no `10**size`) 14.3k, storage arrays 86k (30 cold `SLOAD`s, never this). Trade-off: hex tables are
  harder to read. `_mixDna` uses the same tables. Also worth trying: turning the optimizer on.

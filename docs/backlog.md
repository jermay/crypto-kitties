# Backlog

Bugs and planned work are tracked in [GitHub Issues](https://github.com/jermay/crypto-kitties/issues).
Each issue gets its own branch when it's picked up; write `Fixes #N` in the PR description so the issue
closes when the PR is merged.

Open as of 2026-12-17 (from a front-end UI/UX review; the smaller findings are the "UI polish" idea below).
#118 is fixed on `fix/breed-empty-list` and closes when that PR is merged.

| Issue | Title | Labels |
|---|---|---|
| #118 | Breed page: Set as Mum / Dad on an empty list crashes the app | bug, UI |
| #119 | Sell / Sire offers: validate the price, confirm a zero price | bug, UI |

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
- **Gas: gene tables as packed constants** (for a gas optimization pass). `_geneRanges()` builds three
  `uint256[10]` memory arrays on every call; the gen-0 DNA check adds ~18.8k gas to `createKittyGen0`.
  Measured (optimizer off): memory arrays 24.6k per check, packed `constant`s (one byte per gene, shift +
  mask, no `10**size`) 14.3k, storage arrays 86k (30 cold `SLOAD`s, never this). Trade-off: hex tables are
  harder to read. `_mixDna` uses the same tables. Also worth trying: turning the optimizer on.
- **UI polish** (from the 2026-12-17 review; small, can be done together):
  - Cooldown text reads "Ready to breedin a minute" (`CatFeatures.jsx`: JSX line break drops the space).
  - Expanding a kitty card (Accordion collapse) logs the `findDOMNode` StrictMode error, like the factory's
    Fade did: an e2e test that opens a card fails on it.
  - Transaction toasts are `position: absolute` at one spot: off-screen when scrolled down, and a new toast
    covers a failed one (failed toasts stay until closed).
  - Empty states: the Marketplace shows nothing when there are no offers; My Kitties probably shows
    "You have no kittes!" while the kitties are still loading.
  - The approval prompt before a Sire offer uses the sell text ("In order to sell your kitties...").
  - Admin page: no address validation before sending, the input isn't cleared after Add, Remove ("X") has no
    confirmation.
  - Copy: "freinds", "geneneration zero Kittes", "kittes", "adpot", "Cogratulations", "Suprised" (eye shape
    name); header logo `alt="React"`; the same-parent error is white on yellow (low contrast).

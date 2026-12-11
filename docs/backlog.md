# Backlog

Bugs and planned work are tracked in [GitHub Issues](https://github.com/jermay/crypto-kitties/issues).
Each issue gets its own branch when it's picked up; write `Fixes #N` in the PR description so the issue
closes when the PR is merged.

Open as of 2026-12-11:

| Issue | Title | Labels |
|---|---|---|
| #97 | Contract: transfer by an approved address uses the wrong "from"; approval not cleared; kittiesOf loop | bug, Contract |
| #79 | Sire breed Issue ("sender not kitty owner OR approved" when buying sire rites) | bug, UI |
| #98 | Siring: sire offers in the breeding view don't fill in the breed UI | bug, UI |
| #99 | Siring: breed state isn't reset when switching views | bug, UI |
| #100 | Contract: validate DNA in `createKittyGen0` | enhancement, Contract |
| #101 | Dev tooling: faster `deploy:local` / `seed:local` with interval mining | enhancement |
| #102 | Replace Truffle + Ganache (both sunset) | enhancement, dependencies |
| #103 | Dependencies: remaining `npm audit` findings (ESLint 7) | dependencies |
| #105 | Front end: Playwright smoke tests for breed, sire and marketplace flows | enhancement |

## Ideas (not ready for an issue yet)
_None right now._ Add rough ideas here; open an issue once one is clear enough to work on.

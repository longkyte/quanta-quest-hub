# Quanta Quest Hub

**Onchain quests, daily check-ins and streaks for projects building on QMS.**

Quanta Quest Hub is a retention layer for the QMS ecosystem: any project can publish quests, users check in every day to build a streak, and all points live in one onchain ledger with a shared leaderboard. Every check-in is a real transaction on QMS Testnet 2 — proof of activity, not screenshots.

Built for the **QMS Builder Program, Cohort II** (core infrastructure / ecosystem tooling track). Applications close **31 Dec 2026, 13:00 UTC**.

![Quanta Quest Hub demo](docs/screenshot.png)

## Why QMS, why now

- QMS Testnet 2 is live with post-quantum finality, but community points and campaigns still live in Discord (challenges, engage, raffles, AMA, streaks). There is no quest/check-in dashboard on the web yet — Quest Hub fills that gap for every project at once.
- Cohort I already covers AI agents, multisig, payments, lending and wallets. Those projects need returning users; Quest Hub is the shared retention layer on top of them instead of another competing wallet or lending app.
- Long term, check-ins and claims are exactly the kind of everyday signing that should move to **post-quantum smart accounts (ERC-4337)** when QMS opens them. Quest Hub is designed to adopt PQ smart accounts as its signing layer.

## What's in the MVP

| Piece | What it does |
| --- | --- |
| `contracts/QuestRegistry.sol` | Quest catalogue + unified points ledger. Any project wallet creates quests; users complete each quest once; trusted modules award points; `getLeaderboard()` ranks everyone. |
| `contracts/DailyCheckIn.sol` | One check-in per UTC day, streak tracking, streak bonus (10 base + up to 14 bonus points), credits the registry so quests and check-ins share one leaderboard. |
| `app/` | Zero-build web demo: live QMS chain status from the public RPC, wallet connect with one-click "add QMS Testnet", profile (points / streak / rank / balance), quest grid with filters, leaderboard. |
| `scripts/deploy.js` | Deploys both contracts to QMS Testnet 2, wires the awarder permission, seeds 5 sample quests, writes addresses into `app/config.js`. |
| `test/` | Hardhat tests: quest lifecycle, award permissions, streak build/reset, leaderboard ordering. |

**Onchain mode (default).** `app/config.js` contains the deployed Testnet 2 addresses, so the UI reads and writes the contracts directly. Clearing those addresses switches it to a clearly-labelled demo mode with locally simulated points/streak/leaderboard.

## Network details (verified)

From the official docs at <https://docs.qms.finance/onboarding/>:

| Field | Value |
| --- | --- |
| Network name | QMS Testnet |
| Chain ID | `19480` (`0x4c18`) |
| RPC URL | `https://rpc.testnet.qms.finance` |
| Currency symbol | QMS |
| Block explorer | <https://testnet.qmsscan.io> |
| Faucet | <https://faucet.testnet.qms.finance> |

Testnet QMS has no monetary value.

## Quick start

Requirements: Node.js 20+.

```bash
npm install
npm test          # compile + run contract tests
npm run demo      # serve the web demo at http://localhost:5173
```

Open <http://localhost:5173>, click **Connect wallet** (MetaMask / Rabby / OKX), approve adding QMS Testnet, and try the daily check-in and quests in demo mode.

## Deployed on QMS Testnet 2

Deployed 22 Dec 2026 via Remix + MetaMask (owner-signed), Sourcify-verified, 5 sample quests seeded, daily check-in tested onchain:

- **QuestRegistry:** [`0x896b14959401A5846D8C182921919271DcBC27Ab`](https://testnet.qmsscan.io/address/0x896b14959401A5846D8C182921919271DcBC27Ab)
- **DailyCheckIn:** [`0x5bC49d40ba2fF976731B5e700840808e43B7D3Fc`](https://testnet.qmsscan.io/address/0x5bC49d40ba2fF976731B5e700840808e43B7D3Fc)

`app/config.js` already points at these addresses, so the demo runs in onchain mode. To redeploy your own copy, full step-by-step: [`docs/deploy-guide.md`](docs/deploy-guide.md). **Never share your private key or seed phrase with anyone.**

- **Recommended (Remix + browser wallet):** compile both contracts in Remix (Solidity 0.8.24), deploy via Injected Provider on chain 19480, call `setAwarder`, seed quests, then put the two public addresses into `app/config.js`. No private key leaves your wallet.
- **Alternative (local Hardhat):** on your own machine only, set `PRIVATE_KEY` (testnet-only wallet) as a local environment variable — never commit it (`.env` is gitignored), never paste it into chat — then `npm run deploy:qms`. The script deploys both contracts, authorizes check-in awards, seeds 5 sample quests, and writes both addresses to `app/config.js`.

Then run `npm run demo` again — the banner switches to **Onchain mode** and every check-in/quest becomes a QMS transaction you can verify on [QMSScan](https://testnet.qmsscan.io).

## Demo video

A 60–90 second walkthrough script is in [`docs/demo-video.md`](docs/demo-video.md): live chain status → connect wallet → daily check-in → complete a quest → leaderboard → QMSScan transaction proof. Record it after deploying so the transaction hash on screen is real.

## Tests & CI

```bash
npm run compile   # Solidity 0.8.24, optimizer on
npm test          # 4 Hardhat tests, all passing
```

GitHub Actions (`.github/workflows/ci.yml`) runs install → compile → test on every push and pull request.

## 90-day plan

- **Days 1–30 — MVP on Testnet 2.** Deploy contracts, 3–5 sample quests, invite QMS Discord users to test, fix issues from feedback, publish the demo + video.
- **Days 31–60 — Project SDK/API.** Let QMS projects create quests programmatically; Discord/X task verification with signed attestations; basic anti-sybil (per-wallet limits, cooldowns, wallet-history checks).
- **Days 61–90 — Post-quantum accounts & retention analytics.** Integrate PQ smart accounts when QMS opens them; project dashboard for retention/streak analytics; mainnet readiness.

## Honest limitations of the MVP

- Quest completion is self-claimed in the MVP (suited to onchain-verifiable and demo quests). Offchain verification (Discord/X) with signed attestations is a Days 31–60 item, and the contract is structured so attestations gate `completeQuest` without changing the points ledger.
- `getLeaderboard()` sorts onchain in a view call — fine at testnet scale; an indexer takes over for mainnet scale.
- Contracts are unaudited testnet code. Do not use with real funds.

## License

[MIT](LICENSE)

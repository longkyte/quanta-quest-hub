# Deploy Quanta Quest Hub on QMS Testnet 2 — safe guide

You sign everything yourself with your own wallet. **Never send your private
key or seed phrase to anyone, including in chat.** After deploying, only
share the public contract addresses / transaction hashes.

Network (verified from https://docs.qms.finance/onboarding/):

| Field | Value |
| --- | --- |
| Network name | QMS Testnet |
| Chain ID | `19480` (`0x4c18`) |
| RPC URL | `https://rpc.testnet.qms.finance` |
| Currency symbol | QMS |
| Block explorer | https://testnet.qmsscan.io |
| Faucet | https://faucet.testnet.qms.finance |

Use a **testnet-only wallet** (a fresh account in OKX / Rabby / MetaMask that
holds no real funds). You have already claimed faucet QMS — make sure the
faucet funds are in the same account you deploy from.

## Option A (recommended): Remix + browser wallet — no private key anywhere

1. Add QMS Testnet to your wallet (chain 19480, RPC above), switch to it,
   confirm the faucet balance shows.
2. Open https://remix.ethereum.org → create `QuestRegistry.sol` and
   `DailyCheckIn.sol`, paste the contents from `contracts/` in this repo.
3. Solidity Compiler tab: version **0.8.24**, enable optimization (200 runs),
   compile both files.
4. Deploy & Run tab: Environment = **Injected Provider** (your browser
   wallet). Confirm the account and chain 19480 shown in Remix.
5. Deploy `QuestRegistry` (no constructor arguments). Approve in wallet.
   Copy the deployed address.
6. Deploy `DailyCheckIn` with constructor argument = the QuestRegistry
   address from step 5. Approve in wallet. Copy its address.
7. In Remix, open the deployed `QuestRegistry` instance → call
   `setAwarder(<DailyCheckIn address>, true)`. Approve in wallet.
8. (Optional, recommended) Seed sample quests via `createQuest` on
   QuestRegistry — same 5 quests as `scripts/deploy.js`:
   - "First steps on QMS" / "Add QMS Testnet (chain 19480) to your wallet and claim faucet QMS." / "onchain" / 50
   - "Daily GM streak" / "Check in 3 days in a row on Quanta Quest Hub." / "community" / 100
   - "Explore QMSScan" / "Open a finalized block on the QMS explorer and share what finality means." / "community" / 40
   - "Try a QMS dApp" / "Make one transaction in any QMS Testnet 2 ecosystem app." / "onchain" / 120
   - "Builder feedback" / "Ship feedback or a bug report for a Cohort II project in Discord." / "builder" / 200
9. Verify both addresses on https://testnet.qmsscan.io and do one test
   check-in via `DailyCheckIn.checkIn()`.
10. Send back **only**: QuestRegistry address, DailyCheckIn address, and
    (optionally) the deploy tx hashes. They go into `app/config.js` and the
    application draft.

## Option B: local Hardhat script (private key stays on your machine)

Only if you run this on your own computer. The key is read from a local
environment variable, never committed (`.env` is gitignored), and never
typed into chat:

```bash
cd quanta-quest-hub
npm install
# PowerShell:  $env:PRIVATE_KEY="0x..."   (testnet-only wallet)
# bash/zsh:    export PRIVATE_KEY=0x...
npm run deploy:qms
```

The script deploys both contracts, wires the awarder, seeds the 5 quests,
and writes addresses into `app/config.js` automatically. Then run
`npm run demo` — the banner should switch to **Onchain mode**.

## After deploy

1. Fill `app/config.js` with the two addresses (Option B does this for you).
2. Push the repo to your GitHub; check the CI workflow passes.
3. Host `app/` (e.g. GitHub Pages) for a public demo link.
4. Record the demo video using `docs/demo-video.md`.
5. Update the Links section in `docs/builder-application-draft.md`, then
   submit the form yourself before **20:00, 31 Dec 2026 (Vietnam)**.

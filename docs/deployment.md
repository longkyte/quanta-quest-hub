# Deployment — QMS Testnet 2

Deployed 22 Dec 2026 via Remix + MetaMask, signed by the project owner.
Solidity 0.8.24, optimizer 200. Both contracts Sourcify-verified in Remix.

Network: QMS Testnet, chain ID 19480 · RPC https://rpc.testnet.qms.finance · Explorer https://testnet.qmsscan.io

## Contracts

- QuestRegistry: [0x896b14959401A5846D8C182921919271DcBC27Ab](https://testnet.qmsscan.io/address/0x896b14959401A5846D8C182921919271DcBC27Ab)
- DailyCheckIn: [0x5bC49d40ba2fF976731B5e700840808e43B7D3Fc](https://testnet.qmsscan.io/address/0x5bC49d40ba2fF976731B5e700840808e43B7D3Fc)

## Transactions (all successful)

| Step | Block | Tx |
| --- | --- | --- |
| Deploy QuestRegistry | 190606 | `0xd79d58217a4e10107135a880d7fcc17b318bf2d7f92b721c0256c20219220fb3` |
| Deploy DailyCheckIn | 190620 | `0x3547c36489e1a5b8caf9e3335caa9dc62b017682337350009e566e59add8594b` |
| setAwarder(DailyCheckIn, true) | 190634 | `0x5b543aa5dbdc74ad71bce6d468b376dad3e650b1d1d0dec70a70f138d0c28152` |
| Quest 1 "First steps on QMS" (50 pts) | 190640 | `0x070eef53060285b330d93f7fcabc1bcf03a082f8bd6f90c49d6c4479914a0989` |
| Quest 2 "Daily GM streak" (100 pts) | 190653 | `0xfeae331a40574395157ca19645feaa6915134604246b451f538cec53813adb4d` |
| Quest 3 "Explore QMSScan" (40 pts) | 190659 | `0xf15146aeea894384327f68cc4f6c6dd35672c22b9586bb1e6ae0a8bc321cc965` |
| Quest 4 "Try a QMS dApp" (120 pts) | 190663 | `0x5c2a5375a9d3cedb6c89b371efded63c05721b7a1c0ed6fe82168c1af3e6d08d` |
| Quest 5 "Builder feedback" (200 pts) | 190668 | `0x9cc4d18296d5f50892711e119dac6a6b5b595da8aa697b36d6d4457365663831` |
| Test DailyCheckIn.checkIn() | 190673 | `0xbe9fdf5a95c0d0991368901e301136b673f1725240b86ba48bea8813a869416f` |

## Verified state after deploy

- `questCount = 5`
- `isAwarder(DailyCheckIn) = true`
- Deployer wallet after test check-in: points 12, streak 1, total check-ins 1

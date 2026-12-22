require("@nomicfoundation/hardhat-chai-matchers");
require("@nomicfoundation/hardhat-ethers");

/** QMS Testnet 2 network details verified from https://docs.qms.finance/onboarding/ */
const QMS_RPC = process.env.QMS_RPC_URL || "https://rpc.testnet.qms.finance";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  networks: {
    qmsTestnet: {
      url: QMS_RPC,
      chainId: 19480,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
};

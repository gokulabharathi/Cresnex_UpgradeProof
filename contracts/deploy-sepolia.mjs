import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { ethers } = require("../frontend/node_modules/ethers");

const RPC_URL = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const PRIVATE_KEY = process.env.SEPOLIA_PRIVATE_KEY;

if (!PRIVATE_KEY) {
  console.error("ERROR: Set SEPOLIA_PRIVATE_KEY environment variable before running deploy-sepolia.mjs");
  process.exit(1);
}

const artifacts = JSON.parse(fs.readFileSync("contracts/artifacts.json", "utf8"));

async function main() {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  const network = await provider.getNetwork();
  console.log(`Deploying with ${wallet.address} on chainId ${network.chainId}...`);

  const TimelockFactory = new ethers.ContractFactory(artifacts.TimelockManager.abi, artifacts.TimelockManager.bytecode, wallet);
  const timelock = await TimelockFactory.deploy(10); // 10s demo minDelay
  await timelock.waitForDeployment();
  const timelockAddr = await timelock.getAddress();
  console.log("TimelockManager:", timelockAddr);

  const signers = [
    wallet.address,
    "0x8b32A2981329C1E19d7d4F0c13f640e340F5E890",
    "0x3F17b3C5e378A6d2460621A5cE4122d640f098F2",
  ];
  const GateFactory = new ethers.ContractFactory(artifacts.UpgradeGate.abi, artifacts.UpgradeGate.bytecode, wallet);
  const gate = await GateFactory.deploy(timelockAddr, signers, 1);
  await gate.waitForDeployment();
  const gateAddr = await gate.getAddress();
  console.log("UpgradeGate:", gateAddr);

  const txSet = await timelock.setUpgradeGate(gateAddr);
  await txSet.wait();
  console.log("TimelockManager.setUpgradeGate tx:", txSet.hash);

  const V1Factory = new ethers.ContractFactory(artifacts.MockVaultV1.abi, artifacts.MockVaultV1.bytecode, wallet);
  const v1 = await V1Factory.deploy();
  await v1.waitForDeployment();
  const v1Addr = await v1.getAddress();
  console.log("MockVaultV1:", v1Addr);

  const V2Factory = new ethers.ContractFactory(artifacts.MockVaultV2.abi, artifacts.MockVaultV2.bytecode, wallet);
  const v2 = await V2Factory.deploy();
  await v2.waitForDeployment();
  const v2Addr = await v2.getAddress();
  console.log("MockVaultV2:", v2Addr);

  const v1Iface = new ethers.Interface(artifacts.MockVaultV1.abi);
  const initData = v1Iface.encodeFunctionData("initialize", [wallet.address]);

  const ProxyFactory = new ethers.ContractFactory(artifacts.CresnexProxy.abi, artifacts.CresnexProxy.bytecode, wallet);
  const proxy = await ProxyFactory.deploy(v1Addr, gateAddr, initData);
  await proxy.waitForDeployment();
  const proxyAddr = await proxy.getAddress();
  console.log("CresnexProxy:", proxyAddr);

  const envContent = [
    `NEXT_PUBLIC_UPGRADE_GATE_ADDRESS=${gateAddr}`,
    `NEXT_PUBLIC_TIMELOCK_ADDRESS=${timelockAddr}`,
    `NEXT_PUBLIC_PROXY_ADDRESS=${proxyAddr}`,
    `NEXT_PUBLIC_V1_ADDRESS=${v1Addr}`,
    `NEXT_PUBLIC_V2_ADDRESS=${v2Addr}`,
  ].join("\n");
  fs.writeFileSync("frontend/.env.local", envContent + "\n");
  console.log("\nSaved deployed addresses to frontend/.env.local!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

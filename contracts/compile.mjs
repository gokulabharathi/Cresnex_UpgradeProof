import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const solc = require("solc");

const srcDir = path.resolve("contracts/src");
const files = [
  "TimelockManager.sol",
  "UpgradeGate.sol",
  "MockVaultV1.sol",
  "MockVaultV2.sol",
  "MockVaultV2_Broken.sol",
  "CresnexProxy.sol",
];

const sources = {};
for (const f of files) {
  sources[f] = { content: fs.readFileSync(path.join(srcDir, f), "utf8") };
}

const input = {
  language: "Solidity",
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode.object"],
      },
    },
  },
};

function findImports(importPath) {
  const clean = importPath.replace(/^\.\//, "");
  if (sources[clean]) {
    return { contents: sources[clean].content };
  }
  const full = path.join(srcDir, clean);
  if (fs.existsSync(full)) {
    return { contents: fs.readFileSync(full, "utf8") };
  }
  return { error: `File not found: ${importPath}` };
}

const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

if (output.errors) {
  const fatal = output.errors.filter((e) => e.severity === "error");
  for (const err of output.errors) {
    console.log(`[${err.severity}] ${err.formattedMessage}`);
  }
  if (fatal.length > 0) {
    process.exit(1);
  }
}

const artifacts = {};
for (const fileName of files) {
  const contractName = fileName.replace(".sol", "");
  const compiled = output.contracts[fileName]?.[contractName];
  if (!compiled) {
    throw new Error(`Missing compiled output for ${contractName}`);
  }
  artifacts[contractName] = {
    abi: compiled.abi,
    bytecode: "0x" + compiled.evm.bytecode.object,
  };
}

fs.writeFileSync("contracts/artifacts.json", JSON.stringify(artifacts, null, 2));
fs.writeFileSync("frontend/src/contracts/artifacts.json", JSON.stringify(artifacts, null, 2));
console.log("Compiled contracts successfully:", Object.keys(artifacts).join(", "));

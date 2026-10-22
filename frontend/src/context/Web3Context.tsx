"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { BrowserProvider, JsonRpcSigner, formatEther } from "ethers";

export interface NetworkConfig {
  chainIdDecimal: number;
  chainIdHex: string;
  chainName: string;
  shortLabel: string;
  icon: string;
  color: string;
  rpcUrls: string[];
  blockExplorerUrls: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

export const SUPPORTED_NETWORKS: Record<number, NetworkConfig> = {
  11155111: {
    chainIdDecimal: 11155111,
    chainIdHex: "0xaa36a7",
    chainName: "Sepolia Testnet",
    shortLabel: "Sepolia",
    icon: "💎",
    color: "text-emerald-400",
    rpcUrls: ["https://rpc.sepolia.org", "https://ethereum-sepolia-rpc.publicnode.com"],
    blockExplorerUrls: ["https://sepolia.etherscan.io"],
    nativeCurrency: {
      name: "Sepolia Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  1: {
    chainIdDecimal: 1,
    chainIdHex: "0x1",
    chainName: "Ethereum Mainnet",
    shortLabel: "Ethereum",
    icon: "🌐",
    color: "text-blue-400",
    rpcUrls: ["https://cloudflare-eth.com"],
    blockExplorerUrls: ["https://etherscan.io"],
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  42161: {
    chainIdDecimal: 42161,
    chainIdHex: "0xa4b1",
    chainName: "Arbitrum One",
    shortLabel: "Arbitrum",
    icon: "⚡",
    color: "text-cyan-400",
    rpcUrls: ["https://arb1.arbitrum.io/rpc"],
    blockExplorerUrls: ["https://arbiscan.io"],
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  8453: {
    chainIdDecimal: 8453,
    chainIdHex: "0x2105",
    chainName: "Base Mainnet",
    shortLabel: "Base",
    icon: "🔵",
    color: "text-indigo-400",
    rpcUrls: ["https://mainnet.base.org"],
    blockExplorerUrls: ["https://basescan.org"],
    nativeCurrency: {
      name: "Ether",
      symbol: "ETH",
      decimals: 18,
    },
  },
  31337: {
    chainIdDecimal: 31337,
    chainIdHex: "0x7a69",
    chainName: "Anvil Localhost",
    shortLabel: "Localhost",
    icon: "🛠️",
    color: "text-amber-400",
    rpcUrls: ["http://127.0.0.1:8545"],
    blockExplorerUrls: ["http://localhost:8545"],
    nativeCurrency: {
      name: "Test Ether",
      symbol: "GO",
      decimals: 18,
    },
  },
};

export const TARGET_TESTNET_CHAIN_ID = 11155111; // Sepolia

interface Web3ContextType {
  account: string | null;
  chainId: number | null;
  balance: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  hasMetaMask: boolean;
  isCorrectNetwork: boolean;
  targetChainId: number;
  currentNetworkName: string;
  error: string | null;
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToSepolia: () => Promise<boolean>;
  switchNetwork: (chainIdDecimal: number) => Promise<boolean>;
  clearError: () => void;
}

const Web3Context = createContext<Web3ContextType | null>(null);

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [hasMetaMask, setHasMetaMask] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);

  const targetChainId = TARGET_TESTNET_CHAIN_ID;
  const isConnected = !!account;
  const isCorrectNetwork = chainId === targetChainId;

  // Format network name
  const currentNetworkName = chainId
    ? SUPPORTED_NETWORKS[chainId]?.chainName || `Network (${chainId})`
    : "Not Connected";

  // Fetch account balance
  const fetchBalance = useCallback(
    async (acc: string, prov: BrowserProvider) => {
      try {
        const rawBalance = await prov.getBalance(acc);
        const formatted = parseFloat(formatEther(rawBalance)).toFixed(4);
        setBalance(formatted);
      } catch (err) {
        console.warn("Could not fetch balance:", err);
        setBalance(null);
      }
    },
    []
  );

  const accountRef = React.useRef<string | null>(account);
  useEffect(() => {
    accountRef.current = account;
  }, [account]);

  // Initialize Web3 and detect existing connection
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.ethereum) {
      setHasMetaMask(true);
      const browserProvider = new BrowserProvider(window.ethereum);
      setProvider(browserProvider);

      // Check if already authorized
      window.ethereum
        .request({ method: "eth_accounts" })
        .then(async (accounts: string[]) => {
          if (accounts && accounts.length > 0) {
            const currentAcc = accounts[0];
            setAccount(currentAcc);

            try {
              const sign = await browserProvider.getSigner();
              setSigner(sign);

              const net = await browserProvider.getNetwork();
              const cId = Number(net.chainId);
              setChainId(cId);

              await fetchBalance(currentAcc, browserProvider);
            } catch (initErr) {
              console.warn("Error restoring session:", initErr);
            }
          }
        })
        .catch((err: any) => {
          console.warn("eth_accounts check failed:", err);
        });

      // Chain Changed Listener
      const handleChainChanged = (hexChainId: string) => {
        const decimalId = parseInt(hexChainId, 16);
        setChainId(decimalId);
        // Refresh provider & balance
        const updatedProvider = new BrowserProvider(window.ethereum!);
        setProvider(updatedProvider);
        if (accountRef.current) {
          fetchBalance(accountRef.current, updatedProvider);
        }
      };

      // Accounts Changed Listener
      const handleAccountsChanged = async (accounts: string[]) => {
        if (!accounts || accounts.length === 0) {
          // Disconnected
          setAccount(null);
          setSigner(null);
          setBalance(null);
        } else {
          const newAccount = accounts[0];
          setAccount(newAccount);
          try {
            const updatedProvider = new BrowserProvider(window.ethereum!);
            setProvider(updatedProvider);
            const newSigner = await updatedProvider.getSigner();
            setSigner(newSigner);
            await fetchBalance(newAccount, updatedProvider);
          } catch (e) {
            console.error("Failed to update signer on accountsChanged:", e);
          }
        }
      };

      window.ethereum.on("chainChanged", handleChainChanged);
      window.ethereum.on("accountsChanged", handleAccountsChanged);

      return () => {
        if (window.ethereum && window.ethereum.removeListener) {
          window.ethereum.removeListener("chainChanged", handleChainChanged);
          window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        }
      };
    } else {
      setHasMetaMask(false);
    }
  }, [fetchBalance]);

  // Connect to MetaMask
  const connectWallet = useCallback(async () => {
    setError(null);
    if (typeof window === "undefined" || !window.ethereum) {
      setError("MetaMask is not installed. Please install MetaMask to continue.");
      return;
    }

    try {
      setIsConnecting(true);
      const browserProvider = new BrowserProvider(window.ethereum);
      setProvider(browserProvider);

      const accounts: string[] = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (accounts && accounts.length > 0) {
        const selected = accounts[0];
        setAccount(selected);

        const currentSigner = await browserProvider.getSigner();
        setSigner(currentSigner);

        const network = await browserProvider.getNetwork();
        const detectedChainId = Number(network.chainId);
        setChainId(detectedChainId);

        await fetchBalance(selected, browserProvider);

        // Prompt to switch to Sepolia if not on Sepolia
        if (detectedChainId !== TARGET_TESTNET_CHAIN_ID) {
          // Do not fail, just let user know / allow one-click switch
          console.log(`Connected to chain ${detectedChainId}. Recommended: Sepolia (${TARGET_TESTNET_CHAIN_ID})`);
        }
      }
    } catch (err: any) {
      console.error("MetaMask connection error:", err);
      if (err.code === 4001) {
        setError("Connection rejected by user in MetaMask.");
      } else if (err.code === -32002) {
        setError("MetaMask connection request already pending. Please open MetaMask.");
      } else {
        setError(err.message || "Failed to connect to MetaMask.");
      }
    } finally {
      setIsConnecting(false);
    }
  }, [fetchBalance]);

  // Disconnect wallet
  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setSigner(null);
    setBalance(null);
    setError(null);
  }, []);

  // Switch to Network
  const switchNetwork = useCallback(
    async (chainIdDecimal: number): Promise<boolean> => {
      setError(null);
      if (typeof window === "undefined" || !window.ethereum) {
        setError("MetaMask is not installed.");
        return false;
      }

      const targetNet = SUPPORTED_NETWORKS[chainIdDecimal];
      if (!targetNet) {
        setError(`Target network with Chain ID ${chainIdDecimal} is not supported.`);
        return false;
      }

      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: targetNet.chainIdHex }],
        });
        setChainId(chainIdDecimal);
        return true;
      } catch (switchError: any) {
        // Error 4902: Unrecognized chain, need to add it
        if (switchError.code === 4902 || switchError.data?.originalError?.code === 4902) {
          try {
            await window.ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: targetNet.chainIdHex,
                  chainName: targetNet.chainName,
                  nativeCurrency: targetNet.nativeCurrency,
                  rpcUrls: targetNet.rpcUrls,
                  blockExplorerUrls: targetNet.blockExplorerUrls,
                },
              ],
            });
            setChainId(chainIdDecimal);
            return true;
          } catch (addError: any) {
            console.error("Failed to add network to MetaMask:", addError);
            setError(addError.message || "Failed to add network to MetaMask.");
            return false;
          }
        } else if (switchError.code === 4001) {
          setError("Network switch rejected by user in MetaMask.");
          return false;
        } else {
          console.error("Failed to switch network:", switchError);
          setError(switchError.message || "Failed to switch network.");
          return false;
        }
      }
    },
    []
  );

  // Switch specifically to Sepolia
  const switchToSepolia = useCallback(async (): Promise<boolean> => {
    return switchNetwork(TARGET_TESTNET_CHAIN_ID);
  }, [switchNetwork]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        balance,
        isConnected,
        isConnecting,
        hasMetaMask,
        isCorrectNetwork,
        targetChainId,
        currentNetworkName,
        error,
        provider,
        signer,
        connectWallet,
        disconnectWallet,
        switchToSepolia,
        switchNetwork,
        clearError,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 must be used within a Web3Provider");
  }
  return context;
}

import sys
import os

# Add backend directory to python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

from services.analyzer import UpgradeSafetyAnalyzer
from services.foundry_runner import FoundrySecurityRunner
from services.manifest import SafetyManifestGenerator

def test_safe_upgrade():
    print("--- Testing Safe Upgrade Scenario ---")
    v1_slots = [
        {"label": "owner", "slot": "0", "offset": 0, "type": "address"},
        {"label": "totalVaultDeposits", "slot": "1", "offset": 0, "type": "uint256"},
        {"label": "userBalances", "slot": "2", "offset": 0, "type": "mapping(address => uint256)"},
        {"label": "isPaused", "slot": "3", "offset": 0, "type": "bool"},
        {"label": "__gap", "slot": "4..49", "offset": 0, "type": "uint256[46]"}
    ]

    v2_slots = [
        {"label": "owner", "slot": "0", "offset": 0, "type": "address"},
        {"label": "totalVaultDeposits", "slot": "1", "offset": 0, "type": "uint256"},
        {"label": "userBalances", "slot": "2", "offset": 0, "type": "mapping(address => uint256)"},
        {"label": "isPaused", "slot": "3", "offset": 0, "type": "bool"},
        {"label": "yieldRate", "slot": "4", "offset": 0, "type": "uint256"},
        {"label": "treasury", "slot": "5", "offset": 0, "type": "address"},
        {"label": "__gap", "slot": "6..49", "offset": 0, "type": "uint256[44]"}
    ]

    v1_abi = [
        {"name": "initialize", "type": "function", "inputs": [{"name": "_owner", "type": "address"}], "stateMutability": "nonpayable"},
        {"name": "deposit", "type": "function", "inputs": [], "stateMutability": "payable"}
    ]

    v2_abi = [
        {"name": "initialize", "type": "function", "inputs": [{"name": "_owner", "type": "address"}], "stateMutability": "nonpayable"},
        {"name": "deposit", "type": "function", "inputs": [], "stateMutability": "payable"},
        {"name": "setYieldRate", "type": "function", "inputs": [{"name": "_rate", "type": "uint256"}], "stateMutability": "nonpayable"}
    ]

    storage_res = UpgradeSafetyAnalyzer.compare_storage_layouts(v1_slots, v2_slots)
    abi_res = UpgradeSafetyAnalyzer.analyze_abi_compatibility(v1_abi, v2_abi)

    print(f"Storage Safe: {storage_res['is_safe']}")
    print(f"ABI Safe: {abi_res['is_safe']}")
    assert storage_res['is_safe'] == True
    assert abi_res['is_safe'] == True
    print("Safe upgrade test passed!\n")

def test_broken_upgrade():
    print("--- Testing Flawed / Broken Upgrade Scenario ---")
    v1_slots = [
        {"label": "owner", "slot": "0", "offset": 0, "type": "address"},
        {"label": "totalVaultDeposits", "slot": "1", "offset": 0, "type": "uint256"}
    ]

    v2_broken_slots = [
        {"label": "yieldRate", "slot": "0", "offset": 0, "type": "uint256"}, # COLLISION!
        {"label": "owner", "slot": "1", "offset": 0, "type": "address"} # SHIFTED!
    ]

    v1_abi = [
        {"name": "deposit", "type": "function", "inputs": [], "stateMutability": "payable"}
    ]

    v2_broken_abi = [
        {"name": "setYieldRate", "type": "function", "inputs": [{"name": "_rate", "type": "uint256"}], "stateMutability": "nonpayable"}
        # Missing deposit()!
    ]

    storage_res = UpgradeSafetyAnalyzer.compare_storage_layouts(v1_slots, v2_broken_slots)
    abi_res = UpgradeSafetyAnalyzer.analyze_abi_compatibility(v1_abi, v2_broken_abi)

    print(f"Storage Safe: {storage_res['is_safe']} (Collisions: {len(storage_res['collisions'])})")
    print(f"ABI Safe: {abi_res['is_safe']} (Removed functions: {len(abi_res['removed_functions'])})")
    assert storage_res['is_safe'] == False
    assert abi_res['is_safe'] == False
    print("Flawed upgrade test correctly detected violations!\n")

if __name__ == "__main__":
    test_safe_upgrade()
    test_broken_upgrade()

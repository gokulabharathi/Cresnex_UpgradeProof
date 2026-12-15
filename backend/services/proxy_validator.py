import json
import re
import urllib.request
from typing import Dict, Any, Optional, List


class ProxyRelationshipValidator:
    """
    Module 2: Proxy Relationship Validation Module.
    - Validates EVM hex address formatting for proxy, V1, and V2
    - Identifies proxy pattern (ERC-1967 UUPS, Transparent Proxy, Beacon Proxy, ERC-1967 Standard)
    - Optionally queries ERC-1967 implementation, admin, and beacon storage slots + eth_getCode via JSON-RPC
    - Fetches verified Solidity source code from Sourcify when requested
    """

    # keccak256("eip1967.proxy.implementation") - 1
    ERC1967_IMPL_SLOT = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc"
    # keccak256("eip1967.proxy.admin") - 1
    ERC1967_ADMIN_SLOT = "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103"
    # keccak256("eip1967.proxy.beacon") - 1
    ERC1967_BEACON_SLOT = "0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50"

    HEX_ADDR_RE = re.compile(r'^0x[a-fA-F0-9]{39,40}$')

    NETWORK_RPCS = {
        "Sepolia Testnet": "https://ethereum-sepolia-rpc.publicnode.com",
        "Ethereum Mainnet": "https://ethereum-rpc.publicnode.com",
        "Arbitrum One": "https://arbitrum-one-rpc.publicnode.com",
        "Base Mainnet": "https://base-rpc.publicnode.com",
    }

    NETWORK_CHAIN_IDS = {
        "Sepolia Testnet": 11155111,
        "Ethereum Mainnet": 1,
        "Arbitrum One": 42161,
        "Base Mainnet": 8453,
    }

    @staticmethod
    def _detect_proxy_type(v1_code: str, v2_code: str, onchain_beacon: Optional[str] = None, onchain_admin: Optional[str] = None) -> str:
        if onchain_beacon:
            return "ERC-1967 Beacon Proxy"
        combined = f"{v1_code}\n{v2_code}"
        if "UUPSUpgradeable" in combined or "_authorizeUpgrade" in combined:
            return "ERC-1967 UUPS Proxy"
        if onchain_admin or "TransparentUpgradeableProxy" in combined or "ProxyAdmin" in combined:
            return "ERC-1967 Transparent Proxy"
        if "BeaconProxy" in combined or "IBeacon" in combined:
            return "ERC-1967 Beacon Proxy"
        return "ERC-1967 Proxy"

    @staticmethod
    def _rpc_call(rpc_url: str, method: str, params: List[Any]) -> Optional[str]:
        payload = json.dumps({
            "jsonrpc": "2.0",
            "id": 1,
            "method": method,
            "params": params,
        }).encode("utf-8")
        req = urllib.request.Request(
            rpc_url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("result")

    @staticmethod
    def _extract_slot_address(raw_hex: Optional[str]) -> Optional[str]:
        if raw_hex and len(raw_hex) >= 42:
            addr = "0x" + raw_hex[-40:]
            if int(addr, 16) != 0:
                return addr
        return None

    @staticmethod
    def fetch_verified_source(network: str, address: str) -> Dict[str, Any]:
        """Fetch verified Solidity source from Sourcify repository for a deployed contract."""
        chain_id = ProxyRelationshipValidator.NETWORK_CHAIN_IDS.get(network, 11155111)
        clean_addr = address.strip()
        if not re.match(r'^0x[a-fA-F0-9]{40}$', clean_addr):
            return {"found": False, "error": "Invalid 40-hex EVM address for Sourcify lookup."}

        for match_type in ("full_match", "partial_match"):
            url = f"https://repo.sourcify.dev/contracts/{match_type}/{chain_id}/{clean_addr}/metadata.json"
            try:
                req = urllib.request.Request(url, method="GET")
                with urllib.request.urlopen(req, timeout=3.0) as resp:
                    meta = json.loads(resp.read().decode("utf-8"))
                    sources = meta.get("sources", {})
                    for src_path in sources:
                        src_url = f"https://repo.sourcify.dev/contracts/{match_type}/{chain_id}/{clean_addr}/sources/{src_path}"
                        try:
                            with urllib.request.urlopen(urllib.request.Request(src_url), timeout=3.0) as sresp:
                                code = sresp.read().decode("utf-8")
                                return {
                                    "found": True,
                                    "match_type": match_type,
                                    "chain_id": chain_id,
                                    "file_name": src_path.split("/")[-1],
                                    "source_code": code,
                                }
                        except Exception:
                            continue
            except Exception:
                continue

        return {
            "found": False,
            "chain_id": chain_id,
            "error": f"Verified source not found on Sourcify for {clean_addr} (chain {chain_id}).",
        }

    @staticmethod
    def validate(
        network: str,
        proxy_address: str,
        v1_address: str,
        v2_address: str,
        v1_code: str,
        v2_code: str,
        verify_onchain: bool = False,
    ) -> Dict[str, Any]:
        issues: List[str] = []
        warnings: List[str] = []

        proxy_valid = bool(ProxyRelationshipValidator.HEX_ADDR_RE.match(proxy_address.strip()))
        v1_valid = bool(ProxyRelationshipValidator.HEX_ADDR_RE.match(v1_address.strip()))
        v2_valid = bool(ProxyRelationshipValidator.HEX_ADDR_RE.match(v2_address.strip()))

        if not proxy_valid:
            issues.append(f"Invalid proxy address format: '{proxy_address}'")
        if not v1_valid:
            issues.append(f"Invalid V1 implementation address format: '{v1_address}'")
        if not v2_valid:
            issues.append(f"Invalid V2 implementation address format: '{v2_address}'")

        if v1_address and v2_address and v1_address.lower() == v2_address.lower():
            issues.append("Proposed V2 address is identical to current V1 implementation address.")

        if proxy_address and v2_address and proxy_address.lower() == v2_address.lower():
            issues.append("Proxy address and target V2 implementation address cannot be the same.")

        onchain_impl: Optional[str] = None
        onchain_admin: Optional[str] = None
        onchain_beacon: Optional[str] = None
        onchain_verified = False
        proxy_has_code = False

        if verify_onchain and proxy_valid and len(proxy_address.strip()) == 42:
            rpc_url = ProxyRelationshipValidator.NETWORK_RPCS.get(network)
            if rpc_url:
                try:
                    raw_impl = ProxyRelationshipValidator._rpc_call(
                        rpc_url, "eth_getStorageAt", [proxy_address.strip(), ProxyRelationshipValidator.ERC1967_IMPL_SLOT, "latest"]
                    )
                    raw_admin = ProxyRelationshipValidator._rpc_call(
                        rpc_url, "eth_getStorageAt", [proxy_address.strip(), ProxyRelationshipValidator.ERC1967_ADMIN_SLOT, "latest"]
                    )
                    raw_beacon = ProxyRelationshipValidator._rpc_call(
                        rpc_url, "eth_getStorageAt", [proxy_address.strip(), ProxyRelationshipValidator.ERC1967_BEACON_SLOT, "latest"]
                    )
                    code_res = ProxyRelationshipValidator._rpc_call(
                        rpc_url, "eth_getCode", [proxy_address.strip(), "latest"]
                    )
                    proxy_has_code = bool(code_res and code_res != "0x")
                    onchain_impl = ProxyRelationshipValidator._extract_slot_address(raw_impl)
                    onchain_admin = ProxyRelationshipValidator._extract_slot_address(raw_admin)
                    onchain_beacon = ProxyRelationshipValidator._extract_slot_address(raw_beacon)

                    if onchain_impl:
                        onchain_verified = onchain_impl.lower() == v1_address.strip().lower()
                        if not onchain_verified:
                            warnings.append(
                                f"On-chain ERC-1967 slot implementation ({onchain_impl}) differs from provided V1 ({v1_address})."
                            )
                    elif not proxy_has_code:
                        warnings.append(f"No deployed bytecode found at proxy {proxy_address} on {network}.")
                except Exception:
                    warnings.append(f"Live RPC verification unavailable for {network}; validated structurally.")

        proxy_type = ProxyRelationshipValidator._detect_proxy_type(v1_code, v2_code, onchain_beacon, onchain_admin)
        is_safe = len(issues) == 0
        return {
            "is_safe": is_safe,
            "network": network,
            "proxy_type": proxy_type,
            "erc1967_slot": ProxyRelationshipValidator.ERC1967_IMPL_SLOT,
            "proxy_address": proxy_address,
            "v1_address": v1_address,
            "v2_address": v2_address,
            "onchain_verified": onchain_verified,
            "proxy_has_code": proxy_has_code,
            "onchain_implementation": onchain_impl,
            "onchain_admin": onchain_admin,
            "onchain_beacon": onchain_beacon,
            "relationship_status": (
                "VERIFIED_ONCHAIN"
                if onchain_verified
                else "STRUCTURALLY_VALIDATED"
                if is_safe
                else "INVALID_RELATIONSHIP"
            ),
            "issues": issues,
            "warnings": warnings,
        }

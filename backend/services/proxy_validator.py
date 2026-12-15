import json
import re
import urllib.request
from typing import Dict, Any, Optional, List


class ProxyRelationshipValidator:
    """
    Module 2: Proxy Relationship Validation Module.
    - Validates EVM hex address formatting for proxy, V1, and V2
    - Identifies proxy pattern (ERC-1967 UUPS, Transparent Proxy, Beacon Proxy, ERC-1967 Standard)
    - Optionally queries ERC-1967 implementation storage slot on-chain via JSON-RPC
    """

    # keccak256("eip1967.proxy.implementation") - 1
    ERC1967_IMPL_SLOT = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc"
    HEX_ADDR_RE = re.compile(r'^0x[a-fA-F0-9]{39,40}$')

    NETWORK_RPCS = {
        "Sepolia Testnet": "https://ethereum-sepolia-rpc.publicnode.com",
        "Ethereum Mainnet": "https://ethereum-rpc.publicnode.com",
    }

    @staticmethod
    def _detect_proxy_type(v1_code: str, v2_code: str) -> str:
        combined = f"{v1_code}\n{v2_code}"
        if "UUPSUpgradeable" in combined or "_authorizeUpgrade" in combined:
            return "ERC-1967 UUPS Proxy"
        if "TransparentUpgradeableProxy" in combined or "ProxyAdmin" in combined:
            return "ERC-1967 Transparent Proxy"
        if "BeaconProxy" in combined or "IBeacon" in combined:
            return "ERC-1967 Beacon Proxy"
        return "ERC-1967 Proxy"

    @staticmethod
    def _query_erc1967_implementation(rpc_url: str, proxy_address: str) -> Optional[str]:
        payload = json.dumps({
            "jsonrpc": "2.0",
            "id": 1,
            "method": "eth_getStorageAt",
            "params": [proxy_address, ProxyRelationshipValidator.ERC1967_IMPL_SLOT, "latest"],
        }).encode("utf-8")
        req = urllib.request.Request(
            rpc_url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=2.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            raw = data.get("result")
            if raw and len(raw) >= 42:
                addr = "0x" + raw[-40:]
                if int(addr, 16) != 0:
                    return addr
        return None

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

        proxy_type = ProxyRelationshipValidator._detect_proxy_type(v1_code, v2_code)
        onchain_impl: Optional[str] = None
        onchain_verified = False

        if verify_onchain and proxy_valid and len(proxy_address.strip()) == 42:
            rpc_url = ProxyRelationshipValidator.NETWORK_RPCS.get(network)
            if rpc_url:
                try:
                    onchain_impl = ProxyRelationshipValidator._query_erc1967_implementation(
                        rpc_url, proxy_address.strip()
                    )
                    if onchain_impl:
                        onchain_verified = onchain_impl.lower() == v1_address.strip().lower()
                        if not onchain_verified:
                            warnings.append(
                                f"On-chain ERC-1967 slot implementation ({onchain_impl}) differs from provided V1 ({v1_address})."
                            )
                except Exception:
                    warnings.append(f"Live RPC verification unavailable for {network}; validated structurally.")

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
            "onchain_implementation": onchain_impl,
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

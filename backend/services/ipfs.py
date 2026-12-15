import hashlib
import json
import os
import urllib.request
from typing import Dict, Any, Optional

_BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"


def _base58_encode(data: bytes) -> str:
    num = int.from_bytes(data, "big")
    encoded = []
    while num > 0:
        num, rem = divmod(num, 58)
        encoded.append(_BASE58_ALPHABET[rem])
    for b in data:
        if b == 0:
            encoded.append(_BASE58_ALPHABET[0])
        else:
            break
    return "".join(reversed(encoded))


def compute_cid_v0(payload_bytes: bytes) -> str:
    """Compute a valid multihash CIDv0 ('Qm...') from raw JSON bytes (sha2-256 = 0x12, len = 32 = 0x20)."""
    digest = hashlib.sha256(payload_bytes).digest()
    multihash = b"\x12\x20" + digest
    return _base58_encode(multihash)


def upload_to_ipfs(manifest: Dict[str, Any]) -> Dict[str, Any]:
    """
    Pin manifest JSON to Pinata (if PINATA_JWT set) or local IPFS daemon (IPFS_API_URL),
    falling back to deterministic CIDv0 multihash calculation when offline.
    """
    serialized = json.dumps(manifest, sort_keys=True, separators=(",", ":")).encode("utf-8")
    deterministic_cid = compute_cid_v0(serialized)

    pinata_jwt = os.getenv("PINATA_JWT", "").strip()
    if pinata_jwt:
        try:
            body = json.dumps({
                "pinataContent": manifest,
                "pinataMetadata": {"name": f"cresnex-manifest-{manifest.get('proposal_id', 'unknown')}.json"},
            }).encode("utf-8")
            req = urllib.request.Request(
                "https://api.pinata.cloud/pinning/pinJSONToIPFS",
                data=body,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {pinata_jwt}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                cid = res_data.get("IpfsHash", deterministic_cid)
                return {
                    "pinned": True,
                    "provider": "Pinata IPFS",
                    "cid": cid,
                    "gateway_url": f"https://gateway.pinata.cloud/ipfs/{cid}",
                }
        except Exception as e:
            return {
                "pinned": False,
                "provider": "Deterministic CIDv0 (Pinata unreachable)",
                "cid": deterministic_cid,
                "error": str(e),
            }

    ipfs_api = os.getenv("IPFS_API_URL", "").strip()
    if ipfs_api:
        try:
            boundary = "----CresnexIPFSBoundary"
            multipart = (
                f"--{boundary}\r\n"
                f'Content-Disposition: form-data; name="file"; filename="manifest.json"\r\n'
                f"Content-Type: application/json\r\n\r\n"
            ).encode("utf-8") + serialized + f"\r\n--{boundary}--\r\n".encode("utf-8")
            req = urllib.request.Request(
                f"{ipfs_api.rstrip('/')}/api/v0/add",
                data=multipart,
                headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=3.0) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                cid = res_data.get("Hash", deterministic_cid)
                return {
                    "pinned": True,
                    "provider": "Local IPFS Daemon",
                    "cid": cid,
                    "gateway_url": f"https://ipfs.io/ipfs/{cid}",
                }
        except Exception as e:
            return {
                "pinned": False,
                "provider": "Deterministic CIDv0 (Local IPFS unreachable)",
                "cid": deterministic_cid,
                "error": str(e),
            }

    return {
        "pinned": False,
        "provider": "Deterministic CIDv0 (Offline/Local)",
        "cid": deterministic_cid,
        "gateway_url": f"https://ipfs.io/ipfs/{deterministic_cid}",
    }

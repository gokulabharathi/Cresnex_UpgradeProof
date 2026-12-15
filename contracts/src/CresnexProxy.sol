// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CresnexProxy
 * @dev Minimal ERC-1967 Proxy storing implementation & admin in canonical EIP-1967 slots.
 * Allows UpgradeGate to execute upgradeToAndCall() cleanly on Sepolia Testnet.
 */
contract CresnexProxy {
    // keccak256("eip1967.proxy.implementation") - 1
    bytes32 private constant _IMPLEMENTATION_SLOT =
        0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;

    // keccak256("eip1967.proxy.admin") - 1
    bytes32 private constant _ADMIN_SLOT =
        0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103;

    event Upgraded(address indexed implementation);
    event AdminChanged(address previousAdmin, address newAdmin);

    constructor(address _logic, address _admin, bytes memory _data) payable {
        _setAdmin(_admin);
        _setImplementation(_logic);
        if (_data.length > 0) {
            (bool ok, ) = _logic.delegatecall(_data);
            require(ok, "CresnexProxy: init failed");
        }
    }

    modifier onlyAdmin() {
        require(msg.sender == admin(), "CresnexProxy: caller is not admin");
        _;
    }

    function implementation() public view returns (address impl) {
        bytes32 slot = _IMPLEMENTATION_SLOT;
        assembly {
            impl := sload(slot)
        }
    }

    function admin() public view returns (address adm) {
        bytes32 slot = _ADMIN_SLOT;
        assembly {
            adm := sload(slot)
        }
    }

    function upgradeToAndCall(address newImplementation, bytes memory data) external payable onlyAdmin {
        _setImplementation(newImplementation);
        if (data.length > 0) {
            (bool ok, ) = newImplementation.delegatecall(data);
            require(ok, "CresnexProxy: upgrade call failed");
        }
    }

    function _setImplementation(address newImplementation) private {
        require(newImplementation.code.length > 0, "CresnexProxy: implementation has no code");
        bytes32 slot = _IMPLEMENTATION_SLOT;
        assembly {
            sstore(slot, newImplementation)
        }
        emit Upgraded(newImplementation);
    }

    function _setAdmin(address newAdmin) private {
        require(newAdmin != address(0), "CresnexProxy: zero admin");
        address prev = admin();
        bytes32 slot = _ADMIN_SLOT;
        assembly {
            sstore(slot, newAdmin)
        }
        emit AdminChanged(prev, newAdmin);
    }

    fallback() external payable {
        address impl = implementation();
        assembly {
            calldatacopy(0, 0, calldatasize())
            let result := delegatecall(gas(), impl, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch result
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }

    receive() external payable {}
}

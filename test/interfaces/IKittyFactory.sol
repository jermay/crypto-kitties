// SPDX-License-Identifier: ISC
pragma solidity ^0.8.24;

/**
 * 0.8 views of the 0.5 contracts in contracts/, for the forge tests and scripts.
 * They mirror the public API (functions and events) of Ownable, KittyAdmin,
 * KittyContract and KittyFactory. Keep them in step when a contract changes.
 */

interface IOwnable {
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    function owner() external view returns (address);
    function isOwner() external view returns (bool);
    function renounceOwnership() external;
    function transferOwnership(address newOwner) external;
}

interface IKittyAdmin is IOwnable {
    event KittyCreatorAdded(address creator);
    event KittyCreatorRemoved(address creator);

    function isKittyCreator(address _address) external view returns (bool);
    function addKittyCreator(address _address) external;
    function removeKittyCreator(address _address) external;
    function getKittyCreators() external view returns (address[] memory);
}

interface IKittyContract {
    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);

    function supportsInterface(bytes4 _interfaceId) external view returns (bool);
    function getKitty(uint256 _kittyId)
        external
        view
        returns (
            uint256 kittyId,
            uint256 genes,
            uint64 birthTime,
            uint64 cooldownEndTime,
            uint32 mumId,
            uint32 dadId,
            uint16 generation,
            uint16 cooldownIndex,
            address owner
        );
    function balanceOf(address owner) external view returns (uint256 balance);
    function totalSupply() external view returns (uint256 total);
    function name() external view returns (string memory tokenName);
    function symbol() external view returns (string memory tokenSymbol);
    function ownerOf(uint256 _tokenId) external view returns (address owner);
    function kittyToApproved(uint256 _kittyId) external view returns (address);
    function isKittyOwner(uint256 _kittyId) external view returns (bool);
    function transfer(address _to, uint256 _tokenId) external;
    function approve(address _approved, uint256 _tokenId) external;
    function isApproved(uint256 _kittyId) external view returns (bool);
    function setApprovalForAll(address _operator, bool _approved) external;
    function getApproved(uint256 _tokenId) external view returns (address);
    function isApprovedForAll(address _owner, address _operator) external view returns (bool);
    function isApprovedOperatorOf(uint256 _kittyId) external view returns (bool);
    function safeTransferFrom(address _from, address _to, uint256 _tokenId, bytes calldata _data) external;
    function safeTransferFrom(address _from, address _to, uint256 _tokenId) external;
    function transferFrom(address _from, address _to, uint256 _tokenId) external;
}

interface IKittyFactory is IKittyContract, IKittyAdmin {
    event Birth(address owner, uint256 kittyId, uint256 mumId, uint256 dadId, uint256 genes);

    function CREATION_LIMIT_GEN0() external view returns (uint256);
    function NUM_CATTRIBUTES() external view returns (uint256);
    function DNA_LENGTH() external view returns (uint256);
    function RANDOM_DNA_THRESHOLD() external view returns (uint256);
    function cooldowns(uint256 _index) external view returns (uint32);

    function kittiesOf(address _owner) external view returns (uint256[] memory);
    function getGen0Count() external view returns (uint256);
    function createKittyGen0(uint256 _genes) external returns (uint256);
    function breed(uint256 _dadId, uint256 _mumId) external returns (uint256);
    function readyToBreed(uint256 _kittyId) external view returns (bool);
    function isApprovedForSiring(uint256 _dadId, uint256 _mumId) external view returns (bool);
    function sireApprove(uint256 _dadId, uint256 _mumId, bool _isApproved) external;
}

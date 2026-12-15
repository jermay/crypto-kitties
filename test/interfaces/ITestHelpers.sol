// SPDX-License-Identifier: ISC
pragma solidity ^0.8.24;

import {IKittyAdmin, IKittyContract, IKittyFactory} from "./IKittyFactory.sol";
import {IKittyMarket} from "./IKittyMarket.sol";

/**
 * 0.8 views of the 0.5 test helper contracts in contracts/test/, which inherit the real
 * contracts and expose internal state for the tests.
 */

/// contracts/test/KittyAdminTest.sol
interface IKittyAdminTest is IKittyAdmin {
    function test_getKittyCreatorFromArray(uint256 _index) external view returns (address);
    function test_getKittyCreatorFromMapping(address _address) external view returns (uint256);
    function testOnlyKittyCreatorModifier() external view returns (bool);
}

/// contracts/test/TestKittyContract.sol
interface ITestKittyContract is IKittyContract {
    event Test(uint256 message);

    function setKittyToOwner(uint256 _kittyId, address _address) external;
    function setOwnerKittyCount(address _address, uint256 _count) external;
    function addKitty(
        uint256 _mumId,
        uint256 _dadId,
        uint256 _generation,
        uint256 _genes,
        uint256 _cooldownIndex,
        address _owner
    ) external;
}

/// contracts/test/TestKittyFactory.sol
interface ITestKittyFactory is IKittyFactory {
    function setKittyToOwner(uint256 _kittyId, address _address) external;
    function setOwnerKittyCount(address _address, uint256 _count) external;
    function createKitty(uint256 _mumId, uint256 _dadId, uint256 _generation, uint256 _genes, address _owner)
        external
        returns (uint256);
    function test_setGenZeroCounter(uint256 _value) external;
    function mixDna(uint256 _dadDna, uint256 _mumDna, uint256 _seed) external pure returns (uint256);
    function getNow() external view returns (uint256);
    function test_setKittyCooldownEnd(uint256 _kittyId, uint64 _unixTimeInSec) external;
}

/// contracts/test/TestKitttyMarketPlace.sol
interface ITestKittyMarketPlace is IKittyMarket {
    function getKittyContractAddress() external view returns (address addr);
    function test_createOffer(address payable _seller, uint256 _price, uint256 _tokenId, bool _isSireOffer, bool _active)
        external;
}

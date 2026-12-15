// SPDX-License-Identifier: ISC
pragma solidity ^0.8.24;

import {IOwnable} from "./IKittyFactory.sol";

/// 0.8 view of contracts/KittyMarketPlace.sol (IKittyMarketPlace + Ownable + hasActiveOffer).
/// Not named IKittyMarketPlace: contracts/IKittyMarketplace.sol already declares that, and on a
/// case-insensitive file system both artifacts would land in the same out/ file.
interface IKittyMarket is IOwnable {
    event MarketTransaction(string TxType, address owner, uint256 tokenId);

    function hasActiveOffer(uint256 _tokenId) external view returns (bool);
    function setKittyContract(address _kittyContractAddress) external;
    function getOffer(uint256 _tokenId)
        external
        view
        returns (address seller, uint256 price, uint256 index, uint256 tokenId, bool isSireOffer, bool active);
    function getAllTokenOnSale() external view returns (uint256[] memory listOfOffers);
    function getAllSireOffers() external view returns (uint256[] memory listOfOffers);
    function setOffer(uint256 _price, uint256 _tokenId) external;
    function setSireOffer(uint256 _price, uint256 _tokenId) external;
    function removeOffer(uint256 _tokenId) external;
    function buyKitty(uint256 _tokenId) external payable;
    function buySireRites(uint256 _sireTokenId, uint256 _matronTokenId) external payable;
}

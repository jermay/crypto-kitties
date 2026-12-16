// SPDX-License-Identifier: ISC
pragma solidity ^0.9.0;

import {KittyTestBase} from "./KittyTestBase.sol";
import {IKittyMarketPlace} from "../contracts/IKittyMarketplace.sol";
import {KittyContract} from "../contracts/KittyContract.sol";
import {KittyMarketPlace} from "../contracts/KittyMarketPlace.sol";
import {TestKittyFactory} from "../contracts/test/TestKittyFactory.sol";
import {TestKittyMarketPlace} from "../contracts/test/TestKitttyMarketPlace.sol";
import {TestSeller} from "../contracts/test/TestSeller.sol";
import {IERC721} from "../contracts/IERC721.sol";

/**
 * Port of test/kittyMarketPlace.test.js. Test names follow `describe` / `it`. The JS tests shared
 * by sell and sire offers (`testSetOffer`, `testExecuteOffer`) are helpers taking `isSire`, with
 * one test function per offer type.
 */
contract KittyMarketPlaceTests is KittyTestBase {
    TestKittyFactory internal kittyFactory;
    TestKittyMarketPlace internal kittyMarketPlace;

    // Market
    address internal kittyOwner;
    address internal buyer;
    address internal scammer;
    KittyData internal kitty;
    KittyData internal mum;

    uint256 internal constant EXP_PRICE = 100000;

    string internal constant CREATE = "Create";
    string internal constant SIRE_OFFER = "Sire Offer";
    string internal constant REMOVE = "Remove";
    string internal constant BUY = "Buy";
    string internal constant SIRE_RITES = "Sire Rites";

    function setUp() public {
        kittyOwner = account1;
        buyer = account2;
        scammer = account3;
        kitty = KittyData({
            kittyId: 1,
            mumId: 0,
            dadId: 0,
            generation: 0,
            genes: 1234567812345678,
            cooldownIndex: 0,
            owner: kittyOwner
        });
        mum = KittyData({
            kittyId: 2,
            mumId: 0,
            dadId: 0,
            generation: 0,
            genes: 8765432187654321,
            cooldownIndex: 0,
            owner: buyer
        });
        vm.deal(buyer, 1 ether);
        createContracts();
    }

    function createContracts() internal {
        vm.startPrank(contractOwner);
        kittyFactory = new TestKittyFactory();
        kittyMarketPlace = new TestKittyMarketPlace(address(kittyFactory));
        vm.stopPrank();
    }

    /// The JS `Market` beforeEach: kitty 1 for its owner, with the market as approved operator.
    function initMarket() internal {
        vm.prank(contractOwner);
        kittyMarketPlace.setKittyContract(address(kittyFactory));
        createKitty(kittyFactory, kitty);
        setOperator(factory(), kitty.owner, address(kittyMarketPlace), true);
    }

    function factory() internal view returns (KittyContract) {
        return kittyFactory;
    }

    function offer(bool isSire, uint256 price, uint256 tokenId, address from) internal {
        vm.prank(from);
        if (isSire) {
            kittyMarketPlace.setSireOffer(price, tokenId);
        } else {
            kittyMarketPlace.setOffer(price, tokenId);
        }
    }

    function offer(bool isSire, uint256 price) internal {
        offer(isSire, price, kitty.kittyId, kitty.owner);
    }

    /// Buys the kitty (sell offer) or the sire rites for `mum` (sire offer) as buyer.
    function executeOffer(bool isSire, uint256 value) internal {
        vm.prank(buyer);
        if (isSire) {
            kittyMarketPlace.buySireRites{value: value}(kitty.kittyId, mum.kittyId);
        } else {
            kittyMarketPlace.buyKitty{value: value}(kitty.kittyId);
        }
    }

    function expectMarketEvent(string memory txType, address sender, uint256 tokenId) internal {
        vm.expectEmit(address(kittyMarketPlace));
        emit IKittyMarketPlace.MarketTransaction(txType, sender, tokenId);
    }

    function expectOffer(uint256 tokenId, address expSeller, uint256 expPrice, uint256 expIndex, bool expSire)
        internal
        view
    {
        (address seller, uint256 price, uint256 index, uint256 actualTokenId, bool isSireOffer, bool active) =
            kittyMarketPlace.getOffer(tokenId);
        assertEq(seller, expSeller, "seller");
        assertEq(price, expPrice, "price");
        assertEq(index, expIndex, "index");
        assertEq(actualTokenId, tokenId, "tokenId");
        assertEq(isSireOffer, expSire, "isSireOffer");
        assertTrue(active, "active");
    }

    // Init

    function test_init_ShouldBeDeployed() public {
        vm.prank(contractOwner);
        address deployed = address(new KittyMarketPlace(address(kittyFactory)));
        assertGt(deployed.code.length, 0);
    }

    function test_init_setKittyContract_ShouldSetTheKittyContractInstance() public {
        vm.prank(contractOwner);
        kittyMarketPlace.setKittyContract(address(kittyFactory));

        assertEq(kittyMarketPlace.getKittyContractAddress(), address(kittyFactory));
    }

    function test_init_setKittyContract_ShouldRevertIfNotCalledByTheContractOwner() public {
        vm.prank(account1);
        vm.expectRevert("only owner");
        kittyMarketPlace.setKittyContract(address(kittyFactory));
    }

    // Market: Set offer, common to sell and sire offers

    function setOfferRevertsIfMarketNotApprovedOperator(bool isSire) internal {
        initMarket();
        setOperator(factory(), kittyOwner, address(kittyMarketPlace), false);

        vm.expectRevert("market must be approved operator");
        offer(isSire, 1);
    }

    function setOfferCreatesANewOffer(bool isSire) internal {
        initMarket();
        offer(isSire, 100);

        expectOffer(kitty.kittyId, kitty.owner, 100, 0, isSire);
    }

    function setOfferEmitsAMarketEvent(bool isSire, string memory txType) internal {
        initMarket();
        expectMarketEvent(txType, kitty.owner, kitty.kittyId);

        offer(isSire, 200);
    }

    function setOfferRevertsIfSenderIsNotTheTokenOwner(bool isSire) internal {
        initMarket();
        setOperator(factory(), scammer, address(kittyMarketPlace), true);

        vm.expectRevert("not token owner");
        offer(isSire, 1, kitty.kittyId, scammer);
    }

    function setOfferRevertsIfThereIsAnExistingOffer(bool isSire) internal {
        initMarket();
        offer(isSire, 200);

        vm.expectRevert("duplicate offer");
        offer(isSire, 300);
    }

    // Market: Set offer: Sell

    function test_market_setOffer_sell_ShouldRevertIfTheMarketIsNotAnApprovedOperatorForTheSender() public {
        setOfferRevertsIfMarketNotApprovedOperator(false);
    }

    function test_market_setOffer_sell_ShouldCreateANewOfferForTheTokenAtTheGivenPrice() public {
        setOfferCreatesANewOffer(false);
    }

    function test_market_setOffer_sell_ShouldEmitAMarketTransactionEventWithTypeCreate() public {
        setOfferEmitsAMarketEvent(false, CREATE);
    }

    function test_market_setOffer_sell_ShouldRevertIfTheSenderIsNotTheTokenOwner() public {
        setOfferRevertsIfSenderIsNotTheTokenOwner(false);
    }

    function test_market_setOffer_sell_ShouldRevertIfThereIsAnExistingOfferForTheToken() public {
        setOfferRevertsIfThereIsAnExistingOffer(false);
    }

    // Market: Set offer: Sire

    function test_market_setOffer_sire_ShouldRevertIfTheMarketIsNotAnApprovedOperatorForTheSender() public {
        setOfferRevertsIfMarketNotApprovedOperator(true);
    }

    function test_market_setOffer_sire_ShouldCreateANewOfferForTheTokenAtTheGivenPrice() public {
        setOfferCreatesANewOffer(true);
    }

    function test_market_setOffer_sire_ShouldEmitAMarketTransactionEventWithTypeSireOffer() public {
        setOfferEmitsAMarketEvent(true, SIRE_OFFER);
    }

    function test_market_setOffer_sire_ShouldRevertIfTheSenderIsNotTheTokenOwner() public {
        setOfferRevertsIfSenderIsNotTheTokenOwner(true);
    }

    function test_market_setOffer_sire_ShouldRevertIfThereIsAnExistingOfferForTheToken() public {
        setOfferRevertsIfThereIsAnExistingOffer(true);
    }

    function test_market_setOffer_sire_ShouldRevertIfTheSireIsNotReadyToBreed() public {
        initMarket();
        KittyData memory mom = KittyData(2, 0, 0, 0, 2222567812345678, 0, kittyOwner);
        createKitty(kittyFactory, mom);
        vm.prank(kitty.owner);
        kittyFactory.breed(kitty.kittyId, mom.kittyId);

        vm.expectRevert("on cooldown");
        offer(true, 100);
    }

    // Market: Get Offer

    function test_market_getOffer_ShouldGetTheOfferForTheToken() public {
        initMarket();
        offer(false, 100);

        expectOffer(kitty.kittyId, kitty.owner, 100, 0, false);
    }

    function test_market_getOffer_ShouldRevertIfThereIsNoActiveOfferForThatToken() public {
        initMarket();

        vm.expectRevert("offer not active");
        kittyMarketPlace.getOffer(kitty.kittyId);
    }

    // Market: Remove Offer (each test starts with a sell offer for the kitty)

    function initMarketWithOffer() internal {
        initMarket();
        offer(false, 100);
    }

    function test_market_removeOffer_ShouldSetTheOfferActiveToFalse() public {
        initMarketWithOffer();

        vm.prank(kitty.owner);
        kittyMarketPlace.removeOffer(kitty.kittyId);

        assertFalse(kittyMarketPlace.hasActiveOffer(kitty.kittyId));
    }

    function test_market_removeOffer_ShouldEmitAMarketTransactionEventOfTypeRemove() public {
        initMarketWithOffer();
        expectMarketEvent(REMOVE, kitty.owner, kitty.kittyId);

        vm.prank(kitty.owner);
        kittyMarketPlace.removeOffer(kitty.kittyId);
    }

    function test_market_removeOffer_ShouldRevertIfSenderIsNotTheSeller() public {
        initMarketWithOffer();

        vm.prank(scammer);
        vm.expectRevert("not token owner");
        kittyMarketPlace.removeOffer(kitty.kittyId);
    }

    // Market: Execute offer, common to buying a kitty and buying sire rites.
    // Sire rites: the mum (kittyId 2) belongs to the buyer, with the market as approved operator.

    function initExecuteOffer(bool isSire) internal {
        initMarket();
        if (isSire) {
            createKitty(kittyFactory, mum);
            setOperator(factory(), buyer, address(kittyMarketPlace), true);
        }
    }

    function executeSendsFundsToTheSeller(bool isSire) internal {
        initExecuteOffer(isSire);
        offer(isSire, EXP_PRICE);
        uint256 buyerBalBefore = buyer.balance;
        uint256 sellerBalBefore = kitty.owner.balance;

        executeOffer(isSire, EXP_PRICE);

        // the JS test's buyer check had no assertion; pranked calls cost no gas, so it is exact here
        assertEq(buyer.balance, buyerBalBefore - EXP_PRICE, "buyer balance");
        assertEq(kitty.owner.balance, sellerBalBefore + EXP_PRICE, "seller balance");
    }

    function executeSetsTheOfferInactive(bool isSire) internal {
        initExecuteOffer(isSire);
        offer(isSire, EXP_PRICE);

        executeOffer(isSire, EXP_PRICE);

        assertFalse(kittyMarketPlace.hasActiveOffer(kitty.kittyId));
    }

    function executeEmitsAMarketEvent(bool isSire, string memory txType) internal {
        initExecuteOffer(isSire);
        offer(isSire, EXP_PRICE);
        expectMarketEvent(txType, buyer, kitty.kittyId);

        executeOffer(isSire, EXP_PRICE);
    }

    function executeRevertsIfTheValueIsNotThePrice(bool isSire) internal {
        initExecuteOffer(isSire);
        offer(isSire, EXP_PRICE);

        vm.expectRevert("payment must be exact");
        executeOffer(isSire, 0);
    }

    function executeRevertsIfTheOfferIsNotActive(bool isSire) internal {
        initExecuteOffer(isSire);
        offer(isSire, EXP_PRICE);
        vm.prank(kitty.owner);
        kittyMarketPlace.removeOffer(kitty.kittyId);

        vm.expectRevert("offer not active");
        executeOffer(isSire, EXP_PRICE);
    }

    // Market: Execute offer: Buy Kitty

    function test_market_buyKitty_ShouldTransferTheKittyToTheBuyer() public {
        initExecuteOffer(false);
        offer(false, EXP_PRICE);

        executeOffer(false, EXP_PRICE);

        assertEq(kittyFactory.ownerOf(kitty.kittyId), buyer);
    }

    function test_market_buyKitty_ShouldSendFundsToTheSeller() public {
        executeSendsFundsToTheSeller(false);
    }

    function test_market_buyKitty_ShouldSetTheOfferAsInactive() public {
        executeSetsTheOfferInactive(false);
    }

    function test_market_buyKitty_ShouldEmitAMarketTransactionEventOfTypeBuy() public {
        executeEmitsAMarketEvent(false, BUY);
    }

    function test_market_buyKitty_ShouldRevertIfTheValueSentDoesNotEqualTheSellingPrice() public {
        executeRevertsIfTheValueIsNotThePrice(false);
    }

    function test_market_buyKitty_ShouldRevertIfTheOrderIsNotActive() public {
        executeRevertsIfTheOfferIsNotActive(false);
    }

    // Market: Execute offer: Purchase sire rites

    function test_market_buySireRites_ShouldBreedTheSireAndMatron() public {
        initExecuteOffer(true);
        offer(true, EXP_PRICE);

        executeOffer(true, EXP_PRICE);

        uint256 kittenId = 3;
        (,,,, uint32 mumId, uint32 dadId,,,) = kittyFactory.getKitty(kittenId);
        assertEq(mumId, mum.kittyId, "mumId");
        assertEq(dadId, kitty.kittyId, "dadId");
        assertEq(kittyFactory.ownerOf(kittenId), buyer, "owner");
    }

    function test_market_buySireRites_ShouldRevertIfTheMatronIsNotReadyToBreed() public {
        initExecuteOffer(true);
        // breed the mum with another dad to start her cooldown
        KittyData memory otherDad = KittyData(3, 0, 0, 0, 3333333387654321, 0, buyer);
        createKitty(kittyFactory, otherDad);
        vm.prank(buyer);
        kittyFactory.breed(otherDad.kittyId, mum.kittyId);
        offer(true, EXP_PRICE);

        vm.expectRevert("matron on cooldown");
        executeOffer(true, EXP_PRICE);
    }

    function test_market_buySireRites_ShouldSendFundsToTheSeller() public {
        executeSendsFundsToTheSeller(true);
    }

    function test_market_buySireRites_ShouldSetTheOfferAsInactive() public {
        executeSetsTheOfferInactive(true);
    }

    function test_market_buySireRites_ShouldEmitAMarketTransactionEventOfTypeSireRites() public {
        executeEmitsAMarketEvent(true, SIRE_RITES);
    }

    function test_market_buySireRites_ShouldRevertIfTheValueSentDoesNotEqualTheSellingPrice() public {
        executeRevertsIfTheValueIsNotThePrice(true);
    }

    function test_market_buySireRites_ShouldRevertIfTheOrderIsNotActive() public {
        executeRevertsIfTheOfferIsNotActive(true);
    }

    // Market: Execute offer, when the seller is a contract

    /// Gives the kitty to a TestSeller, which offers it; it watches the kitty (sell) or the kitten (sire).
    function initSellerContractOffer(bool isSire) internal returns (TestSeller seller) {
        seller = new TestSeller(IERC721(address(kittyFactory)));
        kitty.owner = address(seller);
        initExecuteOffer(isSire);
        offer(isSire, EXP_PRICE);
        seller.watch(isSire ? 3 : kitty.kittyId);
    }

    function executePaysASellerThatNeedsMoreThanTheGasStipend(bool isSire) internal {
        TestSeller seller = initSellerContractOffer(isSire);

        executeOffer(isSire, EXP_PRICE);

        assertEq(seller.received(), EXP_PRICE, "received");
        assertEq(address(seller).balance, EXP_PRICE, "balance");
    }

    function executeRevertsIfTheSellerRejectsThePayment(bool isSire) internal {
        TestSeller seller = initSellerContractOffer(isSire);
        seller.setRejectPayment(true);

        vm.expectRevert("payment failed");
        executeOffer(isSire, EXP_PRICE);
    }

    function executePaysTheSellerLast(bool isSire) internal {
        TestSeller seller = initSellerContractOffer(isSire);

        executeOffer(isSire, EXP_PRICE);

        assertEq(seller.watchedOwnerWhenPaid(), buyer);
    }

    function test_market_buyKitty_ShouldPayASellerContractThatNeedsMoreThanTheGasStipend() public {
        executePaysASellerThatNeedsMoreThanTheGasStipend(false);
    }

    function test_market_buyKitty_ShouldRevertIfTheSellerRejectsThePayment() public {
        executeRevertsIfTheSellerRejectsThePayment(false);
    }

    function test_market_buyKitty_ShouldPayTheSellerAfterTheKittyIsTransferred() public {
        executePaysTheSellerLast(false);
    }

    function test_market_buySireRites_ShouldPayASellerContractThatNeedsMoreThanTheGasStipend() public {
        executePaysASellerThatNeedsMoreThanTheGasStipend(true);
    }

    function test_market_buySireRites_ShouldRevertIfTheSellerRejectsThePayment() public {
        executeRevertsIfTheSellerRejectsThePayment(true);
    }

    function test_market_buySireRites_ShouldPayTheSellerAfterTheKittenIsTransferred() public {
        executePaysTheSellerLast(true);
    }

    // Market: Get all active offers

    /// tokenIds 1-8: sell offers 1, 3, 6 and sire offers 2, 4, 8 are active; 5 (sell) and 7 (sire) are not.
    function createTestOffers() internal {
        address s1 = account1;
        address s2 = account2;
        kittyMarketPlace.test_createOffer(payable(s1), 1000, 1, false, true);
        kittyMarketPlace.test_createOffer(payable(s1), 1000, 2, true, true);
        kittyMarketPlace.test_createOffer(payable(s2), 2000, 3, false, true);
        kittyMarketPlace.test_createOffer(payable(s2), 2000, 4, true, true);
        kittyMarketPlace.test_createOffer(payable(s2), 2000, 5, false, false);
        kittyMarketPlace.test_createOffer(payable(s1), 1500, 6, false, true);
        kittyMarketPlace.test_createOffer(payable(s2), 2000, 7, true, false);
        kittyMarketPlace.test_createOffer(payable(s1), 1500, 8, true, true);
    }

    function expectOffers(uint256[] memory actualIds, uint256[3] memory expIds) internal view {
        assertEq(actualIds.length, expIds.length, "incorrect number of results");
        for (uint256 i = 0; i < expIds.length; i++) {
            assertEq(actualIds[i], expIds[i], "tokenId");
            // getOffer reverts unless the offer is active
            (,,, uint256 tokenId,,) = kittyMarketPlace.getOffer(actualIds[i]);
            assertEq(tokenId, expIds[i], "getOffer tokenId");
        }
    }

    function test_market_getAllActiveOffers_ShouldReturnAllActiveSellOffers() public {
        initMarket();
        createTestOffers();

        expectOffers(kittyMarketPlace.getAllTokenOnSale(), [uint256(1), 3, 6]);
    }

    function test_market_getAllActiveOffers_ShouldReturnAllActiveSireOffers() public {
        initMarket();
        createTestOffers();

        expectOffers(kittyMarketPlace.getAllSireOffers(), [uint256(2), 4, 8]);
    }
}

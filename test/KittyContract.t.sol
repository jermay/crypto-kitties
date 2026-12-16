// SPDX-License-Identifier: ISC
pragma solidity ^0.8.39;

import {stdError} from "forge-std/StdError.sol";

import {KittyTestBase} from "./KittyTestBase.sol";
import {IERC721} from "../contracts/IERC721.sol";
import {TestBadNFTReceiver} from "../contracts/test/TestBadNFTReceiver.sol";
import {TestERC721Receiver} from "../contracts/test/TestERC721Receiver.sol";
import {TestKittyContract} from "../contracts/test/TestKittyContract.sol";

/// Port of test/kittycontract.test.js (ERC721 part of KittyContract). Test names follow `describe` / `it`.
contract KittyContractTests is KittyTestBase {
    TestKittyContract internal kittyContract;
    KittyData internal kitty;
    address internal kittyOwner;
    address internal newOwner;
    address internal account4 = makeAddr("account4");
    address internal account5 = makeAddr("account5");

    string internal constant NOT_APPROVED = "sender not kitty owner OR approved";
    string internal constant FROM_NOT_OWNER = "from address not kitty owner";

    function setUp() public {
        kittyOwner = account1;
        newOwner = account2;
        kitty = KittyData({
            kittyId: 1,
            mumId: 2,
            dadId: 3,
            generation: 4,
            genes: 1234567812345678,
            cooldownIndex: 2,
            owner: kittyOwner
        });
        vm.prank(contractOwner);
        kittyContract = new TestKittyContract();
    }

    function addKitty(KittyData memory cat) internal {
        kittyContract.addKitty(cat.mumId, cat.dadId, cat.generation, cat.genes, cat.cooldownIndex, cat.owner);
    }

    function addApproval(KittyData memory cat, address approved) internal {
        vm.prank(cat.owner);
        kittyContract.approve(approved, cat.kittyId);
    }

    function addKittyAndApproval(KittyData memory cat, address approved) internal {
        addKitty(cat);
        addApproval(cat, approved);
    }

    function setOperator(address operator, bool approved) internal {
        setOperator(kittyContract, kittyOwner, operator, approved);
    }

    // init

    function test_init_ShouldBeCreatedWithTheUnKittySoValidKittiesHaveAnIdAbove0() public view {
        (
            uint256 kittyId,
            uint256 genes,
            uint64 birthTime,
            uint64 cooldownEndTime,
            uint32 mumId,
            uint32 dadId,
            uint16 generation,
            uint16 cooldownIndex,
            address owner
        ) = kittyContract.getKitty(0);
        assertEq(kittyId, 0, "kittyId");
        assertEq(genes, 0, "genes");
        assertEq(birthTime, 0, "birthTime");
        assertEq(cooldownEndTime, 0, "cooldownEndTime");
        assertEq(mumId, 0, "mumId");
        assertEq(dadId, 0, "dadId");
        assertEq(generation, 0, "generation");
        assertEq(cooldownIndex, 0, "cooldownIndex");
        assertEq(owner, address(0), "owner");
    }

    function test_balanceOf_ShouldReturnTheNumberOfKittiesHeldByAnAddress() public {
        kittyContract.setOwnerKittyCount(kittyOwner, 2);

        assertEq(kittyContract.balanceOf(kittyOwner), 2);
    }

    // ownerOf

    function test_ownerOf_ShouldReturnTheOwnerOfAKitty() public {
        addKitty(kitty);

        assertEq(kittyContract.ownerOf(kitty.kittyId), kittyOwner);
    }

    function test_ownerOf_ShouldRevertIfTheKittyIdDoesNotExist() public {
        vm.expectRevert("invalid kittyId");
        kittyContract.ownerOf(123);
    }

    function test_name_ShouldReturnTheContractName() public view {
        assertEq(kittyContract.name(), "Kitty Token");
    }

    function test_symbol_ShouldReturnTheContractSymbol() public view {
        assertEq(kittyContract.symbol(), "CAT");
    }

    // transfer (each test starts with the kitty added)

    function test_transfer_ShouldChangeTheOwnershipOfTheKittyToTheNewAddress() public {
        addKitty(kitty);
        vm.prank(kittyOwner);
        kittyContract.transfer(newOwner, kitty.kittyId);

        assertEq(kittyContract.ownerOf(kitty.kittyId), newOwner, "owner");
        assertEq(kittyContract.balanceOf(kittyOwner), 0, "old owner count");
        assertEq(kittyContract.balanceOf(newOwner), 1, "new owner count");
    }

    function test_transfer_ShouldRevertWithAnArithmeticErrorIfTheOwnersCountWouldUnderflow() public {
        // a corrupted count (0 while owning a kitty): checked arithmetic, not SafeMath (#108)
        addKitty(kitty);
        kittyContract.setOwnerKittyCount(kittyOwner, 0);

        vm.prank(kittyOwner);
        vm.expectRevert(stdError.arithmeticError);
        kittyContract.transfer(newOwner, kitty.kittyId);
    }

    function test_transfer_ShouldEmitATransferEvent() public {
        addKitty(kitty);
        vm.expectEmit(address(kittyContract));
        emit IERC721.Transfer(kittyOwner, newOwner, kitty.kittyId);

        vm.prank(kittyOwner);
        kittyContract.transfer(newOwner, kitty.kittyId);
    }

    function test_transfer_ShouldRevertIfTheSenderDoesNotOwnTheKittyAndIsNotApproved() public {
        addKitty(kitty);
        vm.prank(newOwner);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyContract.transfer(newOwner, kitty.kittyId);
    }

    function test_transfer_ShouldNotRevertIfTheSenderIsNotTheOwnerButIsApproved() public {
        addKitty(kitty);
        address approvedAddress = account3;
        addApproval(kitty, approvedAddress);

        vm.prank(approvedAddress);
        kittyContract.transfer(approvedAddress, kitty.kittyId);
    }

    function test_transfer_ShouldNotRevertIfTheSenderIsNotTheOwnerButIsAnApprovedOperator() public {
        addKitty(kitty);
        address operator = account4;
        setOperator(operator, true);

        vm.prank(operator);
        kittyContract.transfer(operator, kitty.kittyId);
    }

    function test_transfer_ShouldRevertIfTheToAddressIsZero() public {
        addKitty(kitty);
        vm.prank(kittyOwner);
        vm.expectRevert("zero address");
        kittyContract.transfer(address(0), kitty.kittyId);
    }

    function test_transfer_ShouldRevertIfTheToAddressIsTheContractAddress() public {
        addKitty(kitty);
        vm.prank(kittyOwner);
        vm.expectRevert("to contract address");
        kittyContract.transfer(address(kittyContract), kitty.kittyId);
    }

    // transfer: by a sender who is NOT the owner, to a third address
    // (the tests above transfer to the sender itself, which hides a wrong "from")

    function expectTransferFromOwner(address sender) internal {
        address recipient = account5;
        vm.expectEmit(address(kittyContract));
        emit IERC721.Transfer(kittyOwner, recipient, kitty.kittyId);

        vm.prank(sender);
        kittyContract.transfer(recipient, kitty.kittyId);

        assertEq(kittyContract.ownerOf(kitty.kittyId), recipient, "new owner");
        assertEq(kittyContract.balanceOf(kittyOwner), 0, "old owner count");
        assertEq(kittyContract.balanceOf(recipient), 1, "recipient count");
        assertEq(kittyContract.balanceOf(sender), 0, "sender count");
    }

    function test_transfer_toThirdAddress_ShouldTransferFromTheOwnerWhenTheSenderIsApproved() public {
        addKitty(kitty);
        address approvedAddress = account3;
        addApproval(kitty, approvedAddress);

        expectTransferFromOwner(approvedAddress);
    }

    function test_transfer_toThirdAddress_ShouldTransferFromTheOwnerWhenTheSenderIsAnApprovedOperator() public {
        addKitty(kitty);
        address operator = account4;
        setOperator(operator, true);

        expectTransferFromOwner(operator);
    }

    // transfer: approval after a transfer

    function approveThenTransfer() internal returns (address approvedAddress) {
        addKitty(kitty);
        approvedAddress = account3;
        addApproval(kitty, approvedAddress);
        vm.prank(kittyOwner);
        kittyContract.transfer(newOwner, kitty.kittyId);
    }

    function test_transfer_approvalAfterATransfer_ShouldClearTheApprovedAddress() public {
        approveThenTransfer();

        assertEq(kittyContract.getApproved(kitty.kittyId), address(0));
    }

    function test_transfer_approvalAfterATransfer_ShouldRevertIfThePreviouslyApprovedAddressTriesToTransfer()
        public
    {
        address approvedAddress = approveThenTransfer();

        vm.prank(approvedAddress);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyContract.transfer(approvedAddress, kitty.kittyId);
    }

    // approve (each test starts with the kitty added; approvedAddr = newOwner)

    function test_approve_ShouldSetAnApprovalForTheGivenAddress() public {
        addKitty(kitty);
        vm.prank(kitty.owner);
        kittyContract.approve(newOwner, kitty.kittyId);

        assertEq(kittyContract.kittyToApproved(kitty.kittyId), newOwner);
    }

    function test_approve_ShouldEmitAnApprovalEvent() public {
        addKitty(kitty);
        vm.expectEmit(address(kittyContract));
        emit IERC721.Approval(kitty.owner, newOwner, kitty.kittyId);

        vm.prank(kitty.owner);
        kittyContract.approve(newOwner, kitty.kittyId);
    }

    function test_approve_ShouldRevertIfTheSenderIsNotTheOwnerOrApproved() public {
        addKitty(kitty);
        address bogusAddress = account3;

        vm.prank(bogusAddress);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyContract.approve(bogusAddress, kitty.kittyId);
    }

    // JS comment: "is this desired behaviour?"
    function test_approve_ShouldNotRevertIfTheSenderIsNotTheOwnerButIsApproved() public {
        addKitty(kitty);
        address anotherAddress = account3;
        addApproval(kitty, newOwner);

        vm.prank(newOwner);
        kittyContract.approve(anotherAddress, kitty.kittyId);
    }

    function test_approve_ShouldNotRevertIfTheSenderIsNotTheOwnerButIsAnApprovedOperator() public {
        addKitty(kitty);
        address operator = account4;
        setOperator(operator, true);

        vm.prank(operator);
        kittyContract.approve(operator, kitty.kittyId);
    }

    // Get Approved

    function test_getApproved_WhenSetItShouldReturnTheApprovedAddress() public {
        addKittyAndApproval(kitty, account2);

        assertEq(kittyContract.getApproved(kitty.kittyId), account2);
    }

    function test_getApproved_ShouldReturnTheZeroAddressWhenNoApprovalHasBeenSet() public {
        addKitty(kitty);

        assertEq(kittyContract.getApproved(kitty.kittyId), address(0));
    }

    function test_getApproved_ShouldRevertIfTokenIdIsNotValid() public {
        vm.expectRevert("invalid kittyId");
        kittyContract.getApproved(1234);
    }

    // Operator approval for all

    function test_operatorApproval_ShouldSetAndRevokeOperatorApprovalForAnAddress() public {
        address operator = account4;
        setOperator(operator, true);
        assertTrue(kittyContract.isApprovedForAll(kittyOwner, operator), "approved");

        setOperator(operator, false);
        assertFalse(kittyContract.isApprovedForAll(kittyOwner, operator), "revoked");
    }

    function test_operatorApproval_ShouldSupportSettingMultipleOperatorApprovalsPerAddress() public {
        address operator1 = account4;
        setOperator(operator1, true);
        assertTrue(kittyContract.isApprovedForAll(kittyOwner, operator1), "operator 1");

        address operator2 = account5;
        setOperator(operator2, true);
        // as in the JS test: operator 1 is still approved after approving operator 2
        assertTrue(kittyContract.isApprovedForAll(kittyOwner, operator1), "operator 1 after operator 2");
    }

    function test_operatorApproval_ShouldEmitAnApprovalForAllEvent() public {
        address operator1 = account4;
        vm.expectEmit(address(kittyContract));
        emit IERC721.ApprovalForAll(kittyOwner, operator1, true);

        setOperator(operator1, true);
    }

    // transferFrom (each test starts with the kitty added)

    function test_transferFrom_WhenTheSenderIsTheOwnerItShouldTransferOwnership() public {
        addKitty(kitty);
        vm.prank(kitty.owner);
        kittyContract.transferFrom(kitty.owner, newOwner, kitty.kittyId);

        assertEq(kittyContract.ownerOf(kitty.kittyId), newOwner);
    }

    function test_transferFrom_WhenTheSenderIsApprovedItShouldTransferOwnership() public {
        addKitty(kitty);
        address approved = account2;
        addApproval(kitty, approved);

        vm.prank(approved);
        kittyContract.transferFrom(kitty.owner, approved, kitty.kittyId);
    }

    function test_transferFrom_WhenTheSenderIsAnApprovedOperatorItShouldTransferOwnership() public {
        addKitty(kitty);
        address operator1 = account4;
        setOperator(operator1, true);

        vm.prank(operator1);
        kittyContract.transferFrom(kitty.owner, operator1, kitty.kittyId);
    }

    function test_transferFrom_ShouldRevertWhenTheSenderIsNotTheOwnerApprovedOrAnApprovedOperator() public {
        addKitty(kitty);
        address unapproved = account3;

        vm.prank(unapproved);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyContract.transferFrom(kitty.owner, unapproved, kitty.kittyId);
    }

    function test_transferFrom_ShouldRevertIfFromAddressIsNotTheOwner() public {
        addKitty(kitty);
        vm.prank(kittyOwner);
        vm.expectRevert(bytes(FROM_NOT_OWNER));
        kittyContract.transferFrom(newOwner, newOwner, kitty.kittyId);
    }

    function test_transferFrom_ShouldRevertIfToAddressIsTheZeroAddress() public {
        addKitty(kitty);
        vm.prank(kittyOwner);
        vm.expectRevert("zero address");
        kittyContract.transferFrom(kitty.owner, address(0), kitty.kittyId);
    }

    /// transferFrom has no validKittyId check: an unknown tokenId has no owner, so the call
    /// fails the approval check instead.
    function test_transferFrom_ShouldRevertIfTokenIdIsNotValid() public {
        addKitty(kitty);
        vm.prank(kittyOwner);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyContract.transferFrom(kitty.owner, newOwner, 1234);
    }

    // safeTransferFrom (each test starts with the kitty added; the 3-argument version, as in the JS test)

    function test_safeTransferFrom_ShouldTransferOwnershipWhenTheSenderIsTheOwner() public {
        addKitty(kitty);
        vm.prank(kitty.owner);
        kittyContract.safeTransferFrom(kitty.owner, newOwner, kitty.kittyId);

        assertEq(kittyContract.ownerOf(kitty.kittyId), newOwner);
    }

    function test_safeTransferFrom_ShouldTransferWhenTheSenderIsNotTheOwnerButIsApproved() public {
        addKitty(kitty);
        address approved = account3;
        addApproval(kitty, approved);

        vm.prank(approved);
        kittyContract.safeTransferFrom(kitty.owner, approved, kitty.kittyId);

        assertEq(kittyContract.ownerOf(kitty.kittyId), approved);
    }

    function test_safeTransferFrom_ShouldRevertWhenTheSenderIsNotTheOwnerAndNotApproved() public {
        addKitty(kitty);
        address unApproved = account3;

        vm.prank(unApproved);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyContract.safeTransferFrom(kitty.owner, unApproved, kitty.kittyId);
    }

    function test_safeTransferFrom_ShouldRevertIfTheFromAddressIsNotTheOwner() public {
        addKitty(kitty);
        vm.prank(kitty.owner);
        vm.expectRevert(bytes(FROM_NOT_OWNER));
        kittyContract.safeTransferFrom(newOwner, newOwner, kitty.kittyId);
    }

    function test_safeTransferFrom_ShouldRevertIfTheToAddressIsTheZeroAddress() public {
        addKitty(kitty);
        vm.prank(kitty.owner);
        vm.expectRevert("zero address");
        kittyContract.safeTransferFrom(kitty.owner, address(0), kitty.kittyId);
    }

    function test_safeTransferFrom_ShouldTransferWhenTheReceiverIsAnERC721Contract() public {
        addKitty(kitty);
        address erc721Receiver = address(new TestERC721Receiver());

        vm.prank(kitty.owner);
        kittyContract.safeTransferFrom(kitty.owner, erc721Receiver, kitty.kittyId);

        assertEq(kittyContract.ownerOf(kitty.kittyId), erc721Receiver);
    }

    /// The bad receiver only has fallback / receive, which return no data. Decoding the missing bytes4
    /// return value reverts without a reason, so the expected revert data is empty.
    function test_safeTransferFrom_ShouldRevertWhenTheReceiverContractIsNotERC721Compliant() public {
        addKitty(kitty);
        address uncompliantContract = address(new TestBadNFTReceiver());

        vm.prank(kitty.owner);
        vm.expectRevert(bytes(""));
        kittyContract.safeTransferFrom(kitty.owner, uncompliantContract, kitty.kittyId);
    }

    // supports interface

    function test_supportsInterface_ShouldReturnTrueForERC165() public view {
        assertTrue(kittyContract.supportsInterface(0x01ffc9a7));
    }

    function test_supportsInterface_ShouldReturnTrueForERC721() public view {
        assertTrue(kittyContract.supportsInterface(0x80ac58cd));
    }
}

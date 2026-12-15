// SPDX-License-Identifier: ISC
pragma solidity ^0.8.24;

import {KittyTestBase} from "./KittyTestBase.sol";
import {IKittyAdmin} from "./interfaces/IKittyFactory.sol";
import {IKittyAdminTest} from "./interfaces/ITestHelpers.sol";

/// Port of test/kittyAdmin.test.js. Test names follow `describe` / `it`.
contract KittyAdminTests is KittyTestBase {
    IKittyAdminTest internal kittyAdmin;
    address internal testCreator;
    uint256 internal constant STARTING_INDEX = 2;

    function setUp() public {
        testCreator = account1;
        kittyAdmin = IKittyAdminTest(deploy(contractOwner, "KittyAdminTest.sol:KittyAdminTest"));
    }

    // init

    function test_init_ShouldBeCreated() public {
        address instance = deploy(contractOwner, "KittyAdmin.sol:KittyAdmin");
        assertGt(instance.code.length, 0);
    }

    function test_init_ShouldAddTheZeroAddressAtIndexZeroAsAPlaceholder() public view {
        assertEq(kittyAdmin.test_getKittyCreatorFromArray(0), address(0));
    }

    function test_init_ShouldAddTheContractOwnerAtIndex1() public view {
        assertEq(kittyAdmin.test_getKittyCreatorFromArray(1), contractOwner);
        assertEq(kittyAdmin.test_getKittyCreatorFromMapping(contractOwner), 1);
    }

    // addKittyCreator

    function test_addKittyCreator_ShouldAddANewAddress() public {
        vm.prank(contractOwner);
        kittyAdmin.addKittyCreator(testCreator);

        assertEq(kittyAdmin.test_getKittyCreatorFromMapping(testCreator), STARTING_INDEX, "add to mapping");
        assertEq(kittyAdmin.test_getKittyCreatorFromArray(STARTING_INDEX), testCreator, "add to array");
    }

    function test_addKittyCreator_ShouldRevertIfTheSenderIsNotTheOwner() public {
        vm.prank(account2);
        vm.expectRevert("only owner");
        kittyAdmin.addKittyCreator(testCreator);
    }

    function test_addKittyCreator_ShouldEmitAKittyCreatorAddedEvent() public {
        vm.expectEmit(address(kittyAdmin));
        emit IKittyAdmin.KittyCreatorAdded(testCreator);

        vm.prank(contractOwner);
        kittyAdmin.addKittyCreator(testCreator);
    }

    function test_addKittyCreator_ShouldRevertIfAddressIsTheContractAddress() public {
        vm.prank(contractOwner);
        vm.expectRevert("contract address");
        kittyAdmin.addKittyCreator(address(kittyAdmin));
    }

    function test_addKittyCreator_ShouldRevertIfTheAddressIsTheZeroAddress() public {
        vm.prank(contractOwner);
        vm.expectRevert("zero address");
        kittyAdmin.addKittyCreator(address(0));
    }

    // removeKittyCreator (each test starts with testCreator added)

    function addTestCreator() internal {
        vm.prank(contractOwner);
        kittyAdmin.addKittyCreator(testCreator);
    }

    function test_removeKittyCreator_ShouldRemoveTheAddressFromTheMapping() public {
        addTestCreator();
        vm.prank(contractOwner);
        kittyAdmin.removeKittyCreator(testCreator);

        assertEq(kittyAdmin.test_getKittyCreatorFromMapping(testCreator), 0);
    }

    function test_removeKittyCreator_ShouldRemoveTheAddressFromTheArray() public {
        addTestCreator();
        vm.prank(contractOwner);
        kittyAdmin.removeKittyCreator(testCreator);

        assertEq(kittyAdmin.test_getKittyCreatorFromArray(STARTING_INDEX), address(0));
    }

    function test_removeKittyCreator_ShouldEmitAKittyCreatorRemovedEvent() public {
        addTestCreator();
        vm.expectEmit(address(kittyAdmin));
        emit IKittyAdmin.KittyCreatorRemoved(testCreator);

        vm.prank(contractOwner);
        kittyAdmin.removeKittyCreator(testCreator);
    }

    function test_removeKittyCreator_ShouldRevertIfTheSenderIsNotTheOwner() public {
        addTestCreator();
        vm.prank(account2);
        vm.expectRevert("only owner");
        kittyAdmin.removeKittyCreator(testCreator);
    }

    // getKittyCreators

    function test_getKittyCreators_ShouldReturnTheAddressesOfAllTheKittyCreators() public {
        address[3] memory testCreators = [account1, makeAddr("account7"), makeAddr("account5")];
        vm.startPrank(contractOwner);
        for (uint256 i = 0; i < testCreators.length; i++) {
            kittyAdmin.addKittyCreator(testCreators[i]);
        }
        kittyAdmin.removeKittyCreator(testCreators[1]);
        vm.stopPrank();

        address[] memory result = kittyAdmin.getKittyCreators();

        // length includes the placeholder and the owner, which are added by default
        assertEq(result.length, testCreators.length + 2, "length");
        assertEq(result[0], address(0), "placeholder");
        assertEq(result[1], contractOwner, "owner");
        assertEq(result[2], testCreators[0], "index 1");
        assertEq(result[3], address(0), "removed");
        assertEq(result[4], testCreators[2], "index 3");
    }

    // onlyKittyCreator modifier (the JS describe said onlyKittyOwner)

    function test_onlyKittyCreator_ShouldSucceedIfTheSenderIsAKittyCreator() public {
        addTestCreator();

        vm.prank(testCreator);
        assertTrue(kittyAdmin.testOnlyKittyCreatorModifier());
    }

    function test_onlyKittyCreator_ShouldRevertIfTheSenderIsNotAKittyCreator() public {
        vm.prank(account3);
        vm.expectRevert("must be a kitty creator");
        kittyAdmin.testOnlyKittyCreatorModifier();
    }
}

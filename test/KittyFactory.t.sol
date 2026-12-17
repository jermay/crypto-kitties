// SPDX-License-Identifier: ISC
pragma solidity ^0.9.0;

import {Vm} from "forge-std/Vm.sol";

import {KittyTestBase} from "./KittyTestBase.sol";
import {KittyFactory} from "../contracts/KittyFactory.sol";
import {TestKittyFactory} from "../contracts/test/TestKittyFactory.sol";

/**
 * Port of test/kittyfactorytest.js. Test names follow `describe` / `it`; each case of a
 * JS `forEach` table is its own test function calling a shared helper.
 */
contract KittyFactoryTests is KittyTestBase {
    TestKittyFactory internal kittyFactory;
    address internal kittyOwner;
    address internal testAccount;
    KittyData internal dad;
    KittyData internal mum;

    /// A fixed "now" (2023-11-14): forge starts at timestamp 1, the JS tests ran at wall-clock time.
    uint256 internal constant START_TIME = 1_700_000_000;

    string internal constant NOT_APPROVED = "sender not kitty owner OR approved";

    function setUp() public {
        vm.warp(START_TIME);
        vm.prank(contractOwner);
        kittyFactory = new TestKittyFactory();
        kittyOwner = account1;
        testAccount = account2;
        dad = KittyData({
            kittyId: 1,
            mumId: 0,
            dadId: 0,
            generation: 0,
            genes: 1112131415161718,
            cooldownIndex: 0,
            owner: kittyOwner
        });
        mum = KittyData({
            kittyId: 2,
            mumId: 0,
            dadId: 0,
            generation: 0,
            genes: 2122232425262728,
            cooldownIndex: 0,
            owner: kittyOwner
        });
    }

    function test_ShouldBeCreated() public {
        vm.prank(contractOwner);
        address instance = address(new KittyFactory());
        assertGt(instance.code.length, 0);
    }

    function addGen0Kitty(uint256 dna, address from) internal returns (uint256) {
        vm.prank(from);
        return kittyFactory.createKittyGen0(dna);
    }

    function createParents() internal {
        createKitty(kittyFactory, dad);
        createKitty(kittyFactory, mum);
    }

    function createGenXParents(uint256 parentGen) internal {
        dad.generation = parentGen;
        mum.generation = parentGen;
        createParents();
    }

    function breedParents() internal returns (uint256) {
        vm.prank(kittyOwner);
        return kittyFactory.breed(dad.kittyId, mum.kittyId);
    }

    function breedGenXParents(uint256 parentGen) internal {
        createGenXParents(parentGen);
        breedParents();
    }

    struct BirthEvent {
        address owner;
        uint256 kittyId;
        uint256 mumId;
        uint256 dadId;
        uint256 genes;
    }

    /// The Birth event in the logs recorded since vm.recordLogs(). Fails if there is none.
    function recordedBirth() internal view returns (BirthEvent memory birth) {
        Vm.Log[] memory logs = vm.getRecordedLogs();
        for (uint256 i = 0; i < logs.length; i++) {
            if (logs[i].emitter == address(kittyFactory) && logs[i].topics[0] == KittyFactory.Birth.selector) {
                (birth.owner, birth.kittyId, birth.mumId, birth.dadId, birth.genes) =
                    abi.decode(logs[i].data, (address, uint256, uint256, uint256, uint256));
                return birth;
            }
        }
        revert("no Birth event");
    }

    // Create Gen 0 Kitty (each test starts with testKittyCreator added and one gen 0 kitty created)

    uint256 internal constant GEN0_GENES = 1234567812345643; // 12 34 56 78 1 2 34 56 4 3

    function createGen0Kitty() internal returns (address testKittyCreator) {
        testKittyCreator = account3;
        vm.prank(contractOwner);
        kittyFactory.addKittyCreator(testKittyCreator);
        addGen0Kitty(GEN0_GENES, testKittyCreator);
    }

    function test_createGen0Kitty_ShouldStoreTheNewKitty() public {
        address testKittyCreator = createGen0Kitty();

        (, uint256 genes,,, uint32 mumId, uint32 dadId, uint16 generation, uint16 cooldownIndex,) =
            kittyFactory.getKitty(1);
        assertEq(mumId, 0, "mumId");
        assertEq(dadId, 0, "dadId");
        assertEq(generation, 0, "generation");
        assertEq(cooldownIndex, 0, "cooldownIndex");
        assertEq(genes, GEN0_GENES, "genes");
        assertEq(kittyFactory.ownerOf(1), testKittyCreator, "owner");
    }

    function test_createGen0Kitty_ShouldRecordTheOwnershipOfTheNewKitty() public {
        address testKittyCreator = createGen0Kitty();

        assertEq(kittyFactory.ownerOf(1), testKittyCreator);
    }

    function test_createGen0Kitty_ShouldUpdateTheOwnerCount() public {
        address testKittyCreator = createGen0Kitty();

        assertEq(kittyFactory.balanceOf(testKittyCreator), 1);
    }

    function test_createGen0Kitty_ShouldEmitABirthEvent() public {
        address testKittyCreator = account3;
        vm.prank(contractOwner);
        kittyFactory.addKittyCreator(testKittyCreator);

        vm.expectEmit(address(kittyFactory));
        emit KittyFactory.Birth(testKittyCreator, 1, 0, 0, GEN0_GENES);
        addGen0Kitty(GEN0_GENES, testKittyCreator);
    }

    function test_createGen0Kitty_ShouldUpdateTheGen0Counter() public {
        createGen0Kitty();

        assertEq(kittyFactory.getGen0Count(), 1);
    }

    function test_createGen0Kitty_ShouldRevertIfGen0CounterWouldExceedTheGen0CreationLimit() public {
        createGen0Kitty();
        kittyFactory.test_setGenZeroCounter(kittyFactory.CREATION_LIMIT_GEN0());

        vm.prank(contractOwner);
        vm.expectRevert("gen0 limit exceeded");
        kittyFactory.createKittyGen0(GEN0_GENES);
    }

    function test_createGen0Kitty_ShouldRevertIfTheSenderIsNotAKittyCreator() public {
        createGen0Kitty();

        vm.prank(testAccount);
        vm.expectRevert("must be a kitty creator");
        kittyFactory.createKittyGen0(GEN0_GENES);
    }

    // createKittyGen0 DNA validation (gene ranges: see geneRange below)

    /// lowest valid value of every gene: 10 10 10 10 1 0 10 10 0 0
    uint256 internal constant MIN_GENES = 1010101010101000;
    /// highest valid value of every gene: 99 99 99 99 7 3 99 99 4 7
    uint256 internal constant MAX_GENES = 9999999973999947;

    /// returns _dna with gene `index` (0 = body colour, leftmost) replaced by `value`
    function withGene(uint256 dna, uint256 index, uint256 value) internal pure returns (uint256) {
        // number of digits to the right of the gene
        uint256 shift = 0;
        for (uint256 i = 9; i > index; i--) {
            (uint256 d,,) = geneRange(i);
            shift += d;
        }
        (uint256 digits,,) = geneRange(index);
        uint256 low = dna % (10 ** shift);
        uint256 high = dna / (10 ** (shift + digits));
        return (high * (10 ** digits) + value) * (10 ** shift) + low;
    }

    function expectGen0Reverts(uint256 dna, address creator, string memory context) internal {
        vm.prank(creator);
        try kittyFactory.createKittyGen0(dna) {
            fail(string.concat(context, ": DNA ", vm.toString(dna), " was accepted"));
        } catch Error(string memory reason) {
            assertEq(reason, "invalid dna", context);
        }
    }

    function test_createGen0Kitty_ShouldAcceptTheLowestAndHighestValidGenes() public {
        address creator = createGen0Kitty();

        addGen0Kitty(MIN_GENES, creator);
        addGen0Kitty(MAX_GENES, creator);

        (, uint256 minGenes,,,,,,,) = kittyFactory.getKitty(2);
        (, uint256 maxGenes,,,,,,,) = kittyFactory.getKitty(3);
        assertEq(minGenes, MIN_GENES, "min");
        assertEq(maxGenes, MAX_GENES, "max");
    }

    function test_createGen0Kitty_ShouldRevertIfAGeneIsBelowItsMin() public {
        address creator = createGen0Kitty();

        for (uint256 i = 0; i < 10; i++) {
            (,uint256 min,) = geneRange(i);
            if (min == 0) continue;
            expectGen0Reverts(withGene(MIN_GENES, i, min - 1), creator, string.concat("gene ", vm.toString(i)));
        }
    }

    function test_createGen0Kitty_ShouldRevertIfAGeneIsAboveItsMax() public {
        address creator = createGen0Kitty();

        for (uint256 i = 0; i < 10; i++) {
            (uint256 digits,, uint256 max) = geneRange(i);
            if (max == 10 ** digits - 1) continue; // every value that fits is valid (colours)
            expectGen0Reverts(withGene(MAX_GENES, i, max + 1), creator, string.concat("gene ", vm.toString(i)));
        }
    }

    function test_createGen0Kitty_ShouldRevertIfTheDnaIsNot16Digits() public {
        address creator = createGen0Kitty();

        expectGen0Reverts(0, creator, "zero");
        expectGen0Reverts(MAX_GENES / 10, creator, "15 digits");
        expectGen0Reverts(1e16 + MIN_GENES, creator, "17 digits");
        expectGen0Reverts(type(uint256).max, creator, "max uint");
    }

    // Kitties of (each test starts with kitties 1 and 3 owned by contractOwner, 2 by testAccount)

    function createKittiesOfTestKitties() internal {
        createKitty(kittyFactory, KittyData(0, 0, 0, 0, 1111111111111111, 0, contractOwner));
        createKitty(kittyFactory, KittyData(0, 0, 0, 0, 2222222222222222, 0, testAccount));
        createKitty(kittyFactory, KittyData(0, 0, 0, 0, 3333333333333333, 0, contractOwner));
    }

    function assertIds(uint256[] memory actual, uint256 id1, uint256 id2) internal pure {
        assertEq(actual.length, 2, "length");
        assertEq(actual[0], id1, "first id");
        assertEq(actual[1], id2, "second id");
    }

    function test_kittiesOf_ShouldReturnAllTheKittyIdsOwnedByTheGivenAddress() public {
        createKittiesOfTestKitties();

        assertIds(kittyFactory.kittiesOf(contractOwner), 1, 3);
    }

    function test_kittiesOf_ShouldReturnAnEmptyArrayIfTheOwnerHasNoKitties() public {
        createKittiesOfTestKitties();

        assertEq(kittyFactory.kittiesOf(makeAddr("account9")).length, 0);
    }

    function test_kittiesOf_ShouldReturnOnlyTheKittiesFoundIfTheOwnerKittyCountIsTooHigh() public {
        createKittiesOfTestKitties();
        // a stored count higher than the kitties owned (the old transfer bug could cause it)
        // used to make kittiesOf loop past the last kitty until it ran out of gas
        kittyFactory.setOwnerKittyCount(contractOwner, 5);

        assertIds(kittyFactory.kittiesOf(contractOwner), 1, 3);
    }

    // Mix DNA

    function test_mixDna_ShouldMixTheDnaAccordingToTheMaskAndSeed() public view {
        uint256 mumDna = 1122334456778890;
        uint256 dadDna = 9988776604332215;
        uint256 masterSeed = 1705; // % 1023 = 10 1010 1010 in binary
        // if the dnaSeed is 1 choose Dad gene, if 0 Mom gene
        // if the randomSeed digit is higher then the RANDOM_DNA_THRESHOLD
        // choose the random value instead of a parent gene
        // randomSeed:    8  3  8  2 3 5  4  3 9 8
        // randomValues: 62 77 47 79 1 3 48 49 2 8
        //                *     *              * *
        // mixed:        62 22 47 44 0 6 33 88 2 8
        // out-of-range genes are mapped into range (min + value % range):
        // eyeShape 0 -> 1, pattern 6 -> 2, mysterious 8 -> 0
        uint256 expDna = 6222474412338820;

        assertEq(kittyFactory.mixDna(dadDna, mumDna, masterSeed), expDna);
    }

    /// [digits, min, max] per gene, in DNA order (see src/components/js/dna.js)
    function geneRange(uint256 index) internal pure returns (uint256 digits, uint256 min, uint256 max) {
        if (index < 4) return (2, 10, 99); // body, accent, eye, ear colour
        if (index == 4) return (1, 1, 7); // eye shape
        if (index == 5) return (1, 0, 3); // pattern
        if (index < 8) return (2, 10, 99); // pattern colour, pattern accent colour
        if (index == 8) return (1, 0, 4); // animation
        return (1, 0, 7); // mysterious
    }

    function expectValidDna(uint256 dna, uint256 seed) internal pure {
        string memory context = string.concat("seed ", vm.toString(seed), ": DNA ", vm.toString(dna));
        assertTrue(dna >= 1e15 && dna < 1e16, string.concat(context, " length"));
        // read the genes from the right: the last gene is the lowest digits
        uint256 rest = dna;
        for (uint256 i = 10; i > 0; i--) {
            (uint256 digits, uint256 min, uint256 max) = geneRange(i - 1);
            uint256 gene = rest % (10 ** digits);
            rest /= 10 ** digits;
            assertTrue(
                gene >= min && gene <= max, string.concat(context, " gene ", vm.toString(i - 1))
            );
        }
    }

    function test_mixDna_ShouldKeepEveryGeneInItsValidRangeForManySeeds() public view {
        // valid parents, so only the random genes can go out of range
        uint256 validMum = 1013934272421341;
        uint256 validDad = 9988776643332243;
        for (uint256 i = 0; i < 150; i++) {
            uint256 seed = 1600000000 + i * 7919;
            expectValidDna(kittyFactory.mixDna(validDad, validMum, seed), seed);
        }
    }

    function test_mixDna_ShouldMapOutOfRangeParentGenesIntoRange() public view {
        // parents with the worst-case genes: 00 colours (DNA loses its leading zeros) and 9s
        uint256 badMum = 99000099; // 0000000099000099
        uint256 badDad = 9999999999999999;
        for (uint256 i = 0; i < 50; i++) {
            uint256 seed = 1600000000 + i * 104729;
            expectValidDna(kittyFactory.mixDna(badDad, badMum, seed), seed);
        }
    }

    // breed (the kitten is kittyId 3: dad 1, mum 2, owned by kittyOwner)

    uint256 internal constant KITTEN_ID = 3;

    function test_breed_ShouldCreateANewKittyAssignedToTheSender() public {
        createParents();

        breedParents();

        (uint256 kittyId,,,, uint32 mumId, uint32 dadId, uint16 generation, uint16 cooldownIndex,) =
            kittyFactory.getKitty(KITTEN_ID);
        assertEq(kittyId, KITTEN_ID, "kittyId");
        assertEq(mumId, mum.kittyId, "mumId");
        assertEq(dadId, dad.kittyId, "dadId");
        assertEq(generation, 1, "generation");
        assertEq(cooldownIndex, 0, "cooldownIndex");
        assertEq(kittyFactory.ownerOf(KITTEN_ID), kittyOwner, "owner");
    }

    function test_breed_ShouldEmitABirthEvent() public {
        createParents();

        vm.recordLogs();
        breedParents();

        // the genes are random (seeded with the block time), so they are not checked
        BirthEvent memory birth = recordedBirth();
        assertEq(birth.owner, kittyOwner, "owner");
        assertEq(birth.kittyId, KITTEN_ID, "kittyId");
        assertEq(birth.mumId, mum.kittyId, "mumId");
        assertEq(birth.dadId, dad.kittyId, "dadId");
    }

    function test_breed_ShouldRevertIfTheSenderDoesNotOwnTheDadKitty() public {
        dad.owner = account3;
        createParents();

        vm.prank(kittyOwner);
        vm.expectRevert("not owner of _dadId or sire approved");
        kittyFactory.breed(dad.kittyId, mum.kittyId);
    }

    function test_breed_ShouldRevertIfTheSenderDoesNotOwnTheMumKitty() public {
        mum.owner = account3;
        createParents();

        vm.prank(kittyOwner);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyFactory.breed(dad.kittyId, mum.kittyId);
    }

    // breed: when siring (the dad belongs to account3, who sire-approves the mum)

    function sireApproveMum() internal {
        dad.owner = account3;
        createParents();
        vm.prank(dad.owner);
        kittyFactory.sireApprove(dad.kittyId, mum.kittyId, true);
    }

    function test_breed_whenSiring_ShouldNotRevertIfTheSenderDoesNotOwnTheDadKittyButIsApproved() public {
        sireApproveMum();

        vm.recordLogs();
        vm.prank(mum.owner);
        kittyFactory.breed(dad.kittyId, mum.kittyId);

        recordedBirth();
    }

    function test_breed_whenSiring_ShouldResetTheSireApprovalToFalse() public {
        sireApproveMum();

        vm.prank(mum.owner);
        kittyFactory.breed(dad.kittyId, mum.kittyId);

        assertFalse(kittyFactory.isApprovedForSiring(dad.kittyId, mum.kittyId));
    }

    // breed: ready to breed

    function test_breed_readyToBreed_ShouldReturnTrueIfTheCooldownEndTimeHasPassed() public {
        createKitty(kittyFactory, dad);

        assertTrue(kittyFactory.readyToBreed(dad.kittyId));
    }

    function test_breed_readyToBreed_ShouldReturnFalseIfCooldownTimeHasNotYetPassed() public {
        createKitty(kittyFactory, dad);
        kittyFactory.test_setKittyCooldownEnd(dad.kittyId, uint64(block.timestamp + 1 hours));

        assertFalse(kittyFactory.readyToBreed(dad.kittyId));
    }

    // breed: kitten cooldownIndex should be half the generation number rounded down

    function expectKittenCooldownIndex(uint256 parentGen, uint256 kittenCooldownIndex) internal {
        breedGenXParents(parentGen);

        (,,,,,,, uint16 cooldownIndex,) = kittyFactory.getKitty(KITTEN_ID);
        assertEq(cooldownIndex, kittenCooldownIndex);
    }

    function test_breed_kitten_cooldownIndex_SameAsParent_ParentGen2() public {
        expectKittenCooldownIndex(2, 1);
    }

    function test_breed_kitten_cooldownIndex_HigherThanParent_ParentGen3() public {
        expectKittenCooldownIndex(3, 2);
    }

    function test_breed_kitten_cooldownIndex_CapAboveGen26_ParentGen27() public {
        expectKittenCooldownIndex(27, 13);
    }

    // breed: kitten generation number should always be 1 higher than max of parents

    function expectKittenGeneration(uint256 mumGen, uint256 dadGen, uint256 kittenGen) internal {
        mum.generation = mumGen;
        dad.generation = dadGen;
        createParents();

        breedParents();

        (,,,,,, uint16 generation,,) = kittyFactory.getKitty(KITTEN_ID);
        assertEq(generation, kittenGen);
    }

    function test_breed_kitten_generation_SameGen_Mum0Dad0() public {
        expectKittenGeneration(0, 0, 1);
    }

    function test_breed_kitten_generation_MumYounger_Mum1Dad0() public {
        expectKittenGeneration(1, 0, 2);
    }

    function test_breed_kitten_generation_DadYounger_Mum1Dad3() public {
        expectKittenGeneration(1, 3, 4);
    }

    // breed: parents' cooldown end time should be "now" plus the cooldown for their index

    function expectParentCooldownEnd(uint256 parentGen, uint256 cooldown) internal {
        breedGenXParents(parentGen);

        uint256 expEnd = kittyFactory.getNow() + cooldown;
        (,,, uint64 dadCooldownEnd,,,,,) = kittyFactory.getKitty(dad.kittyId);
        (,,, uint64 mumCooldownEnd,,,,,) = kittyFactory.getKitty(mum.kittyId);
        assertEq(dadCooldownEnd, expEnd, "dad");
        assertEq(mumCooldownEnd, expEnd, "mum");
    }

    function test_breed_parents_cooldownEndTime_ParentGen0_1Minute() public {
        expectParentCooldownEnd(0, 1 minutes); // cooldownIndex 0
    }

    function test_breed_parents_cooldownEndTime_ParentGen10_1Hour() public {
        expectParentCooldownEnd(10, 1 hours); // cooldownIndex 5
    }

    function test_breed_parents_cooldownEndTime_ParentGen20_1Day() public {
        expectParentCooldownEnd(20, 1 days); // cooldownIndex 10
    }

    function test_breed_parents_cooldownEndTime_ParentGen26_7DaysMax() public {
        expectParentCooldownEnd(26, 7 days); // cooldownIndex 13
    }

    // breed: parents' cooldown index should increment except when at the cap

    function expectParentCooldownIndex(uint256 parentGen, uint256 expIndex) internal {
        breedGenXParents(parentGen);

        (,,,,,,, uint16 mumIndex,) = kittyFactory.getKitty(mum.kittyId);
        (,,,,,,, uint16 dadIndex,) = kittyFactory.getKitty(dad.kittyId);
        assertEq(mumIndex, expIndex, "mum");
        assertEq(dadIndex, expIndex, "dad");
    }

    function test_breed_parents_cooldownIndex_UnderCap_ParentGen2() public {
        expectParentCooldownIndex(2, 2);
    }

    function test_breed_parents_cooldownIndex_BeforeCap_ParentGen24() public {
        expectParentCooldownIndex(24, 13);
    }

    function test_breed_parents_cooldownIndex_AtCap_ParentGen26() public {
        expectParentCooldownIndex(26, 13);
    }

    // breed: parents on cooldown

    function expectRevertOnCooldown(uint256 kittyId, string memory reason) internal {
        createGenXParents(9);
        kittyFactory.test_setKittyCooldownEnd(kittyId, uint64(block.timestamp + 1 hours));

        vm.prank(kittyOwner);
        vm.expectRevert(bytes(reason));
        kittyFactory.breed(dad.kittyId, mum.kittyId);
    }

    function test_breed_parents_ShouldRevertIfTheMumIsOnCooldown() public {
        expectRevertOnCooldown(mum.kittyId, "mum on cooldown");
    }

    function test_breed_parents_ShouldRevertIfTheDadIsOnCooldown() public {
        expectRevertOnCooldown(dad.kittyId, "dad on cooldown");
    }

    // sire approval (the mum belongs to testAccount, the dad to kittyOwner)

    function createSireApprovalParents() internal {
        mum.owner = testAccount;
        createGenXParents(0);
    }

    function test_sireApproval_ShouldSetApprovalForTheGivenDadAndMomKitties() public {
        createSireApprovalParents();

        vm.prank(dad.owner);
        kittyFactory.sireApprove(dad.kittyId, mum.kittyId, true);

        assertTrue(kittyFactory.isApprovedForSiring(dad.kittyId, mum.kittyId));
    }

    function test_sireApproval_ShouldSetApprovalToFalse() public {
        createSireApprovalParents();

        vm.prank(dad.owner);
        kittyFactory.sireApprove(dad.kittyId, mum.kittyId, false);

        assertFalse(kittyFactory.isApprovedForSiring(dad.kittyId, mum.kittyId));
    }

    function test_sireApproval_ShouldRevertIfTheSenderDoesNotOwnDadIdAndIsNotApproved() public {
        createSireApprovalParents();

        vm.prank(mum.owner);
        vm.expectRevert(bytes(NOT_APPROVED));
        kittyFactory.sireApprove(dad.kittyId, mum.kittyId, true);
    }

    function test_sireApproval_ShouldNotRevertIfTheSenderDoesNotOwnDadIdButIsApproved() public {
        createSireApprovalParents();
        setOperator(kittyFactory, dad.owner, mum.owner, true);

        vm.prank(mum.owner);
        kittyFactory.sireApprove(dad.kittyId, mum.kittyId, true);

        assertTrue(kittyFactory.isApprovedForSiring(dad.kittyId, mum.kittyId));
    }
}

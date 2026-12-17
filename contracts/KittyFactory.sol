// SPDX-License-Identifier: ISC
pragma solidity ^0.9.0;

import "./KittyContract.sol";
import "./KittyAdmin.sol";

contract KittyFactory is KittyContract, KittyAdmin {
    uint256 public constant CREATION_LIMIT_GEN0 = 65535;
    uint256 public constant NUM_CATTRIBUTES = 10;
    uint256 public constant DNA_LENGTH = 16;
    uint256 public constant RANDOM_DNA_THRESHOLD = 7;
    uint256 internal _gen0Counter;

    // tracks approval for a kittyId in sire market offers
    mapping(uint256 => address) sireAllowedToAddress;

    event Birth(
        address owner,
        uint256 kittyId,
        uint256 mumId,
        uint256 dadId,
        uint256 genes
    );

    /// @dev cooldown duration after breeding
    uint32[14] public cooldowns = [
        uint32(1 minutes),
        uint32(2 minutes),
        uint32(5 minutes),
        uint32(10 minutes),
        uint32(30 minutes),
        uint32(1 hours),
        uint32(2 hours),
        uint32(4 hours),
        uint32(8 hours),
        uint32(16 hours),
        uint32(1 days),
        uint32(2 days),
        uint32(4 days),
        uint32(7 days)
    ];

    function kittiesOf(address _owner) public view returns (uint256[] memory) {
        // get the number of kittes owned by _owner
        uint256 ownerCount = ownerKittyCount[_owner];
        if (ownerCount == 0) {
            return new uint256[](0);
        }

        // iterate through each kittyId until we find all the kitties
        // owned by _owner
        uint256[] memory ids = new uint256[](ownerCount);
        uint256 i = 1;
        uint256 count = 0;
        while (count < ownerCount && i < kitties.length) {
            if (kittyToOwner[i] == _owner) {
                ids[count] = i;
                count += 1;
            }
            i += 1;
        }

        // the stored count can be higher than the kitties found (the old transfer
        // bug could cause it): shrink the array so it has no trailing zero ids
        if (count < ownerCount) {
            assembly {
                mstore(ids, count)
            }
        }

        return ids;
    }

    function getGen0Count() public view returns (uint256) {
        return _gen0Counter;
    }

    function createKittyGen0(uint256 _genes)
        public
        onlyKittyCreator
        returns (uint256)
    {
        require(_gen0Counter < CREATION_LIMIT_GEN0, "gen0 limit exceeded");
        require(_isValidDna(_genes), "invalid dna");

        _gen0Counter += 1;
        return _createKitty(0, 0, 0, _genes, msg.sender);
    }

    function _createKitty(
        uint256 _mumId,
        uint256 _dadId,
        uint256 _generation,
        uint256 _genes,
        address _owner
    ) internal returns (uint256) {
        // cooldownIndex should cap at 13
        // otherwise it's half the generation
        uint16 cooldown = uint16(_generation / 2);
        if (cooldown >= cooldowns.length) {
            cooldown = uint16(cooldowns.length - 1);
        }

        Kitty memory kitty = Kitty({
            genes: _genes,
            birthTime: uint64(block.timestamp),
            cooldownEndTime: uint64(block.timestamp),
            mumId: uint32(_mumId),
            dadId: uint32(_dadId),
            generation: uint16(_generation),
            cooldownIndex: cooldown
        });

        kitties.push(kitty);
        uint256 newKittenId = kitties.length - 1;
        emit Birth(_owner, newKittenId, _mumId, _dadId, _genes);

        _transfer(address(0), _owner, newKittenId);

        return newKittenId;
    }

    function breed(uint256 _dadId, uint256 _mumId)
        public
        returns (uint256)
    {
        require(_eligibleToBreed(_dadId, _mumId), "kitties not eligible");

        Kitty storage dad = kitties[_dadId];
        Kitty storage mum = kitties[_mumId];

        // set parent cooldowns
        _setBreedCooldownEnd(dad);
        _setBreedCooldownEnd(mum);
        _incrementBreedCooldownIndex(dad);
        _incrementBreedCooldownIndex(mum);

        // reset sire approval to fase
        _sireApprove(_dadId, _mumId, false);
        _sireApprove(_mumId, _dadId, false);

        // get kitten attributes
        uint256 newDna = _mixDna(dad.genes, mum.genes, block.timestamp);
        uint256 newGeneration = _getKittenGeneration(dad, mum);

        return _createKitty(_mumId, _dadId, newGeneration, newDna, msg.sender);
    }

    function _eligibleToBreed(uint256 _dadId, uint256 _mumId)
        internal
        view
        onlyApproved(_mumId)
        returns (bool)
    {
        // require(isKittyOwner(_mumId), "not owner of _mumId");
        require(
            isKittyOwner(_dadId) ||
            isApprovedForSiring(_dadId, _mumId),
            "not owner of _dadId or sire approved"
        );
        require(readyToBreed(_dadId), "dad on cooldown");
        require(readyToBreed(_mumId), "mum on cooldown");

        return true;
    }

    function readyToBreed(uint256 _kittyId) public view returns (bool) {
        return kitties[_kittyId].cooldownEndTime <= block.timestamp;
    }

    function _setBreedCooldownEnd(Kitty storage _kitty) internal {
        _kitty.cooldownEndTime = uint64(
            block.timestamp + cooldowns[_kitty.cooldownIndex]
        );
    }

    function _incrementBreedCooldownIndex(Kitty storage _kitty) internal {
        // only increment cooldown if not at the cap
        if (_kitty.cooldownIndex < cooldowns.length - 1) {
            _kitty.cooldownIndex += 1;
        }
    }

    function _getKittenGeneration(Kitty storage _dad, Kitty storage _mum)
        internal
        view
        returns (uint256)
    {
        // generation is 1 higher than max of parents
        if (_dad.generation > _mum.generation) {
            return _dad.generation + 1;
        }

        return _mum.generation + 1;
    }

    function _mixDna(
        uint256 _dadDna,
        uint256 _mumDna,
        uint256 _seed
    ) internal pure returns (uint256) {
        (
            uint16 dnaSeed,
            uint256 randomSeed,
            uint256 randomValues
        ) = _getSeedValues(_seed);
        (
            uint256[10] memory geneSizes,
            uint256[10] memory geneMins,
            uint256[10] memory geneMaxs
        ) = _geneRanges();
        uint256[10] memory geneArray;
        uint256 mask = 1;
        uint256 i;

        for (i = NUM_CATTRIBUTES; i > 0; i--) {
            /*
            if the randomSeed digit is >= than the RANDOM_DNA_THRESHOLD
            of 7 choose the random value instead of a parent gene

            Use dnaSeed with bitwise AND (&) and a mask to choose parent gene
            if 0 then Mum, if 1 then Dad

            randomSeed:    8  3  8  2 3 5  4  3 9 8
            randomValues: 62 77 47 79 1 3 48 49 2 8
                           *     *              * *

            dnaSeed:       1  0  1  0 1 0  1  0 1 0
            mumDna:       11 22 33 44 5 6 77 88 9 0
            dadDna:       99 88 77 66 0 4 33 22 1 5
                              M     M D M  D  M                         
            
            mixed:        62 22 47 44 0 6 33 88 2 8
            childDna:     62 22 47 44 1 2 33 88 2 0
                                      ^ ^         ^
            out-of-range genes are mapped into range with _geneInRange:
            eyeShape 0 -> 1 + 0 % 7 = 1, pattern 6 -> 0 + 6 % 4 = 2,
            mysterious 8 -> 0 + 8 % 8 = 0

            mask:
            00000001 = 1
            00000010 = 2
            00000100 = 4
            etc
            */
            uint256 randSeedValue = randomSeed % 10;
            uint256 dnaMod = 10**geneSizes[i - 1];
            if (randSeedValue >= RANDOM_DNA_THRESHOLD) {
                // use random value
                geneArray[i - 1] = uint16(randomValues % dnaMod);
            } else if (dnaSeed & mask == 0) {
                // use gene from Mum
                geneArray[i - 1] = uint16(_mumDna % dnaMod);
            } else {
                // use gene from Dad
                geneArray[i - 1] = uint16(_dadDna % dnaMod);
            }
            // keep the gene in its valid range: random values can be anything
            // up to dnaMod, and older kitties may carry out-of-range genes
            geneArray[i - 1] = _geneInRange(
                geneArray[i - 1],
                geneMins[i - 1],
                geneMaxs[i - 1]
            );

            // slice off the last gene to expose the next gene
            _mumDna = _mumDna / dnaMod;
            _dadDna = _dadDna / dnaMod;
            randomValues = randomValues / dnaMod;
            randomSeed = randomSeed / 10;

            // shift the DNA mask LEFT by 1 bit
            mask = mask * 2;
        }

        // recombine DNA
        uint256 newGenes = 0;
        for (i = 0; i < NUM_CATTRIBUTES; i++) {
            // add gene
            newGenes = newGenes + geneArray[i];

            // shift dna LEFT to make room for next gene
            if (i != NUM_CATTRIBUTES - 1) {
                uint256 dnaMod = 10**geneSizes[i + 1];
                newGenes = newGenes * dnaMod;
            }
        }

        return newGenes;
    }

    /// @dev number of digits and valid range of each gene, in DNA order (left to right).
    /// Matches the front end's src/components/js/dna.js and the README's DNA table:
    /// 4 colours 10-99, eye shape 1-7, pattern 0-3, 2 pattern colours 10-99,
    /// animation 0-4, mysterious 0-7
    function _geneRanges()
        internal
        pure
        returns (
            uint256[10] memory sizes,
            uint256[10] memory mins,
            uint256[10] memory maxs
        )
    {
        sizes = [uint256(2), 2, 2, 2, 1, 1, 2, 2, 1, 1];
        mins = [uint256(10), 10, 10, 10, 1, 0, 10, 10, 0, 0];
        maxs = [uint256(99), 99, 99, 99, 7, 3, 99, 99, 4, 7];
    }

    /// @dev true if every gene of _genes is in its valid range and there are no
    /// digits left over (a body colour of 10-99 also makes it exactly 16 digits)
    function _isValidDna(uint256 _genes) internal pure returns (bool) {
        (
            uint256[10] memory sizes,
            uint256[10] memory mins,
            uint256[10] memory maxs
        ) = _geneRanges();
        // read the genes from the right: the last gene is the lowest digits
        for (uint256 i = NUM_CATTRIBUTES; i > 0; i--) {
            uint256 dnaMod = 10**sizes[i - 1];
            uint256 gene = _genes % dnaMod;
            if (gene < mins[i - 1] || gene > maxs[i - 1]) {
                return false;
            }
            _genes = _genes / dnaMod;
        }
        return _genes == 0;
    }

    /// @dev returns _gene unchanged if it is within [_min, _max],
    /// otherwise maps it into the range with modulo (same as the front end display)
    function _geneInRange(uint256 _gene, uint256 _min, uint256 _max)
        internal
        pure
        returns (uint256)
    {
        if (_gene >= _min && _gene <= _max) {
            return _gene;
        }
        return _min + (_gene % (_max - _min + 1));
    }

    function _getSeedValues(uint256 _masterSeed)
        internal
        pure
        returns (
            uint16 dnaSeed,
            uint256 randomSeed,
            uint256 randomValues
        )
    {
        uint256 mod = 2**NUM_CATTRIBUTES - 1;
        dnaSeed = uint16(_masterSeed % mod);

        uint256 randMod = 10**NUM_CATTRIBUTES;
        randomSeed =
            uint256(keccak256(abi.encodePacked(_masterSeed))) %
            randMod;

        uint256 valueMod = 10**DNA_LENGTH;
        randomValues =
            uint256(keccak256(abi.encodePacked(_masterSeed, DNA_LENGTH))) %
            valueMod;
    }

    function isApprovedForSiring(uint256 _dadId, uint256 _mumId)
        public
        view
        returns (bool)
    {
        return sireAllowedToAddress[_dadId] == kittyToOwner[_mumId];
    }

    function sireApprove(
        uint256 _dadId,
        uint256 _mumId,
        bool _isApproved
    ) external onlyApproved(_dadId) {
        _sireApprove(_dadId, _mumId, _isApproved);
    }

    function _sireApprove(
        uint256 _dadId,
        uint256 _mumId,
        bool _isApproved
    ) internal {
        if (_isApproved) {
            sireAllowedToAddress[_dadId] = kittyToOwner[_mumId];
        } else {
            delete sireAllowedToAddress[_dadId];
        }
    }
}

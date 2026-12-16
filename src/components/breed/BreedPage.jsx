import React, { useCallback, useEffect, useState } from 'react';
import { formatEther } from 'viem';
import { useDispatch, useSelector } from 'react-redux';
import {
  Row, Col, Button, ButtonGroup
} from 'react-bootstrap';
import styled from 'styled-components';

import BreedList, { BreedListType } from './BreedList';
import CatBox from '../cat/CatBox';
import { CatModel } from '../js/catFactory';
import { BreedProgress, breedReset } from './breedSlice';
import { selectKittyById, selectKittyIdsByOwner } from '../cat/catSlice';
import { selectOfferByKittyId, selectSireOfferIdsForBreeding } from '../market/offerSlice';
import { approveParent, breed, sire } from './breedSaga';
import { MediumCatContainer } from '../cat/CatBoxContainers';
import ApproveMarket from '../market/ApproveMarket';
import { selectIsApproved } from '../wallet/walletSlice';
import { selectTransactionInFlight } from '../transaction/transactionSlice';

const PlaceHolder = styled.div`
    color: white;
    border-radius: 5px;
    height: 10rem;
    display: flex;
    justify-content: center;
    align-items: center;
`;

export default function BreedPage() {
  // from a market sire offer
  // should lock the dad selection
  // breed button should buy the offer
  const dispatch = useDispatch();

  const {
    dadId,
    mumId,
    kittenId,
    progress,
    sireOfferId,
    // error TODO: display errors
  } = useSelector((state) => state.breed);

  const wallet = useSelector((state) => state.wallet);
  const marketApproved = useSelector(selectIsApproved);
  const transactionInFlight = useSelector(selectTransactionInFlight);
  const kittyList = useSelector((state) => selectKittyIdsByOwner(state, wallet.account));
  const sireList = useSelector((state) => selectSireOfferIdsForBreeding(state, wallet.account));

  // start fresh next time: don't come back to an old selection or success view
  useEffect(() => () => dispatch(breedReset()), [dispatch]);

  const [list, setList] = useState(kittyList);
  const [listType, setListType] = useState(BreedListType.user);

  useEffect(() => {
    // update breed list contents when selected list type changes
    if (listType === BreedListType.user) {
      setList(kittyList);
    } else {
      setList(sireList);
    }
  }, [listType, kittyList, sireList]);

  const isSireList = useCallback(
    () => listType === BreedListType.sire,
    [listType]
  );

  const sireOffer = useSelector((state) => selectOfferByKittyId(state, sireOfferId));
  const dadKitty = useSelector((state) => selectKittyById(state, dadId));
  let dad;
  if (dadKitty) {
    dad = new CatModel(dadKitty);
  }

  const mumKitty = useSelector((state) => selectKittyById(state, mumId));
  let mum;
  if (mumKitty) {
    mum = new CatModel(mumKitty);
  }

  const newKitty = useSelector((state) => selectKittyById(state, kittenId));
  let kitten;
  if (newKitty) {
    kitten = new CatModel(newKitty);
  }

  const handleOnSetParent = (kitty, parentType) => {
    dispatch(approveParent({ parentId: kitty.cat.kittyId, parentType, }));
  };

  const onBreedClicked = async () => {
    if (sireOffer) {
      dispatch(sire({ offer: sireOffer, matronId: mumId, }));
    } else {
      dispatch(breed({ mumId, dadId, }));
    }
  };

  const onResetParents = () => {
    dispatch(breedReset());
  };

  const sireCostTxt = sireOffer
    ? ` (${formatEther(BigInt(sireOffer.price))} ETH)` : '';

  // Set Parents
  const parentBoxes = [
    { type: 'Mum', model: mum, },
    { type: `Dad${sireCostTxt}`, model: dad, }
  ].map((data) => (
    <Col key={data.type}>
      <h5>{data.type}</h5>
      {
        data.model
          ? (
            <MediumCatContainer>
              <CatBox model={data.model} />
            </MediumCatContainer>
          )
          : (
            <PlaceHolder className="bg-info">
              <h1>?</h1>
            </PlaceHolder>
          )
      }
    </Col>
  ));

  let instructionContent;
  switch (progress) {
    case BreedProgress.READY:
      // buying sire rites makes the marketplace breed your mum kitty,
      // so the marketplace needs operator approval first
      if (sireOffer && !marketApproved) {
        instructionContent = (
          <div className="d-flex justify-content-center">
            <ApproveMarket
              message={'To buy siring rights, the Marketplace needs your permission to breed '
                + 'your mum kitty with the sire on your behalf.'}
              handleApproveCancel={onResetParents}
            />
          </div>
        );
        break;
      }
      instructionContent = (
        <Button
          className="mt-2"
          onClick={onBreedClicked}
          disabled={transactionInFlight}
        >
          Give them some privacy
          {sireCostTxt}
        </Button>
      );
      break;

    case BreedProgress.BREEDING:
      instructionContent = (
        <Button className="mt-2" disabled>
          Breeding...
        </Button>
      );
      break;

    case BreedProgress.BIRTH:
      instructionContent = (
        <div>
          <p className="text-success">Cogratulations! Your parent kitties now need a rest.</p>
          <Button
            variant="primary"
            onClick={onResetParents}
          >
            Breed Different Kitties
          </Button>
        </div>
      );
      break;

    case BreedProgress.ERROR_SAME_PARENT:
      instructionContent = <p className="bg-warning text-white">The mum and dad kitty must be different!</p>;
      break;

    default:
      instructionContent = <p>Select a Mum and Dad kitty</p>;
      break;
  }

  const kittenBox = kitten
    ? (
      <div className="d-flex flex-column align-items-center mt-4 text-success">
        <h5>A new kitten is born!</h5>
        <CatBox model={kitten} />
      </div>
    )
    : null;

  return (
    <div className="p-2 mt-2">
      <h1 className="text-center">Breed Your Kitties</h1>
      <Row>
        <Col sm={4} className="d-flex flex-column">
          <h5 className="text-center">Kitties</h5>
          <ButtonGroup className="p-1">
            <Button
              variant={isSireList() ? 'light' : 'primary'}
              onClick={() => setListType(BreedListType.user)}
            >
              My Kitties
            </Button>
            <Button
              variant={isSireList() ? 'primary' : 'light'}
              onClick={() => setListType(BreedListType.sire)}
            >
              Sire Offers
            </Button>
          </ButtonGroup>
          <BreedList
            handleOnSetParent={handleOnSetParent}
            kittyIds={list}
            listType={listType}
          />
        </Col>
        <Col sm={8} className="text-center">
          <h5>Parents</h5>
          {instructionContent}
          {kittenBox}
          <Row>{parentBoxes}</Row>
        </Col>
      </Row>
    </div>
  );
}

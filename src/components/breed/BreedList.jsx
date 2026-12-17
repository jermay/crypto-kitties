import React, { useState, useEffect, useCallback } from 'react';
import { formatEther } from 'viem';
import { PropTypes } from 'prop-types';
import {
  ButtonGroup, Button, Badge, Row
} from 'react-bootstrap';
import { useSelector } from 'react-redux';
import moment from 'moment';

import CatBox from '../cat/CatBox';
import { CatModel } from '../js/catFactory';
import { selectKittyById } from '../cat/catSlice';
import { MediumCatContainer } from '../cat/CatBoxContainers';
import { BreedProgress, ParentType } from './breedSlice';
import { selectOfferByKittyId } from '../market/offerSlice';

export const BreedListType = {
  user: 'Your Kitties',
  sire: 'Buy Sire',
};


function useCurrentKitty(list, index) {
  const kittyId = list[index];
  const kitty = useSelector((state) => selectKittyById(state, kittyId));
  const offer = useSelector((state) => selectOfferByKittyId(state, kittyId));

  return {
    kitty: kitty ? new CatModel(kitty) : null,
    offer,
  };
}

export default function BreedList(props) {
  const {
    kittyIds,
    listType,
    handleOnSetParent,
  } = props;

  const [pageNum, setPageNum] = useState(0);
  // the list can shrink while a later kitty is shown (e.g. a sire offer is withdrawn):
  // stay within it
  const index = Math.min(pageNum, Math.max(kittyIds.length - 1, 0));
  const model = useCurrentKitty(kittyIds, index);

  useEffect(() => {
    // reset the page number when the list changes
    setPageNum(0);
  }, [listType]);

  const isSireList = useCallback(
    () => listType === BreedListType.sire,
    [listType]
  );

  const isOnCoolDown = useCallback(
    () => {
      if (model.kitty) {
        const now = moment();
        const cooldownEnd = moment.unix(model.kitty.cat.cooldownEndTime);
        return now.isBefore(cooldownEnd);
      }

      return false;
    },
    [model]
  );

  const [onCooldown, setOnCooldown] = useState(isOnCoolDown());
  useEffect(() => {
    setOnCooldown(isOnCoolDown());
    let timer;
    if (isOnCoolDown()) {
      timer = setInterval(() => {
        setOnCooldown(isOnCoolDown());
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isOnCoolDown, onCooldown, model]);

  // the parents can't change while a kitten is on its way
  const breeding = useSelector((state) => state.breed.progress === BreedProgress.BREEDING);

  const readyStatus = {
    isReady: false,
    msg: '',
  };
  if (!model.kitty) {
    // empty list, or the kitty is still loading: nothing to set as a parent
  } else if (model.offer && listType !== BreedListType.sire) {
    readyStatus.msg = model.offer.isSireOffer
      ? 'Not Ready: Siring'
      : 'Not Ready: On Sale';
  } else if (onCooldown) {
    readyStatus.msg = 'Not Ready: On Cooldown';
  } else {
    readyStatus.isReady = true;
    readyStatus.msg = 'Ready';
  }

  const prevDisabled = (index === 0);
  const nextDisabled = (index >= (kittyIds.length - 1));

  const onPrevKittyClicked = () => {
    if (prevDisabled) {
      return;
    }
    setPageNum(index - 1);
    setOnCooldown(isOnCoolDown());
  };

  const onNextKittyClicked = () => {
    if (nextDisabled) {
      return;
    }
    setPageNum(index + 1);
    setOnCooldown(isOnCoolDown());
  };

  let kittyDisplay = null;
  if (kittyIds.length === 0) {
    kittyDisplay = (
      <p className="m-3">{isSireList() ? 'No sire offers' : 'No kitties'}</p>
    );
  } else if (model.kitty) {
    kittyDisplay = (
      <>
        <Row>
          <span>{model.offer ? `${formatEther(BigInt(model.offer.price))} ETH ` : ''}</span>
          <Badge
            variant={readyStatus.isReady ? 'success' : 'secondary'}
            className="m-1"
          >
            {readyStatus.msg}
          </Badge>
        </Row>
        <MediumCatContainer>
          <CatBox model={model.kitty} />
        </MediumCatContainer>
      </>
    );
  }

  return (
    <div className="d-flex flex-column align-items-center">
      <ButtonGroup>
        <Button
          variant="secondary"
          size="sm"
          disabled={prevDisabled}
          onClick={onPrevKittyClicked}
        >
          Prev Kitty
        </Button>
        <Button
          variant="info"
          size="sm"
          disabled={!readyStatus.isReady || isSireList() || breeding}
          onClick={() => handleOnSetParent(
            model.kitty,
            ParentType.MUM
          )}
        >
          Set as Mum
        </Button>
        <Button
          variant="info"
          size="sm"
          disabled={!readyStatus.isReady || breeding}
          onClick={() => handleOnSetParent(
            model.kitty,
            isSireList() ? ParentType.SIRE : ParentType.DAD
          )}
        >
          Set as Dad
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={nextDisabled}
          onClick={onNextKittyClicked}
        >
          Next Kitty
        </Button>
      </ButtonGroup>
      {kittyDisplay}
    </div>
  );
}

BreedList.propTypes = {
  handleOnSetParent: PropTypes.func.isRequired,
  kittyIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  listType: PropTypes.string.isRequired,
};

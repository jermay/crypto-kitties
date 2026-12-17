import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Row } from 'react-bootstrap';

import CatAction from './CatAction';
import { offerTypes } from '../js/kittyConstants';
import { selectOfferByKittyId, sellKitty, sireKitty } from '../market/offerSlice';
import { buyOffer, cancelOffer } from '../market/offerSaga';
import { selectIsApproved } from '../wallet/walletSlice';
import ApproveMarket from '../market/ApproveMarket';

const SIRE_APPROVAL_MESSAGE = 'In order to offer your kitties as sires you need to give the '
  + 'Marketplace permission to breed with your kitties on your behalf. '
  + 'This is required so the buyer and the owner do not need to be online '
  + 'at the same time.';


export default function CatActions({ kittyId, isBuyMode, }) {
  const dispatch = useDispatch();

  const [offerType, setOfferType] = useState(undefined);
  const offer = useSelector((state) => selectOfferByKittyId(state, kittyId));
  useEffect(() => {
    if (offer) {
      const theOfferType = offer.isSireOffer
        ? offerTypes.sire : offerTypes.sell;
      setOfferType(theOfferType);
    }
  }, [offer]);

  const approved = useSelector(selectIsApproved);
  const [askForApproval, setAskForApproval] = useState(false);
  useEffect(() => {
    // hide the approval button after approval given
    if (askForApproval && approved) {
      setAskForApproval(false);
    }
  }, [askForApproval, approved]);

  const onActionClicked = async (type) => {
    if (!approved) {
      setAskForApproval(true);
    }
    setOfferType(type);
  };

  const handleApproveCancel = () => setAskForApproval(false);

  const createSaleOffer = async (price) => {
    if (approved) {
      dispatch(sellKitty({ kittyId, price, }));
    } else {
      setAskForApproval(true);
    }
  };

  const createSireOffer = async (price) => dispatch(sireKitty({ kittyId, price, }));
  const handleCancelOffer = async () => dispatch(cancelOffer({ kittyId, }));
  const handleBuyKittyClicked = async () => dispatch(buyOffer({ offer, }));
  const handleBackClicked = () => setOfferType(undefined);

  // sire offers handled in the breed page
  // by navigating there with the sireId as a query param
  const handleBuySireOfferClicked = async () => Promise.resolve(true);

  let action;
  if (askForApproval) {
    action = (
      <ApproveMarket
        handleApproveCancel={handleApproveCancel}
        // the default message is about selling
        message={offerType === offerTypes.sire ? SIRE_APPROVAL_MESSAGE : undefined}
      />
    );
  } else {
    switch (offerType) {
      case offerTypes.sell:
        action = (
          <CatAction
            offer={offer}
            btnText="Sell"
            btnTextPlural="Selling"
            isBuyMode={isBuyMode}
            kittyId={kittyId}
            handleBackClicked={handleBackClicked}
            handleCreateOfferClicked={createSaleOffer}
            handleBuyOfferClicked={handleBuyKittyClicked}
            handleCancelOffer={handleCancelOffer}
          />
        );
        break;

      case offerTypes.sire:
        action = (
          <CatAction
            offer={offer}
            btnText="Sire"
            btnTextPlural="Siring"
            isBuyMode={isBuyMode}
            kittyId={kittyId}
            handleBackClicked={handleBackClicked}
            handleCreateOfferClicked={createSireOffer}
            handleBuyOfferClicked={handleBuySireOfferClicked}
            handleCancelOffer={handleCancelOffer}
          />
        );
        break;

      default:
        action = Object.keys(offerTypes).map((keyName) => (
          <Button
            key={keyName}
            className="mr-2"
            onClick={() => onActionClicked(offerTypes[keyName])}
          >
            {offerTypes[keyName]}
          </Button>
        ));
        break;
    }
  }

  return (
    <Row className="pl-4">
      {action}
    </Row>
  );
}

CatActions.propTypes = {
  kittyId: PropTypes.string.isRequired,
  isBuyMode: PropTypes.bool.isRequired,
};

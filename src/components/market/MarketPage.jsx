import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Alert, ButtonGroup } from 'react-bootstrap';

import Offer from './Offer';
import { offerTypes } from '../js/kittyConstants';
import { OfferEventDismiss, selectOfferIdsByType, selectOfferRequestStatus } from './offerSlice';
import { MarketTransType } from './offerSaga';
import { RequestStatus } from '../js/utils';


export default function MarketPage() {
  const dispatch = useDispatch();
  const [currOfferType, setCurrOfferType] = useState(offerTypes.sell);
  const offerIds = useSelector((state) => selectOfferIdsByType(state, currOfferType));
  const offersStatus = useSelector(selectOfferRequestStatus);

  const eventData = useSelector((state) => state.offers.event);
  let eventAlert = null;
  if (eventData) {
    let msg;
    switch (eventData.TxType) {
      case MarketTransType.sellOfferPurchased:
        msg = `Successfully purchased kitty #${eventData.tokenId}`;
        break;
      case MarketTransType.offerCancelled:
        msg = `Offer for kitty #${eventData.tokenId} cancelled!`;
        break;
      default:
        msg = `${eventData.TxType} kitty #${eventData.tokenId}`;
    }
    eventAlert = (
      <Alert
        variant="info"
        dismissible
        show={Boolean(eventData)}
        onClose={() => dispatch(OfferEventDismiss())}
      >
        {msg}
      </Alert>
    );
  }

  const offerBoxes = offerIds.map((id) => <Offer key={id} tokenId={id} />);

  let emptyMessage = null;
  if (!offerIds.length) {
    if (offersStatus === RequestStatus.failed) {
      emptyMessage = 'The offers could not be loaded.';
    } else if (offersStatus === RequestStatus.succeeded) {
      emptyMessage = currOfferType === offerTypes.sire ? 'No sire offers' : 'No kitties for sale';
    } else {
      emptyMessage = 'Loading offers...';
    }
  }

  return (
    <div>
      <h1>Kitty Marketplace</h1>
      <p>Buy and sell kitties!</p>
      {eventAlert}
      <ButtonGroup className="mb-2">
        <Button
          variant={currOfferType === offerTypes.sell ? 'primary' : 'light'}
          onClick={() => setCurrOfferType(offerTypes.sell)}
        >
          Kitties For Sale
        </Button>
        <Button
          variant={currOfferType === offerTypes.sire ? 'primary' : 'light'}
          onClick={() => setCurrOfferType(offerTypes.sire)}
        >
          Sire Offers
        </Button>
      </ButtonGroup>
      {emptyMessage ? <p>{emptyMessage}</p> : null}
      <div className="d-flex flex-wrap">
        {offerBoxes}
      </div>
    </div>
  );
}

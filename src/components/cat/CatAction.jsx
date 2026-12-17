import React, { useEffect, useState } from 'react';
import { formatEther, parseEther } from 'viem';
import PropTypes from 'prop-types';
import {
  Button, Alert, InputGroup, Form
} from 'react-bootstrap';
import styled from 'styled-components';
import { NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

import { selectOfferByKittyId } from '../market/offerSlice';
import { sireOfferSelected } from '../breed/breedSlice';
import { selectTransactionInFlight } from '../transaction/transactionSlice';
import { offerTypes } from '../js/kittyConstants';

const SELL_STATUS = {
  notForSale: 'Not For Sale',
  approvalRequired: 'Approval Required',
  setPrice: 'Set Price',
  sendingOffer: 'Sending Offer',
  offerCreated: 'Offer Created',
  cancellingOffer: 'Cancelling Offer',
  offerCancelled: 'Offer Cancelled',
  sendingBuyOffer: 'Sending Buy Offer',
  sold: 'Sold',
};

const KittyAlert = styled(Alert)`
  width: 19rem;
`;

/**
 * The price in wei, or null if `text` is not a valid price (empty, not a number, negative).
 * @param {string} text the price in ETH, as typed
 */
function parsePrice(text) {
  if (!text) {
    return null;
  }
  try {
    const wei = parseEther(text);
    return wei >= 0n ? wei : null;
  } catch {
    return null;
  }
}

const emptyMessage = {
  text: '',
  type: 'info',
};


export default function CatAction(props) {
  const {
    btnText,
    btnTextPlural,
    handleBackClicked,
    handleCreateOfferClicked,
    handleBuyOfferClicked,
    handleCancelOffer,
    kittyId,
  } = props;

  const dispatch = useDispatch();
  const isSire = btnText === offerTypes.sire;

  const user = useSelector((state) => state.wallet.account);
  const offer = useSelector((state) => selectOfferByKittyId(state, kittyId));
  const transactionInFlight = useSelector(selectTransactionInFlight);
  const [sellStatus, setSellStatus] = useState(SELL_STATUS.notForSale);
  const [message, setMessage] = useState(emptyMessage);

  useEffect(() => {
    setMessage(emptyMessage);

    if (offer) {
      setSellStatus(SELL_STATUS.offerCreated);
    } else {
      setSellStatus(SELL_STATUS.setPrice);
    }
  }, [offer]);

  const [price, setPrice] = useState('');
  const priceWei = parsePrice(price);
  // a 0 ETH offer is allowed, but most likely a mistake: ask first
  const [confirmZero, setConfirmZero] = useState(false);
  const onPriceChange = (e) => setPrice(e.target.value);

  const onCreateOfferClicked = (event) => {
    event.preventDefault();
    if (priceWei === null) {
      return;
    }
    if (priceWei === 0n) {
      setConfirmZero(true);
      return;
    }
    handleCreateOfferClicked(price);
  };

  const onZeroPriceConfirmed = () => {
    setConfirmZero(false);
    handleCreateOfferClicked(price);
  };

  const onSireOfferClicked = () => {
    dispatch(sireOfferSelected(offer.tokenId));
  };


  let sellDisplay = null;
  switch (sellStatus) {
    case SELL_STATUS.setPrice: {
      if (confirmZero) {
        const question = isSire
          ? `Offer kitty #${kittyId} as a sire for 0 ETH? Anyone can breed with it for just the gas fee.`
          : `Sell kitty #${kittyId} for 0 ETH? Anyone can buy it for just the gas fee.`;
        sellDisplay = (
          <div>
            <KittyAlert variant="warning">{question}</KittyAlert>
            <Button
              variant="warning"
              className="mr-2"
              onClick={onZeroPriceConfirmed}
              disabled={transactionInFlight}
            >
              {`Yes, ${btnText.toLowerCase()} for 0 ETH`}
            </Button>
            <Button variant="secondary" onClick={() => setConfirmZero(false)}>
              Cancel
            </Button>
          </div>
        );
        break;
      }
      sellDisplay = (
        <Form inline onSubmit={onCreateOfferClicked}>
          <InputGroup>
            <Form.Control
              style={{ width: '5rem', }}
              name="price"
              type="number"
              min={0}
              step={0.001}
              value={price}
              onChange={onPriceChange}
              placeholder="Price"
            />
          </InputGroup>
          <InputGroup.Append>
            <InputGroup.Text>ETH</InputGroup.Text>
            <Button type="submit" disabled={transactionInFlight || priceWei === null}>
              {`${btnText} Kitty`}
            </Button>
            <Button
              variant="secondary"
              onClick={handleBackClicked}
            >
              Back
            </Button>
          </InputGroup.Append>
        </Form>
      );
      break;
    }
    case SELL_STATUS.offerCreated: {
      if (!offer) {
        break;
      }
      const priceInEth = formatEther(BigInt(offer.price));
      let sellButton;
      if (user !== offer.seller) {
        sellButton = offer.isSireOffer
          ? (
            <NavLink
              to="/breed"
              onClick={onSireOfferClicked}
              className="btn btn-primary nav-link"
            >
              Buy
            </NavLink>
          )
          : (
            <Button
              key="buy"
              variant="primary"
              className="ml-2"
              onClick={handleBuyOfferClicked}
              disabled={transactionInFlight}
            >
              Buy
            </Button>
          );
      } else {
        sellButton = (
          <Button
            key="cancel"
            variant="primary"
            className="ml-2"
            onClick={handleCancelOffer}
            disabled={transactionInFlight}
          >
            Cancel
          </Button>
        );
      }
      sellDisplay = (
        <div className="d-flex align-items-center">
          <span className="mr-2">
            {btnTextPlural}
            {' '}
            For:
            {' '}
            {priceInEth.toString(10)}
            {' '}
            ETH
          </span>
          {sellButton}
        </div>
      );
      break;
    }

    default:
      break;
  }

  return (
    <div className="mr-2">
      {sellDisplay}
      <KittyAlert
        variant={message.type}
        show={message.text.length > 0}
      >
        {message.text}
      </KittyAlert>
    </div>
  );
}

CatAction.propTypes = {
  btnText: PropTypes.string.isRequired,
  btnTextPlural: PropTypes.string.isRequired,
  handleBackClicked: PropTypes.func.isRequired,
  handleCreateOfferClicked: PropTypes.func.isRequired,
  handleBuyOfferClicked: PropTypes.func.isRequired,
  handleCancelOffer: PropTypes.func.isRequired,
  kittyId: PropTypes.string.isRequired,
};

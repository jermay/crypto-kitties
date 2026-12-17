import React, { useState } from 'react';
import { isAddress } from 'viem';
import { Button, Form } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import styled from 'styled-components';
import { addKittyCreator, removeKittyCreator, selectAllKittyCreators } from './kittyCreatorSlice';
import { selectTransactionInFlight } from '../transaction/transactionSlice';

const Address = styled.div`
  padding: 0.25rem;
`;

export default function AdminPage() {
  const dispatch = useDispatch();
  const kittyCreators = useSelector(selectAllKittyCreators);
  const transactionInFlight = useSelector(selectTransactionInFlight);
  const [newCreator, setNewCreator] = useState('');
  // the creator whose removal waits for confirmation
  const [toRemove, setToRemove] = useState(null);

  const onRemoveConfirmed = (address) => {
    setToRemove(null);
    dispatch(removeKittyCreator(address));
  };

  const kittyCreatorItems = kittyCreators.map((c) => (
    <Address key={c} data-testid={`creator-${c}`} className="d-flex align-items-center">
      {toRemove === c
        ? (
          <>
            <span className="mr-2">{`Remove ${c}?`}</span>
            <Button
              variant="danger"
              size="sm"
              className="mr-2"
              onClick={() => onRemoveConfirmed(c)}
              disabled={transactionInFlight}
            >
              Yes, remove
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setToRemove(null)}>
              Cancel
            </Button>
          </>
        )
        : (
          <>
            <span className="mr-2">{c}</span>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setToRemove(c)}
              disabled={transactionInFlight}
            >
              Remove
            </Button>
          </>
        )}
    </Address>
  ));

  const onCreatorChanged = (e) => setNewCreator(e.target.value.trim());
  const validAddress = isAddress(newCreator);

  const onAddCreatorClicked = async (event) => {
    event.preventDefault();
    if (!validAddress) {
      return;
    }
    const result = await dispatch(addKittyCreator(newCreator));
    if (addKittyCreator.fulfilled.match(result)) {
      setNewCreator('');
    }
  };

  return (
    <div>
      <h1>Kitty Admin</h1>
      <h3>Kitty Creators</h3>
      <div>
        {kittyCreatorItems}
      </div>
      <Form inline onSubmit={onAddCreatorClicked}>
        <Form.Group>
          <Form.Control
            placeholder="Kitty Creator address"
            value={newCreator}
            onChange={onCreatorChanged}
            isInvalid={newCreator !== '' && !validAddress}
          />
          <Button type="submit" disabled={transactionInFlight || !validAddress}>
            Add
          </Button>
        </Form.Group>
      </Form>
    </div>
  );
}

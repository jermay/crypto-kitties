import React from 'react';
import { useSelector } from 'react-redux';
import { NavLink } from 'react-router-dom';
import { Container } from 'react-bootstrap';

import CatBox from './CatBox';
import CatActions from './CatActions';
import { selectKittiesByOwner, selectKittiesStatus } from './catSlice';
import { CatModel } from '../js/catFactory';
import { MediumCatContainer } from './CatBoxContainers';
import { RequestStatus } from '../js/utils';


export default function CatList() {
  const wallet = useSelector((state) => state.wallet);
  const kitties = useSelector((state) => selectKittiesByOwner(state, wallet.account));
  const status = useSelector(selectKittiesStatus);

  if (!kitties.length) {
    let message;
    if (status === RequestStatus.failed) {
      message = 'Your kitties could not be loaded.';
    } else if (status === RequestStatus.succeeded) {
      message = (
        <>
          You have no kitties! Go to the
          {' '}
          <NavLink to="/market">Marketplace</NavLink>
          {' '}
          to adopt some!
        </>
      );
    } else {
      // idle or loading: don't say there are none before they have loaded
      message = 'Loading kitties...';
    }
    return (
      <Container>
        <h1>My Kitties</h1>
        <p>{message}</p>
      </Container>
    );
  }

  const catBoxes = kitties.map((kitty) => {
    const model = new CatModel(kitty);
    return (
      <MediumCatContainer key={kitty.kittyId} data-testid={`kitty-${kitty.kittyId}`}>
        <CatBox model={model} />
        <CatActions kittyId={kitty.kittyId} isBuyMode={false} />
      </MediumCatContainer>
    );
  });

  return (
    <Container>
      <h1>My Kitties</h1>
      <div className="d-flex flex-wrap">
        {catBoxes}
      </div>
    </Container>
  );
}

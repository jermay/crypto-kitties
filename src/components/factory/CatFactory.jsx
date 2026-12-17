import React, { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Tabs, Tab, Button, Col, Row, Badge
} from 'react-bootstrap';

import { CatModel } from '../js/catFactory';
import Cattribute from '../js/Cattribute';
import CatSettings from './CatSettings';
import CatBox from '../cat/CatBox';
import BirthAlert from './BirthAlert';
import { createGen0Kitty, selectKittyById, newKittenIdClear } from '../cat/catSlice';
import GenZeroCounter from '../cat/GenZeroCounter';
import { selectTransactionInFlight } from '../transaction/transactionSlice';
import { factoryGenesSet, factoryReset, selectFactoryGenes } from './factorySlice';


export default function CatFactory() {
  const dispatch = useDispatch();

  // the design is kept in the store, so it survives leaving the page
  const genes = useSelector(selectFactoryGenes);
  const model = useMemo(() => new CatModel({ genes, }), [genes]);
  const kitten = useSelector((state) => selectKittyById(state, state.kitties.newKittenId));
  const transactionInFlight = useSelector(selectTransactionInFlight);


  const handleDnaChange = (event) => {
    // set new dna value
    const cattributeName = event.target.id;
    const value = +event.target.value;

    dispatch(factoryGenesSet(model.mewtate(cattributeName, value).dna.dna));
  };

  const handleSetDefaultKitty = () => {
    dispatch(factoryReset());
  };

  const handleSetRandomKitty = () => {
    dispatch(factoryGenesSet(CatModel.getRandom().dna.dna));
  };

  const handleCreateKitty = () => {
    dispatch(createGen0Kitty(model.dna.dna));
  };

  const handleBirthEventClose = () => {
    dispatch(newKittenIdClear());
  };

  return (
    <>
      <div className="p-2">
        <h1>
          Kitty Factory
          {' '}
          <small>
            <Badge pill variant="secondary">
              <GenZeroCounter />
            </Badge>
          </small>
        </h1>
        <p className="text-justify">
          Create a custom generation zero Kitty!
          {' '}
          <small>
            Gen zero kitties are special.
            They have no parents and only a limited number will ever exist!
            Once the limit is reached no more gen zero kitties can be made.
          </small>
        </p>
      </div>
      <Row>
        <Col lg={4}>
          <CatBox model={model} />
        </Col>
        <Col lg={8}>
          <Tabs variant="pills" defaultActiveKey="CatColors" id="cat-factory" transition={false}>
            <Tab eventKey="CatColors" title="Cat Colors">
              <CatSettings
                type={Cattribute.TYPES.basic}
                dna={model.dna}
                handleDnaChange={handleDnaChange}
              />
            </Tab>
            <Tab eventKey="Cattributes" title="Cattributes">
              <CatSettings
                type={Cattribute.TYPES.cattribute}
                dna={model.dna}
                handleDnaChange={handleDnaChange}
              />
            </Tab>
          </Tabs>
          <div>
            <Button
              variant="warning"
              className="m-2"
              onClick={handleSetDefaultKitty}
            >
              Default Kitty
            </Button>
            <Button
              variant="warning"
              className="m-2"
              onClick={handleSetRandomKitty}
            >
              Random Kitty
            </Button>
            <Button
              variant="warning"
              className="m-2"
              onClick={handleCreateKitty}
              disabled={transactionInFlight}
            >
              Create Kitty
            </Button>
          </div>
          <BirthAlert
            show={Boolean(kitten)}
            event={kitten}
            handleBirthEventClose={handleBirthEventClose}
          />
        </Col>
      </Row>
    </>
  );
}

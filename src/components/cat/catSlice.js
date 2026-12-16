/* eslint-disable no-param-reassign */
import {
  createAsyncThunk, createEntityAdapter, createSelector, createSlice
} from '@reduxjs/toolkit';
import { normalize, schema } from 'normalizr';

import Service from '../js/service';
import { createTransactionThunk } from '../transaction/transactionSlice';

const catAdapter = createEntityAdapter({
  // sort by kittyId descending
  sortComparer: (a, b) => b.kittyId - a.kittyId,
  selectId: (kitty) => kitty.kittyId,
});

// define kitty schema
export const kittySchema = new schema.Entity(
  'kitties', {}, { idAttribute: 'kittyId', }
);

export const kittyListSchema = [kittySchema];

/*
 * requests
*/
export const getKitties = createAsyncThunk(
  'kitties/getKitties',
  async () => {
    const data = await Service.kitty.getKitties();
    const normalized = normalize(data, kittyListSchema);
    // console.log('kitties/getKitties: normalized: ', normalized);
    return normalized.entities.kitties || [];
  }
);

export const fetchKitty = createAsyncThunk(
  'kitties/fetchKitty',
  async (kittyId) => Service.kitty.getKitty(kittyId)
);

export const fetchKittiesForIds = createAsyncThunk(
  'kitties/fetchKittiesForIds',
  async (kittyIds) => Service.kitty.getKittesForIds(kittyIds)
);

export const createGen0Kitty = createTransactionThunk(
  'kitties/createGen0Kitty',
  async (dna) => Service.kitty.createGen0Kitty(dna)
);

export const getGen0KittyCount = createAsyncThunk(
  'kitties/getGen0Count',
  async () => Service.kitty.getGen0Count()
);

export const getGen0KittyLimit = createAsyncThunk(
  'kitties/getGen0Limit',
  async () => Service.kitty.getGen0Limit()
);

export const breedKitties = createTransactionThunk(
  'kitties/breedKitties',
  ({ mumId, dadId, }) => Service.kitty.breed(mumId, dadId)
);

const catSlice = createSlice({
  name: 'kitties',
  initialState: catAdapter.getInitialState({
    newKittenId: null,
    error: null,
    genZeroCount: null,
    genZeroLimit: null,
  }),
  reducers: {
    kittenBorn: (state, action) => {
      state.newKittenId = action.payload.kittyId;
      catAdapter.addOne(state, action.payload);
    },
    newKittenIdClear: (state) => {
      state.newKittenId = null;
    },
    kittyError: (state, action) => {
      state.error = action.payload;
    },
    addKitties: catAdapter.upsertMany,
    updateKitty: catAdapter.upsertOne,
    clearKitties: (state) => {
      catAdapter.setAll(state, []);
      state.newKittenId = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getKitties.fulfilled, catAdapter.setAll)
      .addCase(fetchKitty.fulfilled, catAdapter.upsertOne)
      .addCase(fetchKittiesForIds.fulfilled, catAdapter.upsertMany)
      .addCase(getGen0KittyCount.fulfilled, (state, action) => {
        state.genZeroCount = action.payload;
      })
      .addCase(getGen0KittyLimit.fulfilled, (state, action) => {
        state.genZeroLimit = action.payload;
      });
  },
});

export const {
  addKitties,
  clearKitties,
  kittyError,
  kittenBorn,
  newKittenIdClear,
  updateKitty,
} = catSlice.actions;

export default catSlice.reducer;

export const {
  selectAll: selectAllKitties,
  selectById: selectKittyById,
  selectIds: selectKittyIds,
} = catAdapter.getSelectors((state) => state.kitties);

export const selectKittiesByOwner = createSelector(
  [selectAllKitties, (_, owner) => owner],
  (entities, owner) => entities.filter((kitty) => kitty.owner === owner)
);

export const selectKittyIdsByOwner = createSelector(
  selectKittiesByOwner,
  (entities) => entities.map((kitty) => kitty.kittyId)
);

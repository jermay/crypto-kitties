/* eslint-disable no-param-reassign */
import { createSlice, isAnyOf } from '@reduxjs/toolkit';

import { breedKitties } from '../cat/catSlice';
import { buySireRites } from '../market/offerSlice';


export const ParentType = {
  MUM: 'mum',
  DAD: 'dad',
  SIRE: 'sire',
};

export const BreedProgress = {
  SELECT: 'select parents',
  ERROR_SAME_PARENT: 'error same parent',
  READY: 'ready',
  BREEDING: 'breeding', // the breed / sire transaction is in flight
  BIRTH: 'birth',
};

const initialState = {
  dadId: null,
  mumId: null,
  kittenId: null,
  sireOfferId: null,
  progress: BreedProgress.SELECT,
  error: null,
};

// While breeding, the parents and progress stay as they are: leaving the page (reset), choosing
// another parent or a sire offer must not change the round whose kitten is about to be born.
const isBreeding = (state) => state.progress === BreedProgress.BREEDING;

// after a kitten is born the old parents are on cooldown:
// choosing a new parent starts a new breeding round
function startNewRoundIfBorn(state) {
  if (state.progress === BreedProgress.BIRTH) {
    Object.assign(state, initialState);
  }
}

const breedSlice = createSlice({
  name: 'breed',
  initialState,
  reducers: {
    breedProgress: (state, action) => {
      if (isBreeding(state)) return;
      state.progress = action.payload;
    },
    setParent: {
      reducer(state, action) {
        const { parentId, parentType, } = action.payload;
        if (isBreeding(state)) return;
        startNewRoundIfBorn(state);

        if (parentType === ParentType.MUM) {
          state.mumId = parentId;
        } else {
          state.dadId = parentId;
          // an own dad replaces any sire offer chosen before,
          // otherwise breeding would still buy that offer
          state.sireOfferId = parentType === ParentType.SIRE ? parentId : null;
        }

        state.error = null;
      },
    },
    kittenBredEvent: (state, action) => {
      state.kittenId = action.payload;
      state.progress = BreedProgress.BIRTH;
    },
    // a sire offer bought from the Marketplace starts a new breeding round
    sireOfferSelected: (state, action) => (isBreeding(state) ? state : {
      ...initialState,
      sireOfferId: action.payload,
      dadId: action.payload,
    }),
    breedReset: (state) => (isBreeding(state) ? state : initialState),
    breedError: (state, action) => {
      state.error = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(isAnyOf(breedKitties.pending, buySireRites.pending), (state) => {
        state.progress = BreedProgress.BREEDING;
      })
      // failed, rejected or timed out: same parents, try again
      .addMatcher(isAnyOf(breedKitties.rejected, buySireRites.rejected), (state) => {
        if (isBreeding(state)) {
          state.progress = BreedProgress.READY;
        }
      });
  },
});

export const {
  breedProgress,
  breedReset,
  kittenBredEvent,
  setParent,
  sireOfferSelected,
  breedError,
} = breedSlice.actions;

export default breedSlice.reducer;

/*
 * Selectors
*/
export const selectParentIds = (state) => {
  const { mumId, dadId, progress, } = state.breed;
  return {
    mumId,
    dadId,
    progress,
  };
};

/* eslint-disable no-param-reassign */
import { createSlice } from '@reduxjs/toolkit';


export const ParentType = {
  MUM: 'mum',
  DAD: 'dad',
  SIRE: 'sire',
};

export const BreedProgress = {
  SELECT: 'select parents',
  ERROR_SAME_PARENT: 'error same parent',
  READY: 'ready',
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
      state.progress = action.payload;
    },
    setParent: {
      reducer(state, action) {
        const { parentId, parentType, } = action.payload;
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
    sireOfferSelected: (state, action) => ({
      ...initialState,
      sireOfferId: action.payload,
      dadId: action.payload,
    }),
    breedReset: () => initialState,
    breedError: (state, action) => {
      state.error = action.payload;
    },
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

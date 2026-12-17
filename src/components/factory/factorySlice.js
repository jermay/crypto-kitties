import { createSlice } from '@reduxjs/toolkit';

// The Cat Factory's design lives here, not in the page, so it is kept when leaving the page
// (also while its create transaction is pending).
const initialState = {
  genes: null, // null: the default design (src/components/js/dna.js)
};

const factorySlice = createSlice({
  name: 'factory',
  initialState,
  reducers: {
    factoryGenesSet: (state, action) => ({ ...state, genes: action.payload, }),
    factoryReset: () => initialState,
  },
});

export const { factoryGenesSet, factoryReset, } = factorySlice.actions;

export default factorySlice.reducer;

export const selectFactoryGenes = (state) => state.factory.genes;

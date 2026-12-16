/* eslint-disable no-param-reassign */
import {
  createAsyncThunk, createSlice, isFulfilled, isRejected
} from '@reduxjs/toolkit';

/*
 * One transaction at a time (#63): the app sends a transaction only when none is in flight.
 * A transaction is in flight from its thunk's `pending` (before the wallet prompt) until its
 * `fulfilled` or `rejected`.
 */

export const selectTransactionInFlight = (state) => state.transaction.requestId !== null;

/**
 * createAsyncThunk for a thunk that sends a transaction: it does not start while another
 * transaction is in flight (nothing is dispatched then), and marks its `pending` action so the
 * slice below can track it.
 */
export const createTransactionThunk = (typePrefix, payloadCreator) => createAsyncThunk(
  typePrefix,
  payloadCreator,
  {
    condition: (_, { getState, }) => !selectTransactionInFlight(getState()),
    getPendingMeta: () => ({ transaction: true, }),
  }
);

const transactionSlice = createSlice({
  name: 'transaction',
  initialState: { requestId: null, },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addMatcher(
        (action) => action.meta?.transaction === true && action.meta.requestStatus === 'pending',
        (state, action) => {
          state.requestId = action.meta.requestId;
        }
      )
      .addMatcher(
        (action) => (isFulfilled(action) || isRejected(action)),
        (state, action) => {
          if (action.meta.requestId === state.requestId) {
            state.requestId = null;
          }
        }
      );
  },
});

export default transactionSlice.reducer;

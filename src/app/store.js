import { configureStore } from '@reduxjs/toolkit';
import createSagaMidleware from 'redux-saga';

import rootSaga from './sagas';
import breedReducer from '../components/breed/breedSlice';
import kittyReducer from '../components/cat/catSlice';
import offerReducer from '../components/market/offerSlice';
import transStatusReducer from '../components/notification/transStatusSlice';
import transactionReducer from '../components/transaction/transactionSlice';
import walletReducer from '../components/wallet/walletSlice';
import networkReducer from '../components/wallet/networkSlice';
import kittyCreatorReducer from '../components/admin/kittyCreatorSlice';
import factoryReducer from '../components/factory/factorySlice';

const sagaMiddleware = createSagaMidleware();

export default configureStore({
  reducer: {
    breed: breedReducer,
    kitties: kittyReducer,
    offers: offerReducer,
    wallet: walletReducer,
    transStatus: transStatusReducer,
    transaction: transactionReducer,
    networks: networkReducer,
    kittyCreators: kittyCreatorReducer,
    factory: factoryReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

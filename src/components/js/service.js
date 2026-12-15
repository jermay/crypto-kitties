import { createPublicClient, createWalletClient, custom } from 'viem';
import KittyService from './kitty.service';
import KittyMarketPlaceService from './kittyMarketPlace.service';
import WalletService from './walletService';

/**
 * Contract addresses per chainId, e.g. { "0x539": { kitty, market } }.
 * Written by `npm run deploy:local` (scripts/deploy-local.mjs) and
 * served from /public. Not committed: every local chain has its own addresses.
 */
const CONTRACT_ADDRESSES_URL = `${import.meta.env.BASE_URL}contract-addresses.json`;

export default class Service {
  static chainIdToAddress;

  static publicClient; // viem PublicClient (reads, gas estimates, receipts, events)
  static walletClient; // viem WalletClient (accounts, transactions)
  static kitty;
  static market;
  static wallet;

  static web3ProviderAvailable = () => Boolean(window.ethereum);

  static initServices = () => {
    if (!Service.web3ProviderAvailable()) {
      throw new Error('No web 3 provider available. Please install Metamask');
    }

    const transport = custom(window.ethereum);
    // poll every second for events and receipts (the local chain mines a block every 5 s)
    this.publicClient = createPublicClient({ transport, pollingInterval: 1000, });
    this.walletClient = createWalletClient({ transport, });

    const clients = { publicClient: Service.publicClient, walletClient: Service.walletClient, };
    this.kitty = new KittyService(clients);
    this.market = new KittyMarketPlaceService(clients);
    this.wallet = new WalletService(clients);
  };

  static loadContractAddresses = async () => {
    if (!Service.chainIdToAddress) {
      const response = await fetch(CONTRACT_ADDRESSES_URL, { cache: 'no-store', });
      if (!response.ok) {
        throw new Error(
          'Contract addresses not found. Deploy the contracts with `npm run deploy:local` first.'
        );
      }
      Service.chainIdToAddress = await response.json();
    }
    return Service.chainIdToAddress;
  };

  static initContracts = async (chainId) => {
    const chainIdToAddress = await Service.loadContractAddresses();
    const contractAddresses = chainIdToAddress[chainId];
    if (!contractAddresses) {
      throw new Error(
        `Contract init error. No contracts deployed for chainId: ${chainId}. Run \`npm run deploy:local\`.`
      );
    }

    Service.kitty.init(contractAddresses.kitty);
    Service.market.init(contractAddresses.market, Service.kitty);
  };
}

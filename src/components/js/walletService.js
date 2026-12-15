import { EthNetworks } from '../wallet/networkSlice';

export default class WalletService {
  /**
   * @param {{ publicClient, walletClient }} clients viem clients
   */
  constructor({ publicClient, walletClient, }) {
    this.publicClient = publicClient;
    this.walletClient = walletClient;
    if (window.ethereum) {
      window.ethereum.autoRefreshOnNetworkChange = false;
    }
  }

  connect = async () => this.walletClient.requestAddresses()
    .then((accounts) => accounts[0].toLowerCase());

  getNetwork = async () => this.publicClient.getChainId()
    .then((chainId) => {
      const network = WalletService.getNetworkFromNum(chainId);
      // console.log('getNetwork: networkId: ', chainId, network);
      return network;
    });

  static getNetworkFromHex(hex) {
    const result = Object.values(EthNetworks)
      .find((network) => network.id === hex);
    return result || {};
  }

  static getNetworkFromNum(num) {
    const result = Object.values(EthNetworks)
      .find((network) => network.num === num);
    return result || {};
  }
}

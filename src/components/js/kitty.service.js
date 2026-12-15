import EventEmitter from 'events';
import { abi } from './abi';
import ContractClient from './contractClient';
import { kittyCooldowns, zeroAddress } from './kittyConstants';

export default class KittyService extends EventEmitter {
  static eventNames = {
    Birth: 'Birth',
    KittyCreatorAdded: 'KittyCreatorAdded',
    KittyCreatorRemoved: 'KittyCreatorRemoved',
  };

  contractAddress; // address
  user; // address
  contract; // ContractClient
  contractPromise; // Promise<ContractClient>
  unwatchEvents; // function to stop the contract event subscription

  /**
   * @param {{ publicClient, walletClient }} clients viem clients
   */
  constructor(clients) {
    super();
    this.clients = clients;
  }

  init = async (contractAddress) => {
    this.contractAddress = contractAddress;
    this.contract = null;
    await this.createContractInstance(contractAddress);
    this.subscribeToEvents();
  };

  createContractInstance = async () => {
    if (!this.contractAddress) {
      throw new Error('No contract address! Attempting to use contract before initialization');
    }

    this.contractPromise = this.clients.walletClient.getAddresses().then((accounts) => {
      const contract = new ContractClient(this.clients, abi);
      contract.address = this.contractAddress;
      this.contract = contract;
      this.user = accounts[0];

      return this.contract;
    });

    return this.contractPromise;
  };

  async getContract() {
    if (this.contract) {
      return this.contract;
    }
    if (this.contractPromise) {
      return this.contractPromise;
    }

    return this.createContractInstance();
  }

  /**
   * Initializes the contract event subscriptions
   * so they can be re-emitted and/or handled
   */
  async subscribeToEvents() {
    window.ethereum.on(
      'accountsChanged',
      (accounts) => { this.user = accounts[0]; }
    );

    const instance = await this.getContract();
    if (this.unwatchEvents) {
      // re-initialized (e.g. network change): drop the old subscription
      this.unwatchEvents();
    }
    this.unwatchEvents = instance.watchEvents(
      Object.values(KittyService.eventNames),
      this.onContractEvent
    );
  }

  /**
   * Extracts data for the Brith event
   * @param {*} values event args
   */
  getBirthEventData = (values) => ({
    // remove checksum capitalization for comparison consistancy
    owner: values.owner.toLowerCase(),
    kittyId: values.kittyId,
    mumId: values.mumId,
    dadId: values.dadId,
    genes: values.genes,
  });

  /**
   * Extacts the event data for the
   * KittyCreatorAdded and KittyCreatorRemoved events
   * as both events have the same params
   * @param {*} values event args
   */
  getKittyCreatorEventData = (values) => ({
    // remove checksum capitalization for comparison consistancy
    creator: values.creator.toLowerCase(),
  });

  /**
   * Extracts a sanitized version of the event return values.
   * Uses the event name to call the appropriate extractor
   * @param {string} eventName contract event name
   * @param {*} values event args
   */
  getContractEventData = (eventName, values) => {
    let data = {};
    switch (eventName) {
      case KittyService.eventNames.Birth:
        data = this.getBirthEventData(values);
        break;

      case KittyService.eventNames.KittyCreatorAdded:
      case KittyService.eventNames.KittyCreatorRemoved:
        data = this.getKittyCreatorEventData(values);
        break;

      default:
        break;
    }

    return data;
  };

  /**
   * Handles events coming from the contract
   * Extracts sanitizes the event data and re-emits the event
   * to subscribers of the service
   * @param {{ eventName: string, args: object }} event the contract event
   */
  onContractEvent = ({ eventName, args: values, }) => {
    const data = this.getContractEventData(eventName, values);
    this.emit(eventName, data);
    // console.log('KittyService::onContractEvent: ', eventName, data);
  };

  /**
   * Return true if the current user is the contract owner
   * @returns {Promise<boolean>}
   */
  isUserOwner = async () => {
    const instance = await this.getContract();
    return instance.read('isOwner', [], this.user);
  };

  /**
   * Returns true if the current user is allowed
   * to create generation zero kitties
   * @returns {Promise<boolean>}
   */
  isUserKittyCreator = async () => {
    const instance = await this.getContract();
    return instance.read('isKittyCreator', [this.user], this.user);
  };

  /**
   * Returns a list of all the Kitty Creator addresses
   * @returns {Promise<string[]>}
   */
  getAllKittyCreators = async () => {
    const instance = await this.getContract();
    return instance.read('getKittyCreators', [], this.user)
      .then((creators) => creators
        .filter((c) => c !== zeroAddress)
        // remove checksum capitalization for comparison consistancy
        .map((c) => c.toLowerCase()));
  };

  /**
   * Adds a new Kitty Creator permission for the given address
   * @param {string} address address to add
   * @returns {Promise<string>} the transaction hash
   */
  addKittyCreator = async (address) => {
    const instance = await this.getContract();
    return instance.write('addKittyCreator', [address], this.user)
      .then((txRecepit) => txRecepit.transactionHash);
  };

  /**
   * Removes the Kitty Creator permission for the given address
   * @param {string} address address to remove
   * @returns {Promise<string>} the transaction hash
   */
  removeKittyCreator = async (address) => {
    const instance = await this.getContract();
    return instance.write('removeKittyCreator', [address], this.user)
      .then((txRecepit) => txRecepit.transactionHash);
  };

  /**
   * Creates a special new kitten with no parents.
   * Will have generation zero
   * @param {string} dna the DNA of the new kitten
   * @throws if sender is not the contract owner
   * @returns {Promise<string>} the transaction hash on success
   */
  createGen0Kitty = async (dna) => {
    const instance = await this.getContract();
    return instance.write('createKittyGen0', [dna], this.user)
      .then((txRecepit) => txRecepit.transactionHash);
  };

  /**
   * Returns the current number of generation
   * zero kitties which have been created
   * @returns {Promise<number>}
   */
  getGen0Count = async () => {
    const instance = await this.getContract();
    return instance.read('getGen0Count')
      .catch((err) => {
        console.error(err);
        return err;
      });
  };

  /**
   * Returns the total number of generation zero
   * kitties which can exist
   * @returns {Promise<number>}
   */
  getGen0Limit = async () => {
    const instance = await this.getContract();
    return instance.read('CREATION_LIMIT_GEN0')
      .catch((err) => {
        console.error(err);
        return err;
      });
  };

  getKitty = async (id) => {
    const instance = await this.getContract();
    return instance.read('getKitty', [id])
      .then((kitty) => ({
        kittyId: id,
        genes: kitty.genes,
        birthTime: kitty.birthTime,
        cooldownEndTime: kitty.cooldownEndTime,
        mumId: kitty.mumId,
        dadId: kitty.dadId,
        generation: kitty.generation,
        cooldownIndex: kitty.cooldownIndex,
        cooldown: kittyCooldowns[kitty.cooldownIndex],
        owner: kitty.owner.toLowerCase(),
      }));
  };

  getKitties = async () => {
    const instance = await this.getContract();
    const kittyIds = await instance.read('kittiesOf', [this.user], this.user);

    const promises = kittyIds.map((id) => this.getKitty(id));
    this.kitties = await Promise.all(promises);

    // console.log(`Kittes for ${this.user} loaded: `, this.kitties);

    return this.kitties;
  };

  getKittesForIds = async (kittyIds) => {
    if (!kittyIds || !kittyIds.length) {
      return [];
    }

    return Promise.all(kittyIds.map(
      (kittyId) => this.getKitty(kittyId)
    ));
  };

  breed = async (mumId, dadId) => {
    const instance = await this.getContract();
    return instance.write('breed', [dadId, mumId], this.user)
      .then((result) => result.transactionHash);
  };

  isApproved = async (address) => {
    const instance = await this.getContract();
    return instance.read('isApprovedForAll', [this.user, address], this.user);
  };

  approve = async (address) => {
    // set the market as an approved operator
    const instance = await this.getContract();
    return instance.write('setApprovalForAll', [address, true], this.user)
      .then(() => true);
  };
}

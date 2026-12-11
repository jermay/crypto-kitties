/**
 * Truffle configuration.
 * More information: https://trufflesuite.com/docs/truffle/reference/configuration
 *
 * Contracts are deployed to a local Ganache only (the GUI app's default port is 7545),
 * via the `ganache` network: `truffle migrate --network ganache` (see npm scripts).
 * There is deliberately no `development` network, so `truffle test` runs on its
 * own throwaway in-memory chain instead of the Ganache app.
 */
exports.networks = {
  ganache: {
    host: '127.0.0.1',
    port: 7545,
    network_id: '*', // any network id
  },
};

exports.mocha = {
  // fail a stuck test or hook after 20 s instead of mocha/Truffle's 5 minutes
  timeout: 20000,
};

exports.compilers = {
  solc: {
    version: '0.5.12',
  },
};

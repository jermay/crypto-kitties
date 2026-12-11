/* eslint-env node, mocha */
exports.createKitty = (contract, kitty) => contract.createKitty(
  kitty.mumId,
  kitty.dadId,
  kitty.generation,
  kitty.genes,
  kitty.owner
);

exports.setOperator = (
  contract,
  kittyOwner,
  operator,
  isApproved = true
) => contract.setApprovalForAll(
  operator, isApproved, { from: kittyOwner, }
);

exports.getEventFromResult = (result, eventName) => {
  const event = result.logs.find((log) => log.event === eventName);
  return event.args;
};

/**
 * Calls the async fn for each item one after another, waiting for each to finish.
 * Use this instead of items.forEach(async ...), which doesn't wait at all,
 * so a beforeEach can return before its transactions are mined.
 */
exports.inSequence = (items, fn) => items.reduce(
  (previous, item) => previous.then(() => fn(item)),
  Promise.resolve()
);

exports.zeroAddress = '0x0000000000000000000000000000000000000000';

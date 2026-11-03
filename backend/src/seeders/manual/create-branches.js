'use strict';

const { createBranches } = require('../helpers/branches');
const { execute } = require('./runner');

module.exports = { run: createBranches };

if (require.main === module) {
  execute('create-branches', createBranches);
}

'use strict';

const { deleteBranches } = require('../helpers/branches');
const { execute } = require('./runner');

module.exports = { run: deleteBranches };

if (require.main === module) {
  execute('delete-branches', deleteBranches, { destructive: true });
}

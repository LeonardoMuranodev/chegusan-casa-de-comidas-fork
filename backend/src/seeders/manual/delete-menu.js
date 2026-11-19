'use strict';

const { resetMenu } = require('../helpers/menu');
const { execute } = require('./runner');

/**
 * Borra el menú completo (productos, ingredientes, recetas, stock de
 * sucursal), las promociones y los pedidos. Conserva usuarios, sucursales,
 * categorías y configuración.
 */
module.exports = { run: resetMenu };

if (require.main === module) {
  execute('delete-menu', resetMenu, { destructive: true });
}

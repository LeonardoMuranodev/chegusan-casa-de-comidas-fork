'use strict';

const crypto = require('crypto');
const { QueryTypes } = require('sequelize');

/**
 * Sucursales demo. `Casa Central` puede existir antes con un id aleatorio
 * (la crea la migración `20260924000001-add-branch-fk`), por eso el upsert es
 * por nombre y no sólo por id.
 */
const BRANCHES = [
  {
    id: 'a0000000-0000-4000-8000-000000000101',
    name: 'Casa Central',
    street: 'Av. Corrientes',
    number: '1234',
    city: 'CABA',
    phone: '1140000001',
    image_url:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80',
    latitude: -34.6037,
    longitude: -58.3816,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000102',
    name: 'Palermo',
    street: 'Av. Santa Fe',
    number: '3253',
    city: 'Palermo, CABA',
    phone: '1140000002',
    image_url:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=700&q=80',
    latitude: -34.5888,
    longitude: -58.4109,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000103',
    name: 'Caballito',
    street: 'Av. Rivadavia',
    number: '5100',
    city: 'Caballito, CABA',
    phone: '1140000003',
    image_url:
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=700&q=80',
    latitude: -34.6171,
    longitude: -58.4418,
  },
];

const SCHEDULES = [
  { day_of_week: 0, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 1, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 2, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 3, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 4, opening_time: '10:00', closing_time: '23:00' },
  { day_of_week: 5, opening_time: '10:00', closing_time: '00:00' },
  { day_of_week: 6, opening_time: '10:00', closing_time: '00:00' },
];

const select = (sequelize, sql, replacements, transaction) =>
  sequelize.query(sql, {
    replacements,
    transaction,
    type: QueryTypes.SELECT,
  });

const run = (sequelize, sql, replacements, transaction) =>
  sequelize.query(sql, { replacements, transaction });

/**
 * Asigna a cada sucursal indicada el catálogo activo (productos e
 * ingredientes) con stock 0, igual que hace `createBranch` desde el panel.
 * Sólo inserta filas faltantes: si ya hay stock cargado, no lo pisa.
 */
const provisionBranchCatalog = async (sequelize, { transaction, branchIds } = {}) => {
  const targets =
    branchIds && branchIds.length > 0
      ? branchIds
      : (
          await select(
            sequelize,
            `SELECT id FROM branches WHERE is_active = true AND deleted_at IS NULL`,
            {},
            transaction,
          )
        ).map((row) => row.id);

  if (targets.length === 0) return;

  const products = await select(
    sequelize,
    `SELECT id FROM products WHERE is_available = true AND deleted_at IS NULL`,
    {},
    transaction,
  );
  const ingredients = await select(
    sequelize,
    `SELECT id, min_stock_alert_default FROM ingredients WHERE is_active = true`,
    {},
    transaction,
  );

  for (const branchId of targets) {
    for (const product of products) {
      await run(
        sequelize,
        `INSERT INTO branch_products
           (id, branch_id, product_id, stock, min_stock_alert, is_available, created_at, updated_at)
         VALUES (:id, :branch_id, :product_id, 0, 5, true, NOW(), NOW())
         ON CONFLICT (branch_id, product_id) DO NOTHING`,
        { id: crypto.randomUUID(), branch_id: branchId, product_id: product.id },
        transaction,
      );
    }

    for (const ingredient of ingredients) {
      await run(
        sequelize,
        `INSERT INTO branch_ingredients
           (id, branch_id, ingredient_id, stock, min_stock_alert, is_available, created_at, updated_at)
         VALUES (:id, :branch_id, :ingredient_id, 0, :min_stock_alert, true, NOW(), NOW())
         ON CONFLICT (branch_id, ingredient_id) DO NOTHING`,
        {
          id: crypto.randomUUID(),
          branch_id: branchId,
          ingredient_id: ingredient.id,
          min_stock_alert: ingredient.min_stock_alert_default,
        },
        transaction,
      );
    }
  }
};

/**
 * Crea o restaura las 3 sucursales demo con sus horarios y les asigna el
 * catálogo activo con stock 0. Es idempotente: correrlo dos veces no duplica.
 */
const createBranches = async (sequelize, { transaction } = {}) => {
  const branchIds = [];

  for (const branch of BRANCHES) {
    const existing = await select(
      sequelize,
      `SELECT id FROM branches
        WHERE name = :name OR id = :id
        ORDER BY created_at ASC
        LIMIT 1`,
      { name: branch.name, id: branch.id },
      transaction,
    );

    let branchId;
    if (existing.length > 0) {
      branchId = existing[0].id;
      // Restaura la sucursal si había sido "borrada" (soft delete) y la deja
      // activa. Al ser un script manual de demo, vuelve a los datos canónicos.
      await run(
        sequelize,
        `UPDATE branches
            SET street = :street,
                number = :number,
                city = :city,
                phone = :phone,
                image_url = :image_url,
                latitude = :latitude,
                longitude = :longitude,
                is_active = true,
                deleted_at = NULL,
                updated_at = NOW()
          WHERE id = :id`,
        { ...branch, id: branchId },
        transaction,
      );
    } else {
      branchId = branch.id;
      await run(
        sequelize,
        `INSERT INTO branches
           (id, name, street, number, city, phone, image_url, latitude, longitude,
            is_active, created_at, updated_at)
         VALUES
           (:id, :name, :street, :number, :city, :phone, :image_url, :latitude, :longitude,
            true, NOW(), NOW())`,
        branch,
        transaction,
      );
    }

    branchIds.push(branchId);

    for (const schedule of SCHEDULES) {
      const exists = await select(
        sequelize,
        `SELECT id FROM branch_schedules
          WHERE branch_id = :branch_id AND day_of_week = :day_of_week`,
        { branch_id: branchId, day_of_week: schedule.day_of_week },
        transaction,
      );
      if (exists.length > 0) continue;

      await run(
        sequelize,
        `INSERT INTO branch_schedules
           (id, branch_id, day_of_week, opening_time, closing_time, created_at, updated_at)
         VALUES
           (:id, :branch_id, :day_of_week, :opening_time, :closing_time, NOW(), NOW())`,
        {
          id: crypto.randomUUID(),
          branch_id: branchId,
          day_of_week: schedule.day_of_week,
          opening_time: schedule.opening_time,
          closing_time: schedule.closing_time,
        },
        transaction,
      );
    }
  }

  await provisionBranchCatalog(sequelize, { transaction, branchIds });

  return branchIds;
};

/**
 * "Borra" las sucursales demo con soft delete (paranoid). No se puede hacer
 * hard delete porque `usuarios.branch_id` y `orders.branch_id` son
 * `ON DELETE RESTRICT`. Además limpia horarios y stock de esas sucursales.
 */
const deleteBranches = async (sequelize, { transaction } = {}) => {
  const names = BRANCHES.map((branch) => branch.name);
  const rows = await select(
    sequelize,
    `SELECT id, name FROM branches WHERE name IN (:names) AND deleted_at IS NULL`,
    { names },
    transaction,
  );

  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);

  await run(
    sequelize,
    `DELETE FROM branch_products WHERE branch_id IN (:ids)`,
    { ids },
    transaction,
  );
  await run(
    sequelize,
    `DELETE FROM branch_ingredients WHERE branch_id IN (:ids)`,
    { ids },
    transaction,
  );
  await run(
    sequelize,
    `DELETE FROM branch_schedules WHERE branch_id IN (:ids)`,
    { ids },
    transaction,
  );
  await run(
    sequelize,
    `UPDATE branches
        SET deleted_at = NOW(), is_active = false, updated_at = NOW()
      WHERE id IN (:ids)`,
    { ids },
    transaction,
  );

  return rows;
};

module.exports = {
  BRANCHES,
  SCHEDULES,
  createBranches,
  deleteBranches,
  provisionBranchCatalog,
};

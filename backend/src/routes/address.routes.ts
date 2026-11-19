import { Router } from 'express';
import { requireAuth, checkUserExistsById } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import * as addressController from '../controllers/address.controller';

const router = Router();

router.use(requireAuth, checkUserExistsById);

/**
 * @swagger
 * /addresses:
 *   get:
 *     tags: [Addresses]
 *     summary: Listar direcciones guardadas del cliente autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de direcciones del usuario
 *       401:
 *         description: No autenticado
 *   post:
 *     tags: [Addresses]
 *     summary: Agregar una nueva dirección a la libreta
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [street, number, city, postalCode]
 *             properties:
 *               street: { type: string, example: "Av. Corrientes" }
 *               number: { type: string, example: "1234" }
 *               city: { type: string, example: "CABA" }
 *               postalCode: { type: string, example: "C1043AAZ" }
 *               apartment: { type: string, nullable: true }
 *               instructions: { type: string, nullable: true }
 *               latitude: { type: number, nullable: true }
 *               longitude: { type: number, nullable: true }
 *               isMain: { type: boolean, default: false }
 *     responses:
 *       201:
 *         description: Dirección creada
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: No autenticado
 */
router.get('/', asyncHandler(addressController.listMyAddresses));
router.post('/', asyncHandler(addressController.createMyAddress));

/**
 * @swagger
 * /addresses/{id}:
 *   put:
 *     tags: [Addresses]
 *     summary: Actualizar una dirección existente
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               street: { type: string }
 *               number: { type: string }
 *               city: { type: string }
 *               postalCode: { type: string }
 *               apartment: { type: string, nullable: true }
 *               instructions: { type: string, nullable: true }
 *               latitude: { type: number, nullable: true }
 *               longitude: { type: number, nullable: true }
 *               isMain: { type: boolean }
 *     responses:
 *       200:
 *         description: Dirección actualizada
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Dirección no encontrada
 *   delete:
 *     tags: [Addresses]
 *     summary: Eliminar una dirección de la libreta
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204:
 *         description: Dirección eliminada
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Dirección no encontrada
 */
router.put('/:id', asyncHandler(addressController.updateMyAddress));
router.delete('/:id', asyncHandler(addressController.deleteMyAddress));

/**
 * @swagger
 * /addresses/{id}/main:
 *   patch:
 *     tags: [Addresses]
 *     summary: Establecer una dirección como principal
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Dirección establecida como principal
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Dirección no encontrada
 */
router.patch('/:id/main', asyncHandler(addressController.setMyMainAddress));

export default router;

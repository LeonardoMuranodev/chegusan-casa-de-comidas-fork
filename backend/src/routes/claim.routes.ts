import { Router } from 'express';
import { optionalAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate';
import { createClaimSchema } from '../schemas/claim.schema';
import * as claimController from '../controllers/claim.controller';

const router = Router();

// Endpoint público para que usuarios (autenticados o invitados) envíen quejas o sugerencias
router.post(
  '/',
  optionalAuth,
  validate(createClaimSchema, 'body'),
  claimController.createClaim
);

export default router;

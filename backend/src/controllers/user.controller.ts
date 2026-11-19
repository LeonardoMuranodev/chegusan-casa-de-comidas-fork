import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { ApiError } from '../utils/ApiError';
import { assertBranchAccess, assertFullAdmin } from '../utils/permissions';
import { ListUsersQuery } from '../schemas/user.schema';
import * as userService from '../services/user.service';

export const listUsers = async (req: AuthRequest, res: Response) => {
    const query = req.query as unknown as ListUsersQuery;
    if (req.user?.rol === 'administrador regional' && req.user.branchId) {
        query.branchId = req.user.branchId;
    }
    const result = await userService.listUsers(query);
    res.json(result);
};

export const getUser = async (req: AuthRequest, res: Response) => {
    const user = await userService.getUserById(req.params.id);
    const branchId = (user as unknown as { branchId?: string }).branchId;
    if (req.user?.rol === 'administrador regional' && req.user.branchId && branchId !== req.user.branchId) {
        throw new ApiError('FORBIDDEN', 'No tenés permisos sobre este usuario.', 403);
    }
    res.json({ data: user });
};

export const createUser = async (req: AuthRequest, res: Response) => {
    assertFullAdmin(req.user);
    const user = await userService.createUser(req.body);
    res.status(201).json({ data: user });
};

export const updateUser = async (req: AuthRequest, res: Response) => {
    assertFullAdmin(req.user);
    const user = await userService.updateUser(req.params.id, req.body);
    res.json({ data: user });
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
    assertFullAdmin(req.user);
    await userService.removeUser(req.params.id, req.user!.id);
    res.status(204).send();
};

export const setUserStatus = async (req: AuthRequest, res: Response) => {
    const target = await userService.getUserById(req.params.id);
    const branchId = (target as unknown as { branchId?: string }).branchId;
    assertBranchAccess(req.user, branchId);
    const user = await userService.setUserActive(req.params.id, req.body.isActive, req.user!.id);
    res.json({ data: user });
};

export const restoreUser = async (req: AuthRequest, res: Response) => {
    assertFullAdmin(req.user);
    const user = await userService.restoreUser(req.params.id);
    res.json({ data: user });
};
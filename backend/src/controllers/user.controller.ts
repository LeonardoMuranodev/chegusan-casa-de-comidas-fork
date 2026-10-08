import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { ListUsersQuery } from '../schemas/user.schema';
import * as userService from '../services/user.service';

export const listUsers = async (req: Request, res: Response) => {
    const result = await userService.listUsers(req.query as unknown as ListUsersQuery);
    res.json(result);
};

export const getUser = async (req: Request, res: Response) => {
    const user = await userService.getUserById(req.params.id);
    res.json({ data: user });
};

export const createUser = async (req: Request, res: Response) => {
    const user = await userService.createUser(req.body);
    res.status(201).json({ data: user });
};

export const updateUser = async (req: Request, res: Response) => {
    const user = await userService.updateUser(req.params.id, req.body);
    res.json({ data: user });
};

export const deleteUser = async (req: AuthRequest, res: Response) => {
    await userService.removeUser(req.params.id, req.user!.id);
    res.status(204).send();
};

export const setUserStatus = async (req: AuthRequest, res: Response) => {
    const user = await userService.setUserActive(req.params.id, req.body.isActive, req.user!.id);
    res.json({ data: user });
};

export const restoreUser = async (req: Request, res: Response) => {
    const user = await userService.restoreUser(req.params.id);
    res.json({ data: user });
};
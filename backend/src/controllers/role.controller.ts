import { Request, Response } from 'express';
import * as roleService from '../services/role.service';

export const listRoles = async (_req: Request, res: Response) => {
    const roles = await roleService.listRoles();
    res.json({ data: roles });
};

export const createRole = async (req: Request, res: Response) => {
    const role = await roleService.createRole(req.body);
    res.status(201).json({ data: role });
};

export const updateRole = async (req: Request, res: Response) => {
    const role = await roleService.updateRole(req.params.id, req.body);
    res.json({ data: role });
};

export const deleteRole = async (req: Request, res: Response) => {
    await roleService.removeRole(req.params.id);
    res.status(204).send();
};
import { Request, Response } from 'express';
import * as roleService from '../services/role.service';

export const listRoles = async (_req: Request, res: Response) => {
    const roles = await roleService.listRoles();
    res.json({ data: roles });
};

import { describe, it, expect } from 'vitest';
import bcrypt from 'bcryptjs';
import { hashPassword, comparePassword } from '../utils/password';

describe('utils/password', () => {
    it('hashea siempre con costo 10, también en desarrollo', async () => {
        const hash = await hashPassword('Password123!');

        // Formato bcrypt: $2a$<costo>$<salt><digest>
        expect(hash).toMatch(/^\$2[aby]\$10\$/);
    });

    it('usa un salt distinto por cada hash', async () => {
        const [first, second] = await Promise.all([
            hashPassword('Password123!'),
            hashPassword('Password123!'),
        ]);

        expect(first).not.toBe(second);
    });

    it('valida la contraseña contra el hash generado', async () => {
        const hash = await hashPassword('Password123!');

        await expect(comparePassword('Password123!', hash)).resolves.toBe(true);
        await expect(comparePassword('otra-clave', hash)).resolves.toBe(false);
    });

    it('sigue validando hashes históricos con costo 3', async () => {
        // Los usuarios creados antes del cambio tienen hashes de 3 rondas.
        // compare lee el costo del propio hash, así que deben seguir entrando.
        const legacyHash = await bcrypt.hash('Password123!', 3);

        await expect(comparePassword('Password123!', legacyHash)).resolves.toBe(true);
    });
});

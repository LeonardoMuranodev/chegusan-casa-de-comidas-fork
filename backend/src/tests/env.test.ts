import { describe, it, expect } from 'vitest';
import { buildEnv } from '../config/env';

const base = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'a'.repeat(64),
  JWT_REFRESH_SECRET: 'b'.repeat(64),
};

describe('buildEnv', () => {
  it('exige DATABASE_URL, JWT_SECRET y JWT_REFRESH_SECRET fuera de test', () => {
    expect(() =>
      buildEnv({ NODE_ENV: 'development' } as NodeJS.ProcessEnv),
    ).toThrow(/DATABASE_URL.*JWT_SECRET.*JWT_REFRESH_SECRET/);
  });

  it('nombra solo las variables faltantes', () => {
    const source = {
      NODE_ENV: 'production',
      DATABASE_URL: base.DATABASE_URL,
      JWT_SECRET: base.JWT_SECRET,
    } as NodeJS.ProcessEnv;

    try {
      buildEnv(source);
      throw new Error('buildEnv debería haber lanzado');
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('JWT_REFRESH_SECRET');
      expect(message).not.toContain('DATABASE_URL');
    }
  });

  it('acepta la configuración completa', () => {
    const env = buildEnv(base as NodeJS.ProcessEnv);

    expect(env.nodeEnv).toBe('development');
    expect(env.isProduction).toBe(false);
    expect(env.isTest).toBe(false);
    expect(env.databaseUrl).toBe(base.DATABASE_URL);
    expect(env.jwtSecret).toBe(base.JWT_SECRET);
    expect(env.jwtRefreshSecret).toBe(base.JWT_REFRESH_SECRET);
  });

  it('en test no exige secretos y usa valores determinísticos', () => {
    const env = buildEnv({ NODE_ENV: 'test' } as NodeJS.ProcessEnv);

    expect(env.isTest).toBe(true);
    expect(env.jwtSecret).toBe('test_access_secret_do_not_use_in_production');
    expect(env.jwtRefreshSecret).toBe(
      'test_refresh_secret_do_not_use_in_production',
    );
    expect(env.databaseUrl).toContain('app_pizza_test');
  });

  it('deshabilita SMTP si falta configuración', () => {
    expect(buildEnv(base as NodeJS.ProcessEnv).smtp).toBeNull();
  });

  it('arma la config SMTP cuando están las credenciales', () => {
    const env = buildEnv({
      ...base,
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USER: 'user@example.com',
      SMTP_PASS: 'secret',
      SMTP_FROM: 'Test <test@example.com>',
    } as NodeJS.ProcessEnv);

    expect(env.smtp).toEqual({
      host: 'smtp.example.com',
      port: 587,
      user: 'user@example.com',
      pass: 'secret',
      from: 'Test <test@example.com>',
    });
  });
});

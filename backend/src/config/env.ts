import path from 'path';
import dotenv from 'dotenv';

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

export interface OsrmConfig {
  baseUrl: string;
  profile: string;
  timeoutMs: number;
  enabled: boolean;
  topCandidates: number;
  haversineFallbackEnabled: boolean;
  fallbackSpeedKmh: number;
}

export interface SupabaseConfig {
  url: string;
  serviceRoleKey: string;
  imagesBucket: string;
}

export interface Env {
  nodeEnv: string;
  isProduction: boolean;
  isTest: boolean;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  frontendUrl: string;
  logLevel: string;
  smtp: SmtpConfig | null;
  osrm: OsrmConfig;
  supabase: SupabaseConfig;
}

// Ruta absoluta a la raíz del repo: no depende del CWD con el que se arranque
// el proceso (npm run dev desde backend/, ts-node desde la raíz, dist/, etc.).
const ENV_FILE = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: ENV_FILE });

// Secretos determinísticos solo para la suite de tests. Nunca se usan fuera de
// NODE_ENV=test, y buildEnv lanza en cualquier otro entorno si faltan.
const TEST_JWT_SECRET = 'test_access_secret_do_not_use_in_production';
const TEST_JWT_REFRESH_SECRET = 'test_refresh_secret_do_not_use_in_production';

const DEFAULT_SMTP_FROM = '"Che gusan app" <no-reply@app-pizza.com>';

const trimmed = (value: string | undefined): string => (value ?? '').trim();

const toPositiveInt = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const toBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value.trim() === '') return fallback;
  return value.trim().toLowerCase() !== 'false';
};

const buildTestDatabaseUrl = (source: NodeJS.ProcessEnv): string =>
  source.TEST_DATABASE_URL ??
  `postgresql://${encodeURIComponent(source.PGUSER ?? 'postgres')}:${encodeURIComponent(source.PGPASSWORD ?? 'postgres')}@${source.PGHOST ?? 'localhost'}:${source.PGPORT ?? '5432'}/app_pizza_test`;

const buildSmtpConfig = (source: NodeJS.ProcessEnv): SmtpConfig | null => {
  const host = trimmed(source.SMTP_HOST);
  const user = trimmed(source.SMTP_USER);
  const pass = trimmed(source.SMTP_PASS);

  // SMTP es opcional: sin credenciales completas el mailer queda deshabilitado
  // y el servidor arranca igual.
  if (!host || !user || !pass) return null;

  return {
    host,
    port: toPositiveInt(source.SMTP_PORT, 465),
    user,
    pass,
    from: trimmed(source.SMTP_FROM) || DEFAULT_SMTP_FROM,
  };
};

/**
 * Parseo puro de la configuración de OSRM. Se exporta para que `getOsrmConfig`
 * pueda releer `process.env` en cada llamada (los tests usan vi.stubEnv).
 */
export const buildOsrmConfig = (
  source: NodeJS.ProcessEnv = process.env,
): OsrmConfig => {
  const timeoutRaw = Number.parseInt(source.OSRM_TIMEOUT_MS ?? '2000', 10);
  const topRaw = Number.parseInt(source.OSRM_TOP_CANDIDATES ?? '5', 10);
  const speedRaw = Number.parseFloat(source.OSRM_FALLBACK_SPEED_KMH ?? '30');

  return {
    baseUrl: (trimmed(source.OSRM_BASE_URL) || 'https://router.project-osrm.org').replace(
      /\/+$/,
      '',
    ),
    profile: trimmed(source.OSRM_PROFILE) || 'driving',
    timeoutMs: Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 2000,
    enabled: toBoolean(source.OSRM_ENABLED, true),
    topCandidates: Number.isFinite(topRaw) && topRaw >= 2 ? topRaw : 5,
    haversineFallbackEnabled: toBoolean(source.OSRM_HAVERSINE_FALLBACK, true),
    fallbackSpeedKmh:
      Number.isFinite(speedRaw) && speedRaw > 0 ? speedRaw : 30,
  };
};

/**
 * Construye y valida la configuración a partir de un conjunto de variables.
 * Es puro para poder testearlo sin depender del `.env` real.
 */
export function buildEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const nodeEnv = trimmed(source.NODE_ENV) || 'development';
  const isTest = nodeEnv === 'test';
  const isProduction = nodeEnv === 'production';

  const missing: string[] = [];
  const required = (name: string): string => {
    const value = trimmed(source[name]);
    if (!value) missing.push(name);
    return value;
  };

  // En test se permite reconstruir la URL desde PG* y se usan secretos de
  // prueba; fuera de test no hay fallbacks: sin variables, no arranca.
  const databaseUrl = isTest
    ? buildTestDatabaseUrl(source)
    : required('DATABASE_URL');
  const jwtSecret = isTest
    ? trimmed(source.JWT_SECRET) || TEST_JWT_SECRET
    : required('JWT_SECRET');
  const jwtRefreshSecret = isTest
    ? trimmed(source.JWT_REFRESH_SECRET) || TEST_JWT_REFRESH_SECRET
    : required('JWT_REFRESH_SECRET');

  if (missing.length > 0) {
    throw new Error(
      `[env] Faltan variables de entorno obligatorias: ${missing.join(', ')}. ` +
        'Copiá .env.example a .env en la raíz del repositorio y completá los valores.',
    );
  }

  return {
    nodeEnv,
    isProduction,
    isTest,
    port: toPositiveInt(source.PORT, 3000),
    databaseUrl,
    jwtSecret,
    jwtRefreshSecret,
    frontendUrl: trimmed(source.FRONTEND_URL) || 'http://localhost:5173',
    logLevel: trimmed(source.LOG_LEVEL) || 'info',
    smtp: buildSmtpConfig(source),
    osrm: buildOsrmConfig(source),
    supabase: {
      url: trimmed(source.SUPABASE_URL),
      serviceRoleKey: trimmed(source.SUPABASE_SERVICE_ROLE_KEY),
      imagesBucket: trimmed(source.SUPABASE_IMAGES_BUCKET) || 'images',
    },
  };
}

/**
 * Instancia única de configuración. Importar este módulo primero garantiza que
 * dotenv ya cargó el `.env` antes de que cualquier otro módulo lea variables.
 */
export const env: Env = buildEnv(process.env);

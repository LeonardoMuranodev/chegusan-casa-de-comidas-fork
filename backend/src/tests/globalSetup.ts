import { Client } from 'pg';

export default async function setup() {
  // Conectamos a la base de datos por defecto 'postgres'
  const connectionString =
    process.env.TEST_DATABASE_ADMIN_URL ??
    `postgresql://${encodeURIComponent(process.env.PGUSER ?? 'postgres')}:${encodeURIComponent(process.env.PGPASSWORD ?? 'postgres')}@${process.env.PGHOST ?? 'localhost'}:${process.env.PGPORT ?? '5432'}/postgres`;

  const client = new Client({ connectionString });
  
  try {
    await client.connect();
    
    // Verificamos si la base de datos de test ya existe
    const res = await client.query("SELECT 1 FROM pg_database WHERE datname = 'app_pizza_test'");
    
    if (res.rowCount === 0) {
      // Si no existe, la creamos
      await client.query('CREATE DATABASE app_pizza_test');
      console.log('Base de datos "app_pizza_test" creada automáticamente.');
    } else {
      console.log('La base de datos "app_pizza_test" ya existe.');
    }
  } catch (error) {
    // Antes este error se logueaba y la suite seguía, para fallar después con un
    // error de conexión mucho menos descriptivo. Se corta acá con la causa real.
    console.error('\nNo se pudo preparar la base de datos de test.\n');
    console.error('  Credenciales usadas:', connectionString.replace(/:[^:@/]*@/, ':***@'));
    console.error('  Motivo:', (error as Error).message);
    console.error(
      '\n  Si tu Postgres local no usa postgres/postgres, exportá PGUSER y PGPASSWORD\n' +
        '  (o TEST_DATABASE_URL) antes de correr la suite. Las variables están\n' +
        '  documentadas en .env.example.\n',
    );
    process.exit(1);
  } finally {
    await client.end();
  }
}

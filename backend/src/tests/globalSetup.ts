import { Client } from 'pg';

export default async function setup() {
  // Conectamos a la base de datos por defecto 'postgres'
  const client = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/postgres'
  });
  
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
    console.error('Error verificando o creando la base de datos de test:', error);
  } finally {
    await client.end();
  }
}

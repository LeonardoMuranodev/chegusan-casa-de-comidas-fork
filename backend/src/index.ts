import express, { Express, Request, Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middlewares/errorHandler';
import { sequelize } from './models';
import productRoutes from './routes/product.routes';
import orderRoutes from './routes/order.routes';
import authRoutes from './routes/auth.routes';
import adminRoutes from './routes/admin.routes';
import branchRoutes from './routes/branch.routes';
import categoryRoutes from './routes/category.routes';
import promotionRoutes from './routes/promotion.routes';
import claimRoutes from './routes/claim.routes';
import addressRoutes from './routes/address.routes';
import cookieParser from 'cookie-parser';

import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app: Express = express();
const port = process.env.PORT || 3000;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

app.get('/', (_req: Request, res: Response) => {
  res.send('API Backend (TypeScript, Express) funcionando.');
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' } });
});

app.use(errorHandler);

const start = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    console.log('[server]: Conexion a la base de datos establecida.');
  } catch (err) {
    console.error('[server]: No se pudo conectar a la base de datos.', err);
  }
  app.listen(port, () => {
    console.log(`[server]: Servidor inicializado y corriendo en http://localhost:${port}`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  start();
}

export { app };
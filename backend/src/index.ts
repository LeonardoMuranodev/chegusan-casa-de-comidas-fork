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
import geocodeRoutes from './routes/geocode.routes';
import routeRoutes from './routes/route.routes';
import orderStatusRoutes from './routes/orderStatus.routes';
import settingRoutes from './routes/setting.routes';
import couponRoutes from './routes/coupon.routes';
import notificationRoutes from './routes/notification.routes';
import http from 'http';
import { initSocket } from './socket';
import cookieParser from 'cookie-parser';
import { loggerMiddleware, attachReqId } from './middlewares/logger.middleware';
import { logger } from './utils/logger';

import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app: Express = express();
app.disable('x-powered-by');
const port = process.env.PORT || 3000;

app.use(loggerMiddleware);
app.use(attachReqId);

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
app.use('/api/geocode', geocodeRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/order-statuses', orderStatusRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada.' } });
});

app.use(errorHandler);

const server = http.createServer(app);
initSocket(server);

const start = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    logger.info('[server]: Conexion a la base de datos establecida.');
  } catch (err) {
    logger.error({ err }, '[server]: No se pudo conectar a la base de datos.');
  }
  server.listen(port, () => {
    logger.info(`[server]: Servidor inicializado y corriendo en http://localhost:${port}`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  start();
}

export { app, server };
import express, { Express, Request, Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req: Request, res: Response) => {
  res.send('API Backend (TypeScript, Express) funcionando.');
});

app.listen(port, () => {
  console.log(`[server]: Servidor inicializado y corriendo en http://localhost:${port}`);
});

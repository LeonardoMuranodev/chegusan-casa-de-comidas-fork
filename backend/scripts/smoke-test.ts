// Verificación de humo: confirma que el backend carga y que la ruta de estados
// de pedido quedó montada. El import de `admin.routes.ts` es el que fallaba por
// `express-validator`, así que cargar el app alcanza para detectarlo.
import { app } from '../src/index';

const server = app.listen(0, async () => {
  const { port } = server.address() as { port: number };
  const res = await fetch(`http://127.0.0.1:${port}/api/admin/orders/x/status`, {
    method: 'PATCH',
  });
  // 401 = la ruta existe y el guard.requireAuth respondió. 404 = no está montada.
  console.log(
    res.status === 401
      ? 'OK: backend carga y PATCH /api/admin/orders/:id/status está montado (401 sin sesión).'
      : `FALLO: la ruta respondió ${res.status}; se esperaba 401.`,
  );
  server.close();
  process.exit(res.status === 401 ? 0 : 1);
});

# Directiva: Dashboards Persistentes de Grafana (Dashboard as Code)

## Objetivo
Configurar el aprovisionamiento automático y persistente de Dashboards en Grafana para el stack de observabilidad (Promtail + Loki + Grafana) de CheGusan.
Cualquier desarrollador que clone el repositorio o haga `git pull` dispondrá inmediatamente de los tableros con paneles preconfigurados sin intervención manual.

## Entradas y Ubicaciones
- `infra/logs/grafana/provisioning/dashboards/dashboards.yml` (o `infra/logs/grafana/dashboards/dashboards.yml`): Descriptor de provisión de Grafana.
- `infra/logs/grafana/dashboards/definitions/*.json`: Archivos JSON exportados con la definición de paneles y consultas LogQL.
- `docker-compose.yml`: Montaje de volúmenes en el contenedor `grafana`.

## Componentes del Dashboard (CheGusan Backend Overview)
1. **RPS & Tráfico HTTP:** Tasa de peticiones por segundo agrupadas por método (`GET`, `POST`, `PUT`, `DELETE`).
2. **Distribución de Códigos HTTP:** Códigos 2xx, 3xx, 4xx y 5xx a lo largo del tiempo.
3. **Latencia / Tiempos de Respuesta:** Promedio y percentil 95 (p95) extraído del campo `responseTime` de los logs de Pino.
4. **Visor de Logs de Error en Vivo:** Flujo interactivo filtrado por `level="error"` o `level="warn"` con `reqId` visible.

## Restricciones y Casos Borde
- Nota: En Grafana Provisioning, si `editable: true` está habilitado, los usuarios pueden modificar el panel en la interfaz, pero los cambios no se guardan en el archivo `.json` a menos que se exporten explícitamente y se comiteen en Git.
- Nota: En Docker, Pino debe emitir JSON crudo de 1 sola línea (sin `pino-pretty`). Si se activa `pino-pretty`, divide cada log en múltiples líneas (`req: {`, `res: {`), lo cual causa `JSONParserErr` en el parser `| json` de Loki y deja los paneles de métricas con "No data".
- Nota: Para evitar que el healthcheck de Docker (`GET /api/products` cada 30s) sature las métricas de tráfico y latencia de usuarios reales, `logger.middleware.ts` ignora en `autoLogging` las peticiones internas cuyo `user-agent` sea `node`.
- Nota: Pino-http ubica los datos de request y response dentro de objetos anidados (`req.method`, `res.statusCode`). Se configuran propiedades de primer nivel (`method`, `statusCode`, `url`, `reqId`) en `customProps` para que Loki las exponga directamente tras el filtro `| json`.


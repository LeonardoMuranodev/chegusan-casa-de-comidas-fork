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
- Nota: El nombre del contenedor en Loki proviene de la regla de Promtail (`app-pizza-backend-1` o regex `/app-pizza.*`), por lo que en LogQL se debe consultar con `{container=~".*backend.*"}` para soportar tanto nombres locales como de CI/Docker Compose.
- Nota: Pino emite `level` como string formateado ("info", "error", "warn") gracias a `formatters.level` en `backend/src/utils/logger.ts`.

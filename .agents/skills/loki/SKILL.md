---
name: loki
license: Apache-2.0
description: >
  Grafana Loki log aggregation and LogQL query language. Covers LogQL syntax (log queries, metric queries,
  label matchers, line filters, parsers: json/logfmt/pattern/regexp/unpack, label filters, line_format),
  Loki architecture, log ingestion via Alloy/Promtail/Fluent Bit, structured metadata, and Logs Drilldown.
  Use when writing LogQL queries, configuring Loki, troubleshooting log pipelines, or analyzing logs.
---

# Grafana Loki - Log Aggregation

> **Docs**: https://grafana.com/docs/loki/latest/

Indexes only metadata (labels), not full log content — dramatically cheaper than full-text search systems.

### Cheatsheet LogQL (Adaptada para Node.js / JSON)

#### 1. Seleccionar el contenedor (Lo obligatorio)

Toda búsqueda en Loki empieza filtrando de dónde vienen los logs. En Docker Compose, Promtail etiqueta esto automáticamente.

```logql
{container="che-gusan-backend"}          # Coincidencia exacta
{container=~"backend|frontend"}          # Expresión regular (ambos contenedores)

```

#### 2. Filtros de texto rápido (Pipeline Stage 1)

Ideal para buscar rápido antes de procesar el JSON. Es súper rápido.

```logql
{container="backend"} |= "error"         # Contiene la palabra "error"
{container="backend"} |= "req-12345"     # Buscar un Request ID específico
{container="backend"} != "healthcheck"   # Excluir los logs de chequeo de salud

```

#### 3. El Parser: Convertir JSON en variables (Clave para Pino)

Como Pino escupe JSON, tenés que decirle a Loki que lo "desarme" para poder filtrar por los campos de tu código.

```logql
{container="backend"} | json             # Extrae todos los campos del JSON

```

#### 4. Filtros Avanzados (Después del JSON)

Una vez parseado el JSON, podés usar operadores matemáticos o lógicos con las variables de tu backend.

```logql
{container="backend"} | json | level == "error"                   # Solo errores
{container="backend"} | json | status >= 500                      # Errores HTTP 500+
{container="backend"} | json | responseTime > 1000                # Peticiones lentas (>1 seg)
{container="backend"} | json | level == "error" and status != 404 # Errores que no sean 404

```

#### 5. Formatear la salida (Para que sea legible)

Si no querés ver el JSON crudo en pantalla, podés armar una línea de texto a medida.

```logql
{container="backend"} | json | line_format "{{.method}} {{.url}} -> {{.status}} ({{.responseTime}}ms)"
# Resultado en pantalla: GET /api/pizzas -> 200 (45ms)

```

---

### Consultas para Gráficos en Grafana (Métricas)

Cuando quieras armar un panel visual (Dashboard) con gráficos de líneas o barras, usás estas funciones:

**Contar cosas en el tiempo (Ej: Peticiones por segundo / Tasa de errores)**

```logql
# Gráfico: Cantidad de errores por minuto
sum(rate({container="backend"} |= "error" [1m]))

# Gráfico: Peticiones por segundo agrupadas por método (GET, POST)
sum by (method) (rate({container="backend"} | json [1m]))

```

**Métricas numéricas de tu JSON (Ej: Tiempos de respuesta)**
*Nota: Para esto usás `unwrap`, que extrae un número específico del JSON para promediarlo o sumarlo.*

```logql
# Gráfico: Tiempo de respuesta promedio en los últimos 5 minutos
avg_over_time({container="backend"} | json | unwrap responseTime [5m])

# Gráfico: El percentil 95 del tiempo de respuesta (los picos de lentitud)
quantile_over_time(0.95, {container="backend"} | json | unwrap responseTime [5m])

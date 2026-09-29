### PROMPT 1

Necesito implementar la capa de logging para el backend de una aplicación (Che Gusan App). El proyecto está construido con Node.js, Express y TypeScript.

El objetivo es preparar la aplicación para un stack PLG (Promtail, Loki, Grafana), por lo que la aplicación NO debe guardar archivos de texto, sino emitir los logs por la salida estándar (stdout) en formato JSON.

Utiliza la skill de loki que esta en la carpeta .agents/skills/loki/SKILL.md

Tareas a realizar:

Utiliza la librería pino.

Crea un archivo de configuración modular (src/utils/logger.ts).

Configura el logger para que en el entorno de production emita JSON crudo a stdout.

Configura el logger para que en el entorno de development formatee los logs con colores usando pino-pretty.

Trazabilidad (Request ID):

Crea un middleware de Express que genere un request id UUID v4 (o use crypto.randomUUID()) para cada peticion HTTP entrante.

Este reqId debe adjuntarse a la peticion y, de manera automática, a todos los logs que se generen dentro del ciclo de vida de esa peticion.

Registra automáticamente cada entrada de peticion (método, URL) y su salida (código de estado, tiempo de respuesta).

Manejo Global de Errores:

Actualiza el Global Error Handler middleware de Express (errorHandler.ts).

Valida de que intercepte los errores (por ejemplo, fallos de validación con Zod o errores de la base de datos con Sequelize) y use logger.error() para registrar el stacktrace, incluyendo el reqId asociado.

Entregables requeridos:

Código completo de la configuración del logger (logger.ts).

Código del middleware de trazabilidad/HTTP (loggerMiddleware.ts).

Código del manejador de errores global.

Un ejemplo breve de cómo inyectar y usar este logger dentro de un controlador o servicio existente para registrar un evento normal (logger.info).

Valida que este todo tipado  con TypeScript y mantene el código modular y limpio.


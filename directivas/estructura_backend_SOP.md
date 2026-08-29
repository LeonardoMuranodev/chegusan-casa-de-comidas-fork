---
name: estructura_backend
description: "SOP para desplegar el árbol de directorios de Node/Express en TypeScript con Sequelize y Zod"
---

# Directiva Operativa: Estructura Backend (Node, Express, TypeScript)

## Objetivo
Generar una estructura determinista para el servidor en el directorio `backend/`. El proyecto debe migrarse de JS base a TypeScript de manera formal.

## Reglas y Casos Borde (Restricciones)
1. **Configuración Inicial TS**:
   - Modificar el `package.json` para soportar `ts-node`, `typescript`, `@types/node` y `@types/express`.
   - Modificar los comandos `start` y `dev` para que utilicen `ts-node` o `nodemon` con extensión `.ts`.
   - Inicializar `tsconfig.json`.
2. **Estructura Arquitectónica `src/`**:
   - Crear las carpetas de negocio y configuración: `config`, `controllers`, `middlewares`, `models`, `routes`, `services`, `utils`, `schemas`, `migrations`, `scripts`.
   - Crear los archivos fijos mínimos dentro de `src/`: 
     - `index.ts` (App bootstrap y server)
     - `uploads.ts` (Lógica de subida o configuración multer)
     - `types.ts` (Interfaces generales de TS correspondientes a Express/Request/etc).
3. **Puntos de Seguridad o Entorno**:
   - Generar un `.gitignore` en `backend/` descartando explícitamente `node_modules`, `dist` y el archivo `.env`.
   - Generar un `.env` con variables base por convención (PORT=3000, DATABASE_URL, etc).

## Trampas Conocidas (Aprendizaje Continuo)
- **Codificación en Windows**: Evitar que el agente imprima checks unicode u otros caracteres especiales no estándar mediante comandos puros (como en el script de entorno Docker) con el fin de evitar error de locale de CP1252 a UTF-8. 
- **Cambio de Entry Point**: Remover el archivo viejo JS o reemplazar su contenido para que la base caiga dentro de src y se lance en TS. En este caso el script generador modificará el package.json apuntando a `src/index.ts`.

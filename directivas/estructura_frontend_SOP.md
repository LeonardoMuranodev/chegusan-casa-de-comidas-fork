---
name: estructura_frontend
description: "SOP para desplegar el árbol de directorios de React + TS en el frontend"
---

# Directiva Operativa: Estructura Frontend (React + Vite + TypeScript)

## Objetivo
Generar una estructura determinista para el cliente en el directorio `frontend/`. El proyecto debe soportar TypeScript de manera nativa (TSX/TS).

## Reglas y Casos Borde (Restricciones)
1. **Configuración Inicial TS**:
   - `vite.config.ts` (en lugar de `.js`) para tipado.
   - Un `tsconfig.json` y `tsconfig.node.json` (para evitar errores en la importación de Node en Vite si fuera necesario) deben proveer la base.
2. **Estructura Estricta `src/`**:
   - Crear las carpetas: `components`, `pages`, `services`, `utils`, `styles`, `assets`, `hooks`, `context`, `routes`, `store`, `types`.
   - Crear los archivos base dentro de `src/`: 
     - `App.tsx`
     - `main.tsx`
     - `index.css`
3. **Punto de Entrada**:
   - `index.html` en la raíz de `frontend/` apuntando a `/src/main.tsx`.

## Trampas Conocidas (Aprendizaje Continuo)
- **Problema con Python en Windows**: Igual que en el protocolo de docker, no usar tildes u otros caracteres extendidos UTF-8 en llamadas `print()` o evitar errores de locale al escribir código en el script con `open(file, 'w', encoding='utf-8')`.
- **Imports en Vite**: Asegurarse de que en `tsconfig.json` esté `jsx: react-jsx`.
- **Redundancia**: Evitar usar inicializadores interactivos (como `--template react-ts`) mediante comandos de shell si el agente no puede lidiar con entradas asíncronas. En su lugar, el Python script depositará manualmente los `.tsx` elementales.

#!/usr/bin/env node
// Compara la tabla de transiciones del backend con la del frontend.
//
// Las dos copias existen porque docker-compose.yml monta solo ./backend/src y
// ./frontend/src en sus respectivos contenedores: ningun modulo compartido es
// importable desde los dos lados. Sin esta guardia divergen en silencio -- el
// frontend ofrece un boton que el backend despues rechaza con 400.
//
// Uso:  node scripts/check-order-status-parity.mjs
// Sale con codigo 1 si las tablas no coinciden.
//
// No hay CI en el repo ni package.json raiz, asi que se corre a mano: antes de
// cada commit que toque ORDER_STATUS_TRANSITIONS en cualquiera de los dos lados.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const BACKEND = "backend/src/schemas/order.schema.ts";
const FRONTEND = "frontend/src/services/orders.ts";

/** Extrae el catalogo ORDER_STATUSES / ORDER_STATUS_FLOW del archivo indicado. */
function readCatalog(file, name) {
  const source = readFileSync(join(root, file), "utf8");
  // Admite la anotacion de tipo del frontend: `NAME: PedidoEstado[] = [`
  const match = source.match(
    new RegExp(`${name}\\s*(?::[^=;\\n]+)?=\\s*\\[([\\s\\S]*?)\\]`, "m"),
  );
  if (!match) throw new Error(`No se encontro ${name} en ${file}`);
  return [...match[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map((m) => m[1] ?? m[2]);
}

/** Extrae el mapa de transiciones, normalizando las claves con acentos o espacios. */
function readTransitions(file, name) {
  const source = readFileSync(join(root, file), "utf8");
  const start = source.indexOf(`${name}`);
  if (start === -1) throw new Error(`No se encontro ${name} en ${file}`);

  // Se acota el recorrido al objeto: el archivo puede seguir con otras
  // constantes que tambien usan `clave: [...]` y no son el mapa.
  const body = source.slice(start, source.indexOf("\n};", start));
  const entry = /(?:'([^']+)'|"([^"]+)"|([\w]+))\s*:\s*\[([^\]]*)\]/g;
  const table = new Map();

  for (const match of body.matchAll(entry)) {
    const key = match[1] ?? match[2] ?? match[3];
    const targets = [...match[4].matchAll(/'([^']+)'|"([^"]+)"/g)].map(
      (m) => m[1] ?? m[2],
    );
    table.set(key, targets);
  }

  return table;
}

const backendCatalog = readCatalog(BACKEND, "ORDER_STATUSES");
// El frontend compone su catalogo como ORDER_STATUS_FLOW + "Cancelado", asi que se
// lee el flujo y se le agrega el terminal, en el mismo orden que declara el backend.
const frontendCatalog = [
  ...readCatalog(FRONTEND, "ORDER_STATUS_FLOW"),
  "Cancelado",
];
const backendTable = readTransitions(BACKEND, "ORDER_STATUS_TRANSITIONS");
const frontendTable = readTransitions(FRONTEND, "ORDER_STATUS_TRANSITIONS");

const problems = [];

// 1. Mismo catalogo de estados, en el mismo orden.
if (backendCatalog.join("|") !== frontendCatalog.join("|")) {
  problems.push(
    `El catalogo difiere.\n  backend : ${backendCatalog.join(", ")}\n  frontend: ${frontendCatalog.join(", ")}`,
  );
}

// 2. Mismos estados mapeados, sin sobrantes ni faltantes.
for (const status of backendCatalog) {
  if (!frontendTable.has(status)) {
    problems.push(`El frontend no define transiciones para "${status}".`);
  }
}
for (const status of frontendTable.keys()) {
  if (!backendCatalog.includes(status)) {
    problems.push(`El frontend define "${status}", que no esta en el catalogo del backend.`);
  }
}

// 3. Mismos destinos por estado origen.
for (const [from, backendTargets] of backendTable) {
  const frontendTargets = frontendTable.get(from);
  if (!frontendTargets) continue;

  const missing = backendTargets.filter((t) => !frontendTargets.includes(t));
  const extra = frontendTargets.filter((t) => !backendTargets.includes(t));

  if (missing.length || extra.length) {
    problems.push(
      `Transiciones distintas desde "${from}".\n  solo backend : ${missing.join(", ") || "—"}\n  solo frontend: ${extra.join(", ") || "—"}`,
    );
  }
}

if (problems.length > 0) {
  console.error("Tabla de transiciones desincronizada:\n");
  for (const problem of problems) console.error(`- ${problem}`);
  console.error("\nLa UI ofrece destinos que el endpoint va a rechazar. Sincronizá las dos copias.");
  process.exit(1);
}

console.log(
  `OK: ${backendCatalog.length} estados y ${[...backendTable.values()].reduce((n, t) => n + t.length, 0)} transiciones coinciden en backend y frontend.`,
);

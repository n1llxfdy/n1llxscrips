import { getStore } from "@netlify/blobs";

// Público: cualquiera (navegador o ejecutor) recibe el script tal como fue subido.
// Se guarda en caché 10 min en el CDN para que Roblox no se congele esperando a la función.
const HEADERS = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "public, max-age=0, s-maxage=600",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex"
};

export default async (req, context) => {
  // Lectura "eventual": mucho más rápida que la "fuerte" que usamos al guardar
  const dato = await getStore({ name: "scripts" }).get(context.params.nombre, { type: "json" });
  if (dato === null) return new Response("Not found", { status: 404, headers: { ...HEADERS, "cache-control": "no-store" } });
  return new Response(dato.codigo, { headers: HEADERS });
};

export const config = { path: "/raw/:nombre" };

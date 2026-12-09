import { getStore } from "@netlify/blobs";

// Público: cualquiera (navegador o ejecutor) recibe el script tal como fue subido.
const SIN_CACHE = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex"
};

export default async (req, context) => {
  const dato = await getStore({ name: "scripts", consistency: "strong" }).get(context.params.nombre, { type: "json" });
  if (dato === null) return new Response("Not found", { status: 404, headers: SIN_CACHE });
  return new Response(dato.codigo, { headers: SIN_CACHE });
};

export const config = { path: "/raw/:nombre" };

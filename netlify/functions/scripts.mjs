import { getStore } from "@netlify/blobs";

const error = (texto, status) => new Response(texto, { status });

export default async (req) => {
  const clave = Netlify.env.get("CLAVE");
  if (!clave || req.headers.get("x-clave") !== encodeURIComponent(clave)) return error("Contraseña incorrecta", 401);

  const store = getStore({ name: "scripts", consistency: "strong" });
  const url = new URL(req.url);
  const nombre = url.searchParams.get("nombre");
  if (nombre !== null && !/^[A-Za-z0-9_-]{1,40}$/.test(nombre)) return error("Nombre no válido", 400);

  if (req.method === "GET") {
    if (nombre === null) {
      const { blobs } = await store.list();
      const todos = await Promise.all(blobs.map(async b => {
        const d = await store.get(b.key, { type: "json" });
        return { nombre: b.key, amarrado: !!d?.hwid };
      }));
      return Response.json(todos.sort((a, b) => a.nombre.localeCompare(b.nombre)));
    }
    const dato = await store.get(nombre, { type: "json" });
    return dato === null ? error("No existe", 404) : Response.json(dato);
  }
  if (nombre === null) return error("Falta el nombre", 400);

  if (req.method === "POST") {
    if (url.searchParams.get("resetear") === "1") {
      const dato = await store.get(nombre, { type: "json" });
      if (dato === null) return error("No existe", 404);
      dato.hwid = null;
      await store.setJSON(nombre, dato);
      return Response.json({ nombre });
    }
    const codigo = await req.text();
    if (!codigo || codigo.length > 4000000) return error("Script vacío o muy grande", 400);
    const existente = await store.get(nombre, { type: "json" });
    if (existente !== null && url.searchParams.get("reemplazar") !== "1") return error("Ese nombre ya existe", 409);
    await store.setJSON(nombre, { codigo, hwid: existente?.hwid ?? null });
    return Response.json({ nombre });
  }
  if (req.method === "DELETE") {
    await store.delete(nombre);
    return Response.json({ nombre });
  }
  return error("No permitido", 405);
};

export const config = { path: "/api/scripts" };

import { getStore } from "@netlify/blobs";

// Navegadores y herramientas de bots: solo ven el loadstring público (nunca el código).
const BOTS = /mozilla|curl|wget|python|node|axios|bot|postman|httpie|go-http|java|okhttp|php|ruby|scrapy|powershell/i;
const SIN_CACHE = {
  "content-type": "text/plain; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex"
};
const bloqueado = () => new Response("Blocked", { status: 403, headers: SIN_CACHE });

export default async (req, context) => {
  const agente = req.headers.get("user-agent") || "";
  const esNavegador = req.headers.has("sec-fetch-mode") || (req.headers.get("accept") || "").includes("text/html");
  const esNavegadorOBot = esNavegador || BOTS.test(agente);

  const store = getStore({ name: "scripts", consistency: "strong" });
  const nombre = context.params.nombre;
  const dato = await store.get(nombre, { type: "json" });
  if (dato === null) return bloqueado();

  const url = new URL(req.url);
  const base = `${url.origin}/raw/${nombre}`;
  const hwid = url.searchParams.get("hwid");

  if (!hwid) {
    // Navegador: ve el loadstring público, no el código.
    if (esNavegadorOBot) {
      return new Response(`loadstring(game:HttpGet("${base}"))()`, { headers: SIN_CACHE });
    }
    // Ejecutor sin HWID: entrega el cargador que obtiene el HWID y pide el script real.
    const cargador = `local h=game:GetService("RbxAnalyticsService"):GetClientId();return loadstring(game:HttpGet("${base}?hwid="..h))()`;
    return new Response(cargador, { headers: SIN_CACHE });
  }

  if (!dato.hwid) {
    dato.hwid = hwid;
    await store.setJSON(nombre, dato);
  } else if (dato.hwid !== hwid) {
    return bloqueado();
  }
  return new Response(dato.codigo, { headers: SIN_CACHE });
};

export const config = { path: "/raw/:nombre" };


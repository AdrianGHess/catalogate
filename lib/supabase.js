import { createClient } from "@supabase/supabase-js";

// Acepta el Project URL aunque venga con espacios, sin "https://", solo el código
// del proyecto o copiado desde la barra del dashboard, y lo deja como https://xxxx.supabase.co
// Quita espacios, comillas y el prefijo "NOMBRE=" si el valor se pegó como línea completa de .env
function limpiar(valor) {
  return (valor || "")
    .trim()
    .replace(/^[A-Z][A-Z0-9_]*\s*=\s*/, "")
    .replace(/^["']|["']$/g, "")
    .trim();
}

function normalizarUrl(valor) {
  const texto = limpiar(valor);
  if (!texto) return "";
  const dashboard = texto.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashboard) return `https://${dashboard[1]}.supabase.co`;
  if (/^[a-z0-9]{15,30}$/i.test(texto)) return `https://${texto}.supabase.co`;
  const conProtocolo = /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
  try {
    return new URL(conProtocolo).origin;
  } catch {
    return "";
  }
}

const url = normalizarUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const anonKey = limpiar(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

// Si faltan o están mal las variables no tronamos al compilar: avisamos al usar la app.
function crearCliente() {
  if (!url || !anonKey) return null;
  try {
    return createClient(url, anonKey);
  } catch {
    return null;
  }
}

export const supabase = crearCliente();

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// Con wifi inestable la primera petición puede fallar ("Failed to fetch"): reintentamos.
async function conReintentos(tarea, intentos = 3) {
  let ultimo;
  for (let i = 0; i < intentos; i++) {
    try {
      return await tarea();
    } catch (e) {
      ultimo = e;
      if (i < intentos - 1) await esperar(700 * (i + 1));
    }
  }
  throw ultimo;
}

// Devuelve el usuario actual. Si no hay sesión, crea una anónima
// (Supabase la guarda en el navegador, así que al recargar sigues siendo tú).
export async function asegurarSesion() {
  if (!supabase) {
    throw new Error("Faltan las llaves de Supabase en las variables de entorno.");
  }
  const { data: actual } = await supabase.auth.getSession();
  if (actual?.session?.user) return actual.session.user;

  try {
    return await conReintentos(async () => {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      return data.user;
    });
  } catch (e) {
    if (/fetch|network|load failed/i.test(e?.message || "")) {
      throw new Error("No hay conexión a internet estable. Revisa tu wifi o datos e intenta de nuevo.");
    }
    throw e;
  }
}

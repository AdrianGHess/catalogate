import { createClient } from "@supabase/supabase-js";

// Acepta el Project URL aunque venga con espacios, sin "https://", solo el código
// del proyecto o copiado desde la barra del dashboard, y lo deja como https://xxxx.supabase.co
function normalizarUrl(valor) {
  const texto = (valor || "").trim().replace(/^["']|["']$/g, "");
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
const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim().replace(/^["']|["']$/g, "");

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

// Devuelve el usuario actual. Si no hay sesión, crea una anónima
// (Supabase la guarda en el navegador, así que al recargar sigues siendo tú).
export async function asegurarSesion() {
  if (!supabase) {
    throw new Error("Faltan las llaves de Supabase en las variables de entorno.");
  }
  const { data: actual } = await supabase.auth.getSession();
  if (actual?.session?.user) return actual.session.user;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.user;
}

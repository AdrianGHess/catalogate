import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Si faltan las variables no tronamos al compilar: avisamos al usar la app.
export const supabase = url && anonKey ? createClient(url, anonKey) : null;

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

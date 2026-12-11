"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

// "Dulces La Güera" -> "dulces-la-guera-x7k2"
function crearSlug(nombre) {
  const base = nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
  const azar = Math.random().toString(36).slice(2, 6).padEnd(4, "0");
  return `${base || "catalogo"}-${azar}`;
}

export default function FormularioCatalogo({ usuario, onCreado }) {
  const [nombre, setNombre] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  async function crear(evento) {
    evento.preventDefault();
    setError("");

    const nombreLimpio = nombre.trim();
    const digitos = whatsapp.replace(/\D/g, "");
    if (nombreLimpio.length < 2) {
      setError("Escribe el nombre de tu negocio.");
      return;
    }
    if (digitos.length !== 10) {
      setError("El WhatsApp debe tener 10 dígitos (sin el 52).");
      return;
    }

    setGuardando(true);
    const { data, error: fallo } = await supabase
      .from("catalogos")
      .insert({
        owner_id: usuario.id,
        nombre: nombreLimpio,
        whatsapp: `52${digitos}`,
        slug: crearSlug(nombreLimpio),
      })
      .select()
      .single();
    setGuardando(false);

    if (fallo) {
      setError("No pudimos crear tu catálogo. Intenta de nuevo.");
      return;
    }
    onCreado(data);
  }

  return (
    <form className="tarjeta formulario" onSubmit={crear}>
      <h2>Crea tu catálogo gratis</h2>
      <label>
        Nombre de tu negocio
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Dulces La Güera"
          maxLength={60}
          autoComplete="organization"
        />
      </label>
      <label>
        Tu WhatsApp (10 dígitos)
        <input
          type="tel"
          inputMode="numeric"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, "").slice(0, 10))}
          placeholder="5512345678"
          autoComplete="tel-national"
        />
      </label>
      {error && <p className="aviso error">{error}</p>}
      <button className="boton primario" type="submit" disabled={guardando}>
        {guardando ? "Creando…" : "Crear mi catálogo"}
      </button>
      <p className="nota">Sin registro ni contraseña. Tus clientes te escribirán a este número.</p>
    </form>
  );
}

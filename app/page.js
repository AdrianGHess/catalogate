"use client";

import { useEffect, useState } from "react";
import { asegurarSesion } from "@/lib/supabase";

export default function Inicio() {
  const [estado, setEstado] = useState("cargando");
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    asegurarSesion()
      .then(() => setEstado("conectado"))
      .catch((error) => {
        setMensaje(error?.message || "No se pudo conectar.");
        setEstado("error");
      });
  }, []);

  return (
    <main className="contenedor">
      <div className="marca">📸 Catalógate</div>
      <h1 className="titular">
        Una foto y tu producto queda <span>listo para vender por WhatsApp</span>
      </h1>
      <p className="bajada">
        Claude escribe el nombre, la descripción y el precio. Tú solo compartes tu catálogo.
      </p>

      <div className="tarjeta">
        {estado === "cargando" && <p className="estado">Conectando…</p>}
        {estado === "conectado" && <p className="estado">Conectado ✅</p>}
        {estado === "error" && <p className="estado error">Sin conexión ⚠️ {mensaje}</p>}
      </div>
    </main>
  );
}

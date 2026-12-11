"use client";

import { useRef, useState } from "react";
import { reducirImagen } from "@/lib/imagen";

const CATEGORIAS = [
  "Ropa",
  "Accesorios",
  "Comida",
  "Bebidas",
  "Hogar",
  "Electrónica",
  "Belleza",
  "Artesanía",
  "Otro",
];

// Foto -> Claude -> ficha editable. Al confirmar llama a onGuardar({ ficha, blob }).
export default function NuevoProducto({ onGuardar }) {
  const entrada = useRef(null);
  const [paso, setPaso] = useState("inicio"); // inicio | analizando | ficha | guardando
  const [foto, setFoto] = useState(null); // { blob, base64, vistaPrevia }
  const [ficha, setFicha] = useState(null);
  const [error, setError] = useState("");
  const [esPrueba, setEsPrueba] = useState(false);

  function reiniciar() {
    setPaso("inicio");
    setFoto(null);
    setFicha(null);
    setError("");
    setEsPrueba(false);
  }

  async function analizar(fotoLista) {
    setError("");
    setPaso("analizando");
    try {
      const respuesta = await fetch("/api/analizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagen: fotoLista.base64, tipo: "image/jpeg" }),
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(datos.error || "No pudimos analizar la foto.");
      setFicha({
        nombre: datos.nombre || "",
        descripcion: datos.descripcion || "",
        categoria: datos.categoria || "Otro",
        precio: String(datos.precio ?? ""),
      });
      setEsPrueba(Boolean(datos.prueba));
      setPaso("ficha");
    } catch (e) {
      setError(e.message || "No pudimos analizar la foto.");
      setPaso("inicio");
    }
  }

  async function alElegirFoto(evento) {
    const archivo = evento.target.files?.[0];
    evento.target.value = ""; // permite volver a elegir la misma foto
    if (!archivo) return;
    setError("");
    try {
      const lista = await reducirImagen(archivo);
      setFoto(lista);
      await analizar(lista);
    } catch (e) {
      setError(e.message || "No pudimos leer esa imagen.");
      setPaso("inicio");
    }
  }

  async function guardar(evento) {
    evento.preventDefault();
    const precio = Number(ficha.precio);
    if (!ficha.nombre.trim()) {
      setError("Ponle un nombre al producto.");
      return;
    }
    if (!Number.isFinite(precio) || precio < 0) {
      setError("Escribe un precio válido.");
      return;
    }
    setError("");
    setPaso("guardando");
    try {
      await onGuardar({
        ficha: {
          nombre: ficha.nombre.trim(),
          descripcion: ficha.descripcion.trim(),
          categoria: ficha.categoria,
          precio,
        },
        blob: foto.blob,
      });
      reiniciar();
    } catch (e) {
      setError(e.message || "No pudimos guardar el producto. Intenta de nuevo.");
      setPaso("ficha");
    }
  }

  const cambiar = (campo) => (e) => setFicha({ ...ficha, [campo]: e.target.value });

  return (
    <section className="tarjeta">
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={alElegirFoto}
        hidden
      />

      {paso === "inicio" && (
        <>
          <button className="boton primario grande" onClick={() => entrada.current?.click()}>
            📸 Tomar o subir foto
          </button>
          <p className="nota">Claude escribe el nombre, la descripción y sugiere el precio.</p>
          {error && (
            <div className="aviso error">
              <p>{error}</p>
              {foto && (
                <button className="boton secundario" onClick={() => analizar(foto)}>
                  Reintentar
                </button>
              )}
            </div>
          )}
        </>
      )}

      {paso === "analizando" && (
        <div className="analizando">
          {foto && <img src={foto.vistaPrevia} alt="Tu producto" className="foto-ficha" />}
          <p className="estado">✨ Analizando tu producto…</p>
        </div>
      )}

      {(paso === "ficha" || paso === "guardando") && ficha && (
        <form className="formulario" onSubmit={guardar}>
          <img src={foto.vistaPrevia} alt="Tu producto" className="foto-ficha" />
          {esPrueba && (
            <p className="aviso">Ficha de prueba: falta la llave de Claude en el servidor.</p>
          )}
          <label>
            Nombre
            <input type="text" value={ficha.nombre} onChange={cambiar("nombre")} maxLength={80} />
          </label>
          <label>
            Descripción
            <textarea rows={3} value={ficha.descripcion} onChange={cambiar("descripcion")} maxLength={300} />
          </label>
          <div className="fila">
            <label>
              Categoría
              <select value={ficha.categoria} onChange={cambiar("categoria")}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Precio (MXN)
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={ficha.precio}
                onChange={cambiar("precio")}
              />
            </label>
          </div>
          {error && <p className="aviso error">{error}</p>}
          <button className="boton primario" type="submit" disabled={paso === "guardando"}>
            {paso === "guardando" ? "Guardando…" : "Agregar al catálogo"}
          </button>
          <button className="boton secundario" type="button" onClick={reiniciar} disabled={paso === "guardando"}>
            Cancelar
          </button>
        </form>
      )}
    </section>
  );
}

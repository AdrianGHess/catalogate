"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, asegurarSesion } from "@/lib/supabase";
import FormularioCatalogo from "@/components/FormularioCatalogo";
import NuevoProducto from "@/components/NuevoProducto";
import CompartirCatalogo from "@/components/CompartirCatalogo";

const pesos = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export default function Inicio() {
  const [estado, setEstado] = useState("cargando"); // cargando | listo | error
  const [mensaje, setMensaje] = useState("");
  const [usuario, setUsuario] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [productos, setProductos] = useState([]);

  const cargar = useCallback(async () => {
    setEstado("cargando");
    try {
      const u = await asegurarSesion();
      setUsuario(u);

      const { data: cat, error: e1 } = await supabase
        .from("catalogos")
        .select("*")
        .eq("owner_id", u.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (e1) throw e1;
      setCatalogo(cat);

      if (cat) {
        const { data: lista, error: e2 } = await supabase
          .from("productos")
          .select("*")
          .eq("catalogo_id", cat.id)
          .order("created_at", { ascending: false });
        if (e2) throw e2;
        setProductos(lista || []);
      }
      setEstado("listo");
    } catch (e) {
      setMensaje(e?.message || "No se pudo conectar.");
      setEstado("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de la sesión
    cargar();
  }, [cargar]);

  // Sube la foto a Storage y guarda la ficha en la tabla productos.
  async function guardarProducto({ ficha, blob }) {
    const ruta = `${usuario.id}/${Date.now()}.jpg`;
    const { error: e1 } = await supabase.storage
      .from("fotos")
      .upload(ruta, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (e1) throw new Error("No pudimos subir la foto. Intenta de nuevo.");

    const { data: publica } = supabase.storage.from("fotos").getPublicUrl(ruta);

    const { data: nuevo, error: e2 } = await supabase
      .from("productos")
      .insert({
        catalogo_id: catalogo.id,
        owner_id: usuario.id,
        ...ficha,
        foto_url: publica.publicUrl,
      })
      .select()
      .single();
    if (e2) throw new Error("No pudimos guardar el producto. Intenta de nuevo.");

    setProductos((actuales) => [nuevo, ...actuales]);
  }

  // Quita el producto del catálogo (y su foto de Storage).
  async function quitarProducto(producto) {
    if (!window.confirm(`¿Quitar "${producto.nombre}" de tu catálogo?`)) return;
    const { error: fallo } = await supabase.from("productos").delete().eq("id", producto.id);
    if (fallo) {
      window.alert("No pudimos quitar el producto. Intenta de nuevo.");
      return;
    }
    setProductos((actuales) => actuales.filter((p) => p.id !== producto.id));

    const ruta = producto.foto_url?.split("/object/public/fotos/")[1];
    if (ruta) supabase.storage.from("fotos").remove([decodeURIComponent(ruta)]);
  }

  return (
    <main className="contenedor">
      <div className="marca">📸 Catalógate</div>

      {estado === "cargando" && <p className="estado cargando">Conectando…</p>}

      {estado === "error" && (
        <div className="aviso error">
          <p>Sin conexión ⚠️ {mensaje}</p>
          <button className="boton secundario" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}

      {estado === "listo" && !catalogo && (
        <>
          <h1 className="titular">
            Una foto y tu producto queda <span>listo para vender por WhatsApp</span>
          </h1>
          <p className="bajada">
            Claude escribe el nombre, la descripción y el precio. Tú solo compartes tu catálogo.
          </p>
          <ol className="pasos">
            <li>
              <span className="emoji">📸</span>
              <b>Toma una foto</b>
              <small>de tu producto</small>
            </li>
            <li>
              <span className="emoji">✨</span>
              <b>Claude escribe la ficha</b>
              <small>con precio en pesos</small>
            </li>
            <li>
              <span className="emoji">💬</span>
              <b>Vendes por WhatsApp</b>
              <small>con tu link y QR</small>
            </li>
          </ol>
          <FormularioCatalogo usuario={usuario} onCreado={setCatalogo} />
          <p className="conectado">Conectado ✅</p>
        </>
      )}

      {estado === "listo" && catalogo && (
        <>
          <h1 className="titulo-panel">{catalogo.nombre}</h1>
          <p className="bajada">Agrega productos a tu catálogo con una foto.</p>

          <NuevoProducto onGuardar={guardarProducto} />

          <CompartirCatalogo catalogo={catalogo} />

          <h2 className="subtitulo">Mis productos ({productos.length})</h2>
          {productos.length === 0 ? (
            <p className="nota">Aún no tienes productos. Toma tu primera foto 👆</p>
          ) : (
            <div className="cuadricula">
              {productos.map((p) => (
                <article className="producto" key={p.id}>
                  <img src={p.foto_url} alt={p.nombre} loading="lazy" />
                  <div className="producto-info">
                    <b>{p.nombre}</b>
                    <span className="precio">{pesos.format(p.precio || 0)}</span>
                    <button className="boton secundario chico" onClick={() => quitarProducto(p)}>
                      Quitar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}

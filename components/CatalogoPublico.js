"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

const pesos = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

function linkWhatsApp(whatsapp, producto) {
  const texto = `Hola, me interesa *${producto.nombre}* (${pesos.format(producto.precio || 0)}). ¿Está disponible?`;
  return `https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`;
}

export default function CatalogoPublico() {
  const { slug } = useParams();
  const [estado, setEstado] = useState("cargando"); // cargando | listo | no-existe | error
  const [catalogo, setCatalogo] = useState(null);
  const [productos, setProductos] = useState([]);
  const [filtro, setFiltro] = useState("Todos");
  const [nuevos, setNuevos] = useState(() => new Set());

  useEffect(() => {
    if (!supabase) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sin llaves no hay nada que cargar
      setEstado("error");
      return;
    }
    let activo = true;
    let canal = null;

    (async () => {
      const { data: cat, error: e1 } = await supabase
        .from("catalogos")
        .select("id, nombre, whatsapp, slug")
        .eq("slug", slug)
        .maybeSingle();
      if (!activo) return;
      if (e1) return setEstado("error");
      if (!cat) return setEstado("no-existe");

      const { data: lista, error: e2 } = await supabase
        .from("productos")
        .select("*")
        .eq("catalogo_id", cat.id)
        .order("created_at", { ascending: false });
      if (!activo) return;
      if (e2) return setEstado("error");

      setCatalogo(cat);
      setProductos(lista || []);
      setEstado("listo");

      // En vivo: los productos aparecen y desaparecen sin recargar.
      canal = supabase
        .channel(`catalogo-${cat.id}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "productos", filter: `catalogo_id=eq.${cat.id}` },
          ({ new: nuevo }) => {
            setProductos((actuales) =>
              actuales.some((p) => p.id === nuevo.id) ? actuales : [nuevo, ...actuales]
            );
            setNuevos((ids) => new Set(ids).add(nuevo.id));
          }
        )
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "productos" }, ({ old }) => {
          setProductos((actuales) => actuales.filter((p) => p.id !== old.id));
        })
        .subscribe();
    })();

    return () => {
      activo = false;
      if (canal) supabase.removeChannel(canal);
    };
  }, [slug]);

  if (estado === "cargando") {
    return (
      <main className="contenedor">
        <p className="estado cargando">Cargando catálogo…</p>
      </main>
    );
  }

  if (estado !== "listo") {
    return (
      <main className="contenedor">
        <div className="marca">📸 Catalógate</div>
        <div className="aviso error" style={{ marginTop: 18 }}>
          <p>
            {estado === "no-existe"
              ? "No encontramos este catálogo. Revisa que el link esté completo."
              : "No pudimos cargar el catálogo. Revisa tu conexión."}
          </p>
          <button className="boton secundario" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </div>
      </main>
    );
  }

  const categorias = [...new Set(productos.map((p) => p.categoria).filter(Boolean))];
  const filtroActivo = categorias.includes(filtro) ? filtro : "Todos";
  const visibles = filtroActivo === "Todos" ? productos : productos.filter((p) => p.categoria === filtroActivo);

  return (
    <main className="contenedor">
      <header className="cabecera-catalogo">
        <h1>{catalogo.nombre}</h1>
        <p>
          <span className="en-vivo" /> Catálogo en vivo · pide por WhatsApp
        </p>
      </header>

      {categorias.length >= 2 && (
        <div className="filtros">
          {["Todos", ...categorias].map((c) => (
            <button key={c} className={c === filtroActivo ? "filtro activo" : "filtro"} onClick={() => setFiltro(c)}>
              {c}
            </button>
          ))}
        </div>
      )}

      {visibles.length === 0 ? (
        <p className="nota">Pronto habrá productos aquí. ¡Vuelve en un momento!</p>
      ) : (
        <div className="cuadricula">
          {visibles.map((p) => (
            <article className={nuevos.has(p.id) ? "producto entrada" : "producto"} key={p.id}>
              <img src={p.foto_url} alt={p.nombre} loading="lazy" />
              <div className="producto-info">
                {p.categoria && <span className="categoria">{p.categoria}</span>}
                <b>{p.nombre}</b>
                {p.descripcion && <p className="descripcion">{p.descripcion}</p>}
                <span className="precio">{pesos.format(p.precio || 0)}</span>
                <a
                  className="boton whatsapp chico"
                  href={linkWhatsApp(catalogo.whatsapp, p)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Pedir por WhatsApp
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      <footer className="pie">
        <Link href="/">Hecho con Catalógate 📸</Link>
      </footer>
    </main>
  );
}

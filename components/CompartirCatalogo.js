"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

// Link público, botón para compartir por WhatsApp y QR del catálogo.
export default function CompartirCatalogo({ catalogo }) {
  const [link, setLink] = useState("");
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const url = `${window.location.origin}/c/${catalogo.slug}`;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el dominio solo se conoce en el navegador
    setLink(url);
    QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#2b2420", light: "#ffffff" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [catalogo.slug]);

  if (!link) return null;

  const mensaje = `¡Mira el catálogo de ${catalogo.nombre}! Pide directo por WhatsApp 👉 ${link}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copia tu link:", link);
    }
  }

  return (
    <section className="tarjeta compartir">
      <h2>Comparte tu catálogo</h2>
      <button className="link-publico" onClick={copiar} title="Copiar link">
        {copiado ? "¡Link copiado! ✅" : link.replace(/^https?:\/\//, "")}
      </button>
      <a
        className="boton whatsapp"
        href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Compartir por WhatsApp
      </a>
      <a className="boton secundario" href={`/c/${catalogo.slug}`} target="_blank" rel="noopener noreferrer">
        Ver catálogo
      </a>
      {qr && (
        <div className="qr">
          <img src={qr} alt="Código QR de tu catálogo" />
          <p className="nota">Escanea para abrir el catálogo</p>
        </div>
      )}
    </section>
  );
}

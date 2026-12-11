// Reduce una foto en el navegador (máx 1024 px, JPEG 0.85) para que suba rápido.
export async function reducirImagen(archivo, maximo = 1024, calidad = 0.85) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("No pudimos leer esa imagen. Prueba con otra foto."));
      i.src = url;
    });

    const escala = Math.min(1, maximo / Math.max(img.width, img.height));
    const ancho = Math.max(1, Math.round(img.width * escala));
    const alto = Math.max(1, Math.round(img.height * escala));

    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;
    canvas.getContext("2d").drawImage(img, 0, 0, ancho, alto);

    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("No pudimos preparar la foto."))),
        "image/jpeg",
        calidad
      )
    );
    const dataUrl = canvas.toDataURL("image/jpeg", calidad);

    return { blob, base64: dataUrl.split(",")[1], vistaPrevia: dataUrl };
  } finally {
    URL.revokeObjectURL(url);
  }
}

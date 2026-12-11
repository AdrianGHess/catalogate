import Anthropic from "@anthropic-ai/sdk";

// Claude puede tardar unos segundos con la foto: damos margen en Vercel.
export const maxDuration = 30;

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

const PROMPT = `Eres experto en ventas para pequeños negocios en México. Mira la foto y responde SOLO JSON:
{"nombre": (máx 6 palabras, atractivo), "descripcion": (1-2 frases de venta, tono cercano, español de México), "categoria": (Ropa, Accesorios, Comida, Bebidas, Hogar, Electrónica, Belleza, Artesanía u Otro), "precio": (número en MXN sugerido para venta al público)}`;

const TIPOS_VALIDOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function error(mensaje, status = 500) {
  return Response.json({ error: mensaje }, { status });
}

export async function POST(request) {
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return error("No recibimos la foto. Intenta de nuevo.", 400);
  }

  const imagen = typeof cuerpo?.imagen === "string" ? cuerpo.imagen.replace(/^data:[^,]+,/, "") : "";
  const tipo = TIPOS_VALIDOS.includes(cuerpo?.tipo) ? cuerpo.tipo : "image/jpeg";
  if (!imagen) return error("No recibimos la foto. Intenta de nuevo.", 400);

  // Sin llave de Claude devolvemos una ficha de prueba para poder seguir probando la app.
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({
      nombre: "Producto de prueba",
      descripcion: "Ficha de ejemplo: falta configurar la llave de Claude en el servidor.",
      categoria: "Otro",
      precio: 100,
      prueba: true,
    });
  }

  const modelo = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

  try {
    const cliente = new Anthropic();
    const respuesta = await cliente.messages.create({
      model: modelo,
      max_tokens: 400,
      // Respuesta corta y rápida: en Haiku apagamos el razonamiento extendido.
      ...(modelo.includes("haiku") ? { thinking: { type: "disabled" } } : {}),
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: tipo, data: imagen } },
            { type: "text", text: PROMPT },
          ],
        },
      ],
    });

    if (respuesta.stop_reason === "refusal") {
      return error("Claude no pudo analizar esta foto. Prueba con otra.", 422);
    }

    const texto = respuesta.content
      .filter((bloque) => bloque.type === "text")
      .map((bloque) => bloque.text)
      .join("");

    const inicio = texto.indexOf("{");
    const fin = texto.lastIndexOf("}");
    if (inicio === -1 || fin <= inicio) {
      return error("Claude no devolvió una ficha válida. Intenta con otra foto.");
    }

    const ficha = JSON.parse(texto.slice(inicio, fin + 1));
    const precio = Number(String(ficha.precio ?? "").replace(/[^0-9.]/g, ""));

    return Response.json({
      nombre: String(ficha.nombre || "Producto").trim(),
      descripcion: String(ficha.descripcion || "").trim(),
      categoria: CATEGORIAS.includes(ficha.categoria) ? ficha.categoria : "Otro",
      precio: Number.isFinite(precio) ? precio : 0,
    });
  } catch (e) {
    console.error("Error en /api/analizar:", e);
    if (e instanceof Anthropic.AuthenticationError) {
      return error("La llave de Claude no es válida. Revísala en las variables de entorno.");
    }
    if (e instanceof Anthropic.RateLimitError) {
      return error("Claude está muy ocupado. Espera unos segundos e intenta de nuevo.", 429);
    }
    if (e instanceof Anthropic.APIError) {
      return error("Claude no pudo analizar la foto. Intenta de nuevo.");
    }
    if (e instanceof SyntaxError) {
      return error("Claude no devolvió una ficha válida. Intenta con otra foto.");
    }
    return error("No pudimos analizar la foto. Intenta de nuevo.");
  }
}

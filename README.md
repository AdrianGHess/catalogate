# 📸 Catalógate

**Una foto y tu producto queda listo para vender por WhatsApp.**

Toma una foto de tu producto y Claude escribe el nombre, la descripción, la categoría y un precio
sugerido en pesos. La ficha entra a un catálogo público con link y QR que se actualiza en vivo, y
tus clientes piden con un toque por WhatsApp.

Hecho en el Supabase x Claude Build Day CDMX (10 de diciembre de 2026).

## Cómo funciona

1. 📸 El negocio toma o sube una foto.
2. ✨ Claude (visión) escribe la ficha con precio en MXN; el negocio la corrige si quiere.
3. 💬 El producto aparece en el catálogo público y el cliente lo pide por WhatsApp.

## Con qué está hecho

- **Next.js** (App Router, JavaScript, CSS plano), publicado en **Vercel**.
- **Supabase**
  - **Auth** anónimo: entras sin registrarte.
  - **Database** con seguridad por fila (RLS): cualquiera ve el catálogo, solo el dueño crea o borra.
  - **Storage**: bucket público `fotos`, cada usuario sube solo a su carpeta.
  - **Realtime**: el catálogo público se actualiza sin recargar.
- **Claude** (`@anthropic-ai/sdk`) lee la foto en el servidor (`/api/analizar`).

## Correrlo en tu computadora

1. `npm install`
2. Crea `.env.local` con:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   ANTHROPIC_API_KEY=
   ANTHROPIC_MODEL=claude-haiku-5-5
   ```

3. Pega `supabase/schema.sql` en el SQL Editor de Supabase y activa los inicios de sesión anónimos.
4. `npm run dev` y abre `http://localhost:3000`.

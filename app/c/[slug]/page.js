import { Suspense } from "react";
import CatalogoPublico from "@/components/CatalogoPublico";

// El catálogo se carga en el navegador (lee el slug de la URL y se conecta a Supabase en vivo).
export default function Pagina() {
  return (
    <Suspense
      fallback={
        <main className="contenedor">
          <p className="estado cargando">Cargando catálogo…</p>
        </main>
      }
    >
      <CatalogoPublico />
    </Suspense>
  );
}

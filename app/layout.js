import "./globals.css";

export const metadata = {
  title: "Catalógate · Tu catálogo para WhatsApp con una foto",
  description:
    "Toma una foto de tu producto y Claude crea la ficha con precio. Comparte tu catálogo por WhatsApp.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf7f2",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-MX">
      <body>{children}</body>
    </html>
  );
}

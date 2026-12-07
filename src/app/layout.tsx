import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { RegistroServiceWorker } from "@/components/offline/registro-service-worker";
import { FormValidation } from "@/components/ui/form-validation";
import { ThemeSync } from "@/components/ui/theme";
import { Toaster } from "@/components/ui/toast";
import { SCRIPT_TEMA } from "@/lib/tema";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AgroBlue · Control de atenciones e insumos",
  description:
    "Registro de atenciones en campo, control de insumos, stock y mesa de ayuda TI · Fundo Villa Alegre.",
  applicationName: "AgroBlue",
  // Instalada en iPhone: se abre a pantalla completa con su propio nombre.
  appleWebApp: { capable: true, title: "AgroBlue", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3d4fd1" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0e20" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // El script de tema define data-tema en <html> antes de hidratar; React no debe quejarse.
    <html lang="es" className={`${plusJakartaSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <FormValidation />
        <Toaster />
        <ThemeSync />
        <RegistroServiceWorker />
      </body>
    </html>
  );
}

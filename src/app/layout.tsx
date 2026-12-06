import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { FormValidation } from "@/components/ui/form-validation";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AgroBlue · Control de atenciones e insumos",
  description:
    "Registro de atenciones en campo, control de insumos, stock y mesa de ayuda TI · Fundo Villa Alegre.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <FormValidation />
        <Toaster />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { AccessHeader, AccessLayout } from "@/components/login/access-layout";
import { LoginForm } from "@/components/login/login-form";

export const metadata: Metadata = { title: "Iniciar sesión · AgroBlue" };

export default function LoginPage() {
  return (
    <AccessLayout>
      <AccessHeader title="Iniciar sesión" description="Sistema de Control de Atenciones e Insumos" />
      <LoginForm />
    </AccessLayout>
  );
}

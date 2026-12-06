import type { Metadata } from "next";
import { BrandPanel } from "@/components/login/brand-panel";
import { LoginForm } from "@/components/login/login-form";

export const metadata: Metadata = { title: "Inicio de sesión · AgroBlue" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen w-full bg-bg-surface">
      <BrandPanel />
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-6 py-12">
        <LoginForm />
      </div>
    </main>
  );
}

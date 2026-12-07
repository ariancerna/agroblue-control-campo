import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_RECORDAR, opcionesDeSesion } from "@/lib/supabase/cookies";

const RUTAS_PUBLICAS = ["/login"];

/**
 * Refresca la sesión de Supabase en cada petición y redirige según haya sesión o no.
 * Es solo una comprobación rápida: los permisos se validan en cada página y acción del servidor.
 */
export async function proxy(request: NextRequest) {
  const recordar = request.cookies.get(COOKIE_RECORDAR)?.value !== "0";
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, opcionesDeSesion(options, recordar));
          }
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const conSesion = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;
  const esPublica = RUTAS_PUBLICAS.includes(pathname);
  const esSalida = pathname === "/salir";
  const esCambioContrasena = pathname === "/cambiar-contrasena";
  const debeCambiar = data?.claims?.app_metadata?.debe_cambiar_contrasena === true;

  if (!conSesion && !esPublica && !esSalida) {
    return redirigir(request, response, "/login");
  }
  // Cuenta nueva o contraseña restablecida: no se usa el sistema hasta crear una contraseña propia.
  if (conSesion && debeCambiar && !esCambioContrasena && !esSalida) {
    return redirigir(request, response, "/cambiar-contrasena");
  }
  if (conSesion && !debeCambiar && esCambioContrasena) {
    return redirigir(request, response, "/panel");
  }
  if (conSesion && esPublica) {
    return redirigir(request, response, "/panel");
  }
  return response;
}

/** Redirige conservando las cookies de sesión que el refresco haya escrito. */
function redirigir(request: NextRequest, response: NextResponse, destino: string) {
  const redireccion = NextResponse.redirect(new URL(destino, request.url));
  for (const cookie of response.cookies.getAll()) redireccion.cookies.set(cookie);
  return redireccion;
}

export const config = {
  // El service worker, el manifest y la página offline son públicos: el navegador los pide sin sesión.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|offline\\.html|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};

import { obtenerUsuarioActual } from "@/lib/auth";
import { db } from "@/lib/db";
import { BUCKET_EVIDENCIAS, createSupabaseAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Foto de perfil de un usuario. El bucket es privado: solo la ven usuarios con sesión.
 * La dirección cambia con cada foto nueva, así que el navegador puede guardarla sin vencimiento.
 */
export async function GET(_request: Request, { params }: RouteContext<"/perfil/foto/[id]">) {
  const sesion = await obtenerUsuarioActual();
  if (!sesion) return new Response(null, { status: 401 });

  const { id } = await params;
  if (!UUID.test(id)) return new Response(null, { status: 404 });

  const usuario = await db.usuario.findUnique({ where: { id }, select: { fotoPath: true } });
  if (!usuario?.fotoPath) return new Response(null, { status: 404 });

  const { data, error } = await createSupabaseAdminClient().storage.from(BUCKET_EVIDENCIAS).download(usuario.fotoPath);
  if (error || !data) return new Response(null, { status: 404 });

  return new Response(data, {
    headers: {
      "Content-Type": data.type || "image/jpeg",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

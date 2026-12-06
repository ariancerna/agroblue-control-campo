-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMINISTRADOR', 'JEFE_CAMPO', 'SUPERVISOR', 'ALMACEN', 'SOPORTE_TI');

-- CreateEnum
CREATE TYPE "EstadoAtencion" AS ENUM ('BORRADOR', 'PENDIENTE', 'EN_PROCESO', 'EN_REVISION', 'COMPLETADA');

-- CreateEnum
CREATE TYPE "OrigenRegistro" AS ENUM ('WEB', 'MOVIL');

-- CreateEnum
CREATE TYPE "UnidadMedida" AS ENUM ('KG', 'L', 'UND', 'PARES');

-- CreateEnum
CREATE TYPE "TipoMovimiento" AS ENUM ('ENTRADA', 'SALIDA', 'AJUSTE');

-- CreateEnum
CREATE TYPE "EstadoSolicitud" AS ENUM ('PENDIENTE', 'APROBADA', 'ATENDIDA', 'RECHAZADA');

-- CreateEnum
CREATE TYPE "TipoTicket" AS ENUM ('INCIDENCIA', 'SOLICITUD');

-- CreateEnum
CREATE TYPE "CategoriaTicket" AS ENUM ('ACCESO', 'SINCRONIZACION', 'EQUIPO', 'REPORTES', 'USUARIOS', 'CATALOGO', 'RENDIMIENTO', 'OTRO');

-- CreateEnum
CREATE TYPE "Prioridad" AS ENUM ('BAJA', 'MEDIA', 'ALTA');

-- CreateEnum
CREATE TYPE "EstadoTicket" AS ENUM ('REGISTRADO', 'CLASIFICADO', 'EN_DIAGNOSTICO', 'RESUELTO', 'CERRADO');

-- CreateEnum
CREATE TYPE "TipoComentario" AS ENUM ('PUBLICO', 'INTERNO', 'SISTEMA');

-- CreateEnum
CREATE TYPE "TipoNotificacion" AS ENUM ('STOCK_BAJO', 'TICKET', 'ATENCION_PENDIENTE', 'RESPALDO', 'SISTEMA');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "auth_id" UUID,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "usuario" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimo_acceso" TIMESTAMP(3),
    "sector_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auditoria" (
    "id" UUID NOT NULL,
    "usuario_id" UUID,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidad_id" TEXT,
    "detalle" JSONB,
    "ip" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "tipo" "TipoNotificacion" NOT NULL,
    "titulo" TEXT NOT NULL,
    "mensaje" TEXT NOT NULL,
    "enlace" TEXT,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fundos" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "ubicacion" TEXT NOT NULL,

    CONSTRAINT "fundos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sectores" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "fundo_id" UUID NOT NULL,

    CONSTRAINT "sectores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lotes" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "cultivo" TEXT NOT NULL,
    "variedad" TEXT,
    "area_ha" DECIMAL(8,2),
    "sector_id" UUID NOT NULL,

    CONSTRAINT "lotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trabajadores" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "trabajadores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_atencion" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "icono" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "tipos_atencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "atenciones" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "hora_inicio" TIME(0) NOT NULL,
    "hora_fin" TIME(0),
    "tipo_id" UUID NOT NULL,
    "lote_id" UUID NOT NULL,
    "responsable_id" UUID NOT NULL,
    "area_trabajada_ha" DECIMAL(8,2),
    "descripcion" TEXT NOT NULL,
    "observaciones" TEXT,
    "estado" "EstadoAtencion" NOT NULL DEFAULT 'PENDIENTE',
    "registrado_por_id" UUID NOT NULL,
    "validado_por_id" UUID,
    "validado_at" TIMESTAMP(3),
    "origen" "OrigenRegistro" NOT NULL DEFAULT 'WEB',
    "creado_offline" BOOLEAN NOT NULL DEFAULT false,
    "cliente_id" TEXT,
    "sincronizado_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "atenciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "atencion_trabajadores" (
    "atencion_id" UUID NOT NULL,
    "trabajador_id" UUID NOT NULL,

    CONSTRAINT "atencion_trabajadores_pkey" PRIMARY KEY ("atencion_id","trabajador_id")
);

-- CreateTable
CREATE TABLE "evidencias" (
    "id" UUID NOT NULL,
    "atencion_id" UUID NOT NULL,
    "storage_path" TEXT NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "tamano_bytes" INTEGER,
    "tomada_at" TIMESTAMP(3),
    "subida_por_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_insumo" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "categorias_insumo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insumos" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoria_id" UUID NOT NULL,
    "unidad" "UnidadMedida" NOT NULL,
    "stock_actual" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "stock_minimo" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "capacidad" DECIMAL(12,2),
    "ubicacion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insumos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consumos" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "atencion_id" UUID NOT NULL,
    "fecha" DATE NOT NULL,
    "entregado_por_id" UUID NOT NULL,
    "registrado_por_id" UUID NOT NULL,
    "observaciones" TEXT,
    "origen" "OrigenRegistro" NOT NULL DEFAULT 'WEB',
    "cliente_id" TEXT,
    "sincronizado_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consumos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consumo_detalles" (
    "id" UUID NOT NULL,
    "consumo_id" UUID NOT NULL,
    "insumo_id" UUID NOT NULL,
    "cantidad" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "consumo_detalles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movimientos_stock" (
    "id" UUID NOT NULL,
    "insumo_id" UUID NOT NULL,
    "tipo" "TipoMovimiento" NOT NULL,
    "cantidad" DECIMAL(12,2) NOT NULL,
    "stock_resultante" DECIMAL(12,2) NOT NULL,
    "referencia" TEXT,
    "consumo_detalle_id" UUID,
    "usuario_id" UUID NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitudes_reposicion" (
    "id" UUID NOT NULL,
    "insumo_id" UUID NOT NULL,
    "cantidad_sugerida" DECIMAL(12,2) NOT NULL,
    "estado" "EstadoSolicitud" NOT NULL DEFAULT 'PENDIENTE',
    "creada_por_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atendida_at" TIMESTAMP(3),

    CONSTRAINT "solicitudes_reposicion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "politicas_sla" (
    "id" UUID NOT NULL,
    "prioridad" "Prioridad" NOT NULL,
    "horas_resolucion" INTEGER NOT NULL,
    "descripcion" TEXT NOT NULL,

    CONSTRAINT "politicas_sla_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" UUID NOT NULL,
    "codigo" TEXT NOT NULL,
    "asunto" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "tipo" "TipoTicket" NOT NULL,
    "categoria" "CategoriaTicket" NOT NULL,
    "prioridad" "Prioridad" NOT NULL,
    "impacto" "Prioridad",
    "estado" "EstadoTicket" NOT NULL DEFAULT 'REGISTRADO',
    "equipo_afectado" TEXT,
    "ubicacion" TEXT,
    "canal" TEXT NOT NULL DEFAULT 'Sistema web',
    "nivel_soporte" INTEGER NOT NULL DEFAULT 1,
    "solicitante_id" UUID NOT NULL,
    "asignado_id" UUID,
    "sla_vence_at" TIMESTAMP(3) NOT NULL,
    "clasificado_at" TIMESTAMP(3),
    "resuelto_at" TIMESTAMP(3),
    "cerrado_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_comentarios" (
    "id" UUID NOT NULL,
    "ticket_id" UUID NOT NULL,
    "autor_id" UUID,
    "tipo" "TipoComentario" NOT NULL DEFAULT 'PUBLICO',
    "contenido" TEXT NOT NULL,
    "adjunto_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_comentarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_auth_id_key" ON "usuarios"("auth_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_usuario_key" ON "usuarios"("usuario");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "auditoria_entidad_entidad_id_idx" ON "auditoria"("entidad", "entidad_id");

-- CreateIndex
CREATE INDEX "auditoria_usuario_id_created_at_idx" ON "auditoria"("usuario_id", "created_at");

-- CreateIndex
CREATE INDEX "notificaciones_usuario_id_leida_idx" ON "notificaciones"("usuario_id", "leida");

-- CreateIndex
CREATE UNIQUE INDEX "sectores_fundo_id_nombre_key" ON "sectores"("fundo_id", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "lotes_sector_id_codigo_key" ON "lotes"("sector_id", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "trabajadores_codigo_key" ON "trabajadores"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_atencion_nombre_key" ON "tipos_atencion"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "atenciones_codigo_key" ON "atenciones"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "atenciones_cliente_id_key" ON "atenciones"("cliente_id");

-- CreateIndex
CREATE INDEX "atenciones_fecha_idx" ON "atenciones"("fecha");

-- CreateIndex
CREATE INDEX "atenciones_estado_idx" ON "atenciones"("estado");

-- CreateIndex
CREATE INDEX "atenciones_lote_id_fecha_idx" ON "atenciones"("lote_id", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_insumo_nombre_key" ON "categorias_insumo"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "insumos_codigo_key" ON "insumos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "consumos_codigo_key" ON "consumos"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "consumos_cliente_id_key" ON "consumos"("cliente_id");

-- CreateIndex
CREATE INDEX "consumos_fecha_idx" ON "consumos"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "consumo_detalles_consumo_id_insumo_id_key" ON "consumo_detalles"("consumo_id", "insumo_id");

-- CreateIndex
CREATE UNIQUE INDEX "movimientos_stock_consumo_detalle_id_key" ON "movimientos_stock"("consumo_detalle_id");

-- CreateIndex
CREATE INDEX "movimientos_stock_insumo_id_fecha_idx" ON "movimientos_stock"("insumo_id", "fecha");

-- CreateIndex
CREATE INDEX "solicitudes_reposicion_estado_idx" ON "solicitudes_reposicion"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "politicas_sla_prioridad_key" ON "politicas_sla"("prioridad");

-- CreateIndex
CREATE UNIQUE INDEX "tickets_codigo_key" ON "tickets"("codigo");

-- CreateIndex
CREATE INDEX "tickets_estado_prioridad_idx" ON "tickets"("estado", "prioridad");

-- CreateIndex
CREATE INDEX "tickets_asignado_id_idx" ON "tickets"("asignado_id");

-- CreateIndex
CREATE INDEX "ticket_comentarios_ticket_id_created_at_idx" ON "ticket_comentarios"("ticket_id", "created_at");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_sector_id_fkey" FOREIGN KEY ("sector_id") REFERENCES "sectores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sectores" ADD CONSTRAINT "sectores_fundo_id_fkey" FOREIGN KEY ("fundo_id") REFERENCES "fundos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lotes" ADD CONSTRAINT "lotes_sector_id_fkey" FOREIGN KEY ("sector_id") REFERENCES "sectores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atenciones" ADD CONSTRAINT "atenciones_tipo_id_fkey" FOREIGN KEY ("tipo_id") REFERENCES "tipos_atencion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atenciones" ADD CONSTRAINT "atenciones_lote_id_fkey" FOREIGN KEY ("lote_id") REFERENCES "lotes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atenciones" ADD CONSTRAINT "atenciones_responsable_id_fkey" FOREIGN KEY ("responsable_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atenciones" ADD CONSTRAINT "atenciones_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atenciones" ADD CONSTRAINT "atenciones_validado_por_id_fkey" FOREIGN KEY ("validado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atencion_trabajadores" ADD CONSTRAINT "atencion_trabajadores_atencion_id_fkey" FOREIGN KEY ("atencion_id") REFERENCES "atenciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atencion_trabajadores" ADD CONSTRAINT "atencion_trabajadores_trabajador_id_fkey" FOREIGN KEY ("trabajador_id") REFERENCES "trabajadores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencias" ADD CONSTRAINT "evidencias_atencion_id_fkey" FOREIGN KEY ("atencion_id") REFERENCES "atenciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencias" ADD CONSTRAINT "evidencias_subida_por_id_fkey" FOREIGN KEY ("subida_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "insumos" ADD CONSTRAINT "insumos_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_insumo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consumos" ADD CONSTRAINT "consumos_atencion_id_fkey" FOREIGN KEY ("atencion_id") REFERENCES "atenciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consumos" ADD CONSTRAINT "consumos_entregado_por_id_fkey" FOREIGN KEY ("entregado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consumos" ADD CONSTRAINT "consumos_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consumo_detalles" ADD CONSTRAINT "consumo_detalles_consumo_id_fkey" FOREIGN KEY ("consumo_id") REFERENCES "consumos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consumo_detalles" ADD CONSTRAINT "consumo_detalles_insumo_id_fkey" FOREIGN KEY ("insumo_id") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_insumo_id_fkey" FOREIGN KEY ("insumo_id") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_consumo_detalle_id_fkey" FOREIGN KEY ("consumo_detalle_id") REFERENCES "consumo_detalles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_stock" ADD CONSTRAINT "movimientos_stock_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes_reposicion" ADD CONSTRAINT "solicitudes_reposicion_insumo_id_fkey" FOREIGN KEY ("insumo_id") REFERENCES "insumos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes_reposicion" ADD CONSTRAINT "solicitudes_reposicion_creada_por_id_fkey" FOREIGN KEY ("creada_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_solicitante_id_fkey" FOREIGN KEY ("solicitante_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_asignado_id_fkey" FOREIGN KEY ("asignado_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_comentarios" ADD CONSTRAINT "ticket_comentarios_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_comentarios" ADD CONSTRAINT "ticket_comentarios_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seguridad: la API pública de Supabase no debe leer ni escribir estas tablas.
-- La aplicación accede solo desde el servidor mediante Prisma.
ALTER TABLE "usuarios" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "auditoria" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notificaciones" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "fundos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sectores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "lotes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "trabajadores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tipos_atencion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "atenciones" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "atencion_trabajadores" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "evidencias" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "categorias_insumo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "insumos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consumos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consumo_detalles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "movimientos_stock" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "solicitudes_reposicion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "politicas_sla" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tickets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ticket_comentarios" ENABLE ROW LEVEL SECURITY;

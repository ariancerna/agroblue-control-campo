import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { conReintento, siguienteCodigo } from "@/lib/correlativos";
import { db } from "@/lib/db";
import { UNIDAD_CORTA } from "@/lib/unidades";

export class ErrorDeStock extends Error {}

type DatosConsumo = {
  atencionId: string;
  atencionCodigo: string;
  fecha: Date;
  entregadoPorId: string;
  registradoPorId: string;
  observaciones: string | null;
  clienteId: string | null;
  origen: "WEB" | "MOVIL";
  lineas: { insumoId: string; cantidad: number }[];
};

/**
 * Registra un consumo en una sola transacción: Consumo + detalles, un movimiento SALIDA por línea
 * y el descuento de stock. Si un insumo queda por debajo del mínimo, crea la solicitud de reposición
 * automática y notifica a Almacén y Administración.
 */
export async function registrarConsumo(datos: DatosConsumo) {
  return conReintento(() =>
    db.$transaction(
      async (tx) => {
        const codigo = await siguienteCodigo(tx, "consumo");
        const consumo = await tx.consumo.create({
          data: {
            codigo,
            atencionId: datos.atencionId,
            fecha: datos.fecha,
            entregadoPorId: datos.entregadoPorId,
            registradoPorId: datos.registradoPorId,
            observaciones: datos.observaciones,
            clienteId: datos.clienteId,
            origen: datos.origen,
          },
          select: { id: true, codigo: true },
        });

        const stockBajo: { id: string; nombre: string; stock: number; minimo: number; unidad: string; capacidad: number | null }[] = [];

        for (const linea of datos.lineas) {
          const cantidad = new Prisma.Decimal(linea.cantidad);

          // Descuento condicional: nunca deja el stock en negativo, aun con registros simultáneos.
          const descontado = await tx.insumo.updateMany({
            where: { id: linea.insumoId, activo: true, stockActual: { gte: cantidad } },
            data: { stockActual: { decrement: cantidad } },
          });
          const insumo = await tx.insumo.findUniqueOrThrow({
            where: { id: linea.insumoId },
            select: { id: true, nombre: true, unidad: true, stockActual: true, stockMinimo: true, capacidad: true },
          });
          if (descontado.count === 0) {
            throw new ErrorDeStock(
              `Stock insuficiente de ${insumo.nombre}: quedan ${Number(insumo.stockActual)} ${UNIDAD_CORTA[insumo.unidad]}.`,
            );
          }

          const detalle = await tx.consumoDetalle.create({
            data: { consumoId: consumo.id, insumoId: insumo.id, cantidad },
            select: { id: true },
          });
          await tx.movimientoStock.create({
            data: {
              insumoId: insumo.id,
              tipo: "SALIDA",
              cantidad,
              stockResultante: insumo.stockActual,
              referencia: datos.atencionCodigo,
              consumoDetalleId: detalle.id,
              usuarioId: datos.registradoPorId,
            },
          });

          if (insumo.stockActual.lessThan(insumo.stockMinimo)) {
            stockBajo.push({
              id: insumo.id,
              nombre: insumo.nombre,
              stock: Number(insumo.stockActual),
              minimo: Number(insumo.stockMinimo),
              unidad: UNIDAD_CORTA[insumo.unidad],
              capacidad: insumo.capacidad === null ? null : Number(insumo.capacidad),
            });
          }
        }

        if (stockBajo.length) {
          const destinatarios = await tx.usuario.findMany({
            where: { activo: true, rol: { in: ["ALMACEN", "ADMINISTRADOR"] } },
            select: { id: true },
          });
          for (const insumo of stockBajo) {
            // Una sola solicitud automática abierta por insumo.
            const abierta = await tx.solicitudReposicion.findFirst({
              where: { insumoId: insumo.id, estado: { in: ["PENDIENTE", "APROBADA"] } },
              select: { id: true },
            });
            if (!abierta) {
              const objetivo = insumo.capacidad ?? insumo.minimo * 2;
              await tx.solicitudReposicion.create({
                data: {
                  insumoId: insumo.id,
                  cantidadSugerida: new Prisma.Decimal(Math.max(objetivo - insumo.stock, insumo.minimo - insumo.stock)),
                },
              });
            }
            await tx.notificacion.createMany({
              data: destinatarios.map((u) => ({
                usuarioId: u.id,
                tipo: "STOCK_BAJO" as const,
                titulo: `Stock bajo: ${insumo.nombre}`,
                mensaje: `Quedan ${insumo.stock} ${insumo.unidad} · mínimo ${insumo.minimo} ${insumo.unidad}`,
                enlace: "/stock",
              })),
            });
          }
        }

        await tx.auditoria.create({
          data: {
            usuarioId: datos.registradoPorId,
            accion: "CREAR",
            entidad: "consumo",
            entidadId: codigo,
            detalle: {
              atencion: datos.atencionCodigo,
              lineas: datos.lineas.length,
              stockBajo: stockBajo.map((s) => s.nombre),
            },
          },
        });

        return { ...consumo, stockBajo: stockBajo.map((s) => s.nombre) };
      },
      { timeout: 20_000 },
    ),
  );
}

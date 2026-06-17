import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const reservarSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  telefono: z.string().optional(),
  correo: z.string().email("Correo inválido").optional(),
  empresa: z.string().optional(),
  fechaInicio: z.string().datetime({ offset: true }),
  fechaFin: z.string().datetime({ offset: true }),
  notas: z.string().optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const pagina = await prisma.paginaAgenda.findUnique({
    where: { slug: (await params).slug, activa: true },
    include: {
      usuario: { select: { id: true, nombre: true, avatarUrl: true } },
    },
  });

  if (!pagina) return NextResponse.json({ error: "Página de agenda no encontrada o inactiva" }, { status: 404 });

  const config = await prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } });
  const horarioInicio = config?.horarioInicio ?? 9;
  const horarioFin = config?.horarioFin ?? 18;
  const duracion = config?.duracionCita ?? 30;

  // Generate available slots for next 14 days
  const slots: { fecha: string; inicio: string; fin: string }[] = [];
  const ahora = new Date();

  for (let dia = 0; dia < 14; dia++) {
    const fecha = new Date(ahora);
    fecha.setDate(fecha.getDate() + dia);

    // Skip weekends
    const diaSemana = fecha.getDay();
    if (diaSemana === 0 || diaSemana === 6) continue;

    const diaInicio = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), horarioInicio, 0);
    const diaFin = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), horarioFin, 0);

    // Get existing appointments for this vendor on this day
    const citasExistentes = await prisma.cita.findMany({
      where: {
        vendedorId: pagina.usuarioId,
        eliminadoEn: null,
        fechaInicio: { gte: diaInicio, lt: diaFin },
      },
      select: { fechaInicio: true, fechaFin: true },
    });

    let slotStart = new Date(diaInicio);
    while (slotStart < diaFin) {
      const slotEnd = new Date(slotStart.getTime() + duracion * 60 * 1000);
      if (slotEnd > diaFin) break;

      // Skip past slots
      if (slotStart > ahora) {
        // Check overlap with existing citas
        const overlap = citasExistentes.some(
          (c) => slotStart < c.fechaFin && slotEnd > c.fechaInicio
        );

        if (!overlap) {
          slots.push({
            fecha: fecha.toISOString().split("T")[0],
            inicio: slotStart.toISOString(),
            fin: slotEnd.toISOString(),
          });
        }
      }

      slotStart = new Date(slotStart.getTime() + duracion * 60 * 1000);
    }
  }

  return NextResponse.json({
    data: {
      vendedor: pagina.usuario,
      titulo: pagina.titulo ?? `Agenda con ${pagina.usuario.nombre}`,
      duracionCita: duracion,
      slotsDisponibles: slots,
    },
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const pagina = await prisma.paginaAgenda.findUnique({
    where: { slug: (await params).slug, activa: true },
    include: { usuario: { select: { id: true, nombre: true } } },
  });

  if (!pagina) return NextResponse.json({ error: "Página de agenda no encontrada o inactiva" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = reservarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { nombre, telefono, correo, empresa, fechaInicio, fechaFin, notas } = parsed.data;
  const inicio = new Date(fechaInicio);
  const fin = new Date(fechaFin);

  if (fin <= inicio) {
    return NextResponse.json({ error: "La hora de fin debe ser posterior a la de inicio" }, { status: 400 });
  }

  // Check overlap
  const traslape = await prisma.cita.findFirst({
    where: {
      vendedorId: pagina.usuarioId,
      eliminadoEn: null,
      fechaInicio: { lt: fin },
      fechaFin: { gt: inicio },
    },
  });

  if (traslape) {
    return NextResponse.json({ error: "El horario ya no está disponible. Por favor selecciona otro." }, { status: 409 });
  }

  const resultado = await prisma.$transaction(async (tx) => {
    // Find or create client
    let cliente = null;
    if (correo) {
      cliente = await tx.cliente.findFirst({ where: { correo, eliminadoEn: null } });
    }
    if (!cliente && telefono) {
      cliente = await tx.cliente.findFirst({ where: { telefono, eliminadoEn: null } });
    }

    if (!cliente) {
      cliente = await tx.cliente.create({
        data: {
          nombre,
          telefono,
          correo,
          empresa,
          etapa: "NUEVO",
          estadoCartera: "ACTIVO",
          vendedorId: pagina.usuarioId,
          primerContacto: new Date(),
          ultimoContacto: new Date(),
          origen: "AGENDA_PUBLICA",
        },
      });
    }

    const cita = await tx.cita.create({
      data: {
        clienteId: cliente.id,
        vendedorId: pagina.usuarioId,
        titulo: `Cita con ${nombre}`,
        fechaInicio: inicio,
        fechaFin: fin,
        notas,
        estatus: "programada",
      },
    });

    await tx.historialInteraccion.create({
      data: {
        clienteId: cliente.id,
        tipo: "CITA",
        descripcion: `Cita agendada desde la agenda pública para el ${inicio.toLocaleString("es-MX")}`,
        autorNombre: "Sistema (Agenda pública)",
        metadata: JSON.stringify({ citaId: cita.id }),
      },
    });

    return { cliente, cita };
  });

  return NextResponse.json({
    data: {
      mensaje: "Cita agendada correctamente",
      cita: {
        id: resultado.cita.id,
        fechaInicio: resultado.cita.fechaInicio,
        fechaFin: resultado.cita.fechaFin,
        vendedor: pagina.usuario.nombre,
      },
    },
  }, { status: 201 });
}

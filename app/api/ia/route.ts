import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeVerCliente } from "@/lib/permisos";

const iaSchema = z.object({
  tipo: z.enum(["mensaje", "temperatura", "accion", "resumen", "objecion"]),
  clienteId: z.string().min(1, "El ID del cliente es requerido"),
});

function generarPrompt(tipo: string, cliente: Record<string, unknown>): string {
  const nombre = cliente.nombre as string;
  const empresa = cliente.empresa as string | null;
  const etapa = cliente.etapa as string;
  const temperatura = cliente.temperatura as string;
  const estadoCartera = cliente.estadoCartera as string;
  const origen = cliente.origen as string | null;
  const notas = cliente.notas as string | null;
  const historial = (cliente.historial as Array<{ tipo: string; descripcion: string; creadoEn: Date }> | null) ?? [];

  const contexto = `Cliente: ${nombre}${empresa ? ` (${empresa})` : ""}
Etapa: ${etapa}
Temperatura: ${temperatura}
Estado: ${estadoCartera}
Origen: ${origen ?? "desconocido"}
${notas ? `Notas: ${notas}` : ""}
Últimas interacciones: ${historial.slice(0, 5).map((h) => `[${h.tipo}] ${h.descripcion}`).join(" | ") || "ninguna"}`;

  switch (tipo) {
    case "mensaje":
      return `Eres un asistente de ventas experto. Basándote en este perfil de cliente, sugiere un mensaje de seguimiento personalizado y efectivo en español. El mensaje debe ser conciso (máximo 3 oraciones), profesional y generar respuesta.\n\n${contexto}\n\nEscribe solo el mensaje, sin explicaciones adicionales.`;
    case "temperatura":
      return `Eres un analista de ventas. Basándote en este perfil de cliente, explica brevemente por qué tiene temperatura ${temperatura} y qué acción concreta se debe tomar para mejorarla. Responde en español en máximo 3 oraciones.\n\n${contexto}`;
    case "accion":
      return `Eres un coach de ventas. Basándote en este perfil de cliente, sugiere la siguiente acción más efectiva que el vendedor debe tomar HOY. Sé específico y accionable. Responde en español en 1-2 oraciones.\n\n${contexto}`;
    case "resumen":
      return `Eres un asistente de ventas. Genera un resumen ejecutivo breve de este cliente para que un vendedor pueda entender el contexto rápidamente. Incluye puntos clave del estado actual y oportunidades. Responde en español en máximo 4 oraciones.\n\n${contexto}`;
    case "objecion":
      return `Eres un experto en manejo de objeciones de ventas. Basándote en el perfil de este cliente, sugiere cómo manejar posibles objeciones comunes y qué argumentos usar. Responde en español en máximo 3 oraciones.\n\n${contexto}`;
    default:
      return `Resume el estado actual de este cliente en español:\n\n${contexto}`;
  }
}

function fallbackLocal(tipo: string, cliente: Record<string, unknown>): string {
  const nombre = cliente.nombre as string;
  const etapa = cliente.etapa as string;
  const temperatura = cliente.temperatura as string;

  switch (tipo) {
    case "mensaje":
      return `Hola ${nombre}, espero que te encuentres bien. Me gustaría retomar nuestra conversación y ver cómo podemos ayudarte. ¿Tienes unos minutos esta semana?`;
    case "temperatura":
      return `El cliente tiene temperatura ${temperatura} en etapa ${etapa}. Se recomienda contactarlo con información relevante y personalizada para avanzar en el proceso de venta.`;
    case "accion":
      return `Contacta a ${nombre} hoy por teléfono o WhatsApp para dar seguimiento a su proceso en etapa ${etapa}.`;
    case "resumen":
      return `${nombre} se encuentra en etapa ${etapa} con temperatura ${temperatura}. Requiere seguimiento activo para avanzar en el embudo de ventas.`;
    case "objecion":
      return `Escucha activamente las preocupaciones del cliente, valida sus dudas y presenta casos de éxito similares. Enfócate en el valor y ROI del producto o servicio.`;
    default:
      return `Cliente en etapa ${etapa} con temperatura ${temperatura}.`;
  }
}

export async function POST(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = iaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { tipo, clienteId } = parsed.data;

  const cliente = await prisma.cliente.findUnique({
    where: { id: clienteId, eliminadoEn: null },
    include: {
      historial: {
        where: { eliminadoEn: null },
        orderBy: { fecha: "desc" },
        take: 5,
        select: { tipo: true, descripcion: true, fecha: true },
      },
    },
  });

  if (!cliente) {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  if (!(await puedeVerCliente(sesion, cliente.vendedorId))) {
    return NextResponse.json({ error: "Sin acceso a este cliente" }, { status: 403 });
  }

  const clienteData = cliente as unknown as Record<string, unknown>;
  const prompt = generarPrompt(tipo, clienteData);

  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (apiKey) {
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5",
          max_tokens: 300,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (response.ok) {
        const data = await response.json() as {
          content?: Array<{ type: string; text: string }>;
        };
        const texto = data.content?.[0]?.text ?? fallbackLocal(tipo, clienteData);
        return NextResponse.json({ data: { sugerencia: texto, fuente: "ia" } });
      }
    } catch {
      // Fall through to local fallback
    }
  }

  const sugerencia = fallbackLocal(tipo, clienteData);
  return NextResponse.json({ data: { sugerencia, fuente: "local" } });
}

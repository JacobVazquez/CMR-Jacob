import { PrismaClient, EtapaEmbudo, EstadoCartera, Temperatura, MetodoPago, EstatusBasePago, TipoArchivo } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Solo corre en base vacía
  const usuariosExistentes = await prisma.usuario.count();
  if (usuariosExistentes > 0) {
    console.log("⚠️  Base de datos con datos reales. Seed cancelado para no pisar nada.");
    return;
  }

  console.log("🌱 Sembrando datos de ejemplo...");

  // Configuración del negocio
  await prisma.configuracionNegocio.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      nombre: "C.L.A.V.E.",
      colorMarca: "#5fd08a",
      moneda: "MXN",
      simboloMoneda: "$",
      husoHorario: "America/Mexico_City",
      horarioInicio: 9,
      horarioFin: 18,
      duracionCita: 30,
      metaMensual: 30,
      mensajeWhatsApp: "Hola {nombre}, gracias por tu interés. ¿Te late si agendamos una llamada para platicarte cómo te puedo ayudar?",
      umbralEstancamiento: 7,
    },
    update: {},
  });

  // Admin
  const adminHash = await bcrypt.hash("Admin2026!", 12);
  const admin = await prisma.usuario.create({
    data: {
      nombre: "Jacob Vazquez",
      correo: "jacobino.vr@gmail.com",
      passwordHash: adminHash,
      rol: "ADMIN",
      activo: true,
      metaMensual: 30,
      paginaAgenda: {
        create: { slug: "jacob", titulo: "Agenda con Jacob Vazquez" },
      },
    },
  });

  // Vendedora de muestra
  const vendedoraHash = await bcrypt.hash("Vendedora123!", 12);
  const vendedora = await prisma.usuario.create({
    data: {
      nombre: "Ana García López",
      correo: "ana@clave.mx",
      passwordHash: vendedoraHash,
      rol: "VENDEDOR",
      activo: true,
      metaMensual: 15,
      paginaAgenda: {
        create: { slug: "ana", titulo: "Agenda con Ana García" },
      },
    },
  });

  // Etiquetas
  const etiquetas = await Promise.all([
    prisma.etiqueta.create({ data: { nombre: "VIP", color: "#f59e0b" } }),
    prisma.etiqueta.create({ data: { nombre: "Referido", color: "#8b5cf6" } }),
    prisma.etiqueta.create({ data: { nombre: "Pagó anticipo", color: "#5fd08a" } }),
    prisma.etiqueta.create({ data: { nombre: "Potencial alto", color: "#3b82f6" } }),
  ]);

  // Fechas de referencia para historial de 6 meses
  const ahora = new Date();
  const hace = (dias: number) => {
    const d = new Date(ahora);
    d.setDate(d.getDate() - dias);
    return d;
  };
  const haceHoras = (horas: number) => {
    const d = new Date(ahora);
    d.setHours(d.getHours() - horas);
    return d;
  };
  const mesAnterior = (meses: number, dia: number) => {
    const d = new Date(ahora);
    d.setMonth(d.getMonth() - meses);
    d.setDate(dia);
    return d;
  };

  // ============ CLIENTES ============

  // 1. Carlos Mendoza - ACTIVO, CALIENTE, Propuesta enviada
  const carlos = await prisma.cliente.create({
    data: {
      nombre: "Carlos Mendoza Ríos",
      telefono: "5213312345001",
      correo: "cmendoza@aceromax.mx",
      origen: "Instagram",
      utmCampaign: "instagram",
      etapa: "PROPUESTA_ENVIADA",
      estadoCartera: "ACTIVO",
      temperatura: "CALIENTE",
      objecion: "Está caro",
      productoInteres: "Programa de Confiabilidad Industrial 12 semanas",
      empresa: "AceroMax Industrial S.A.",
      empresaGiro: "Manufactura de acero",
      empresaPuesto: "Jefe de Mantenimiento",
      valorEstimado: 45000,
      proximaAccion: "Llamar para negociar precio y cerrar",
      proximaAccionFecha: hace(1), // vencida
      ultimoContacto: hace(2),
      primerContacto: hace(15),
      notas: "Muy interesado pero dice que el precio es elevado. Tiene equipo de 8 técnicos. Decisor principal.",
      vendedorId: admin.id,
      creadoEn: hace(15),
    },
  });
  await prisma.clienteEtiqueta.create({ data: { clienteId: carlos.id, etiquetaId: etiquetas[0].id } });
  await prisma.clienteEtiqueta.create({ data: { clienteId: carlos.id, etiquetaId: etiquetas[3].id } });

  await prisma.historialInteraccion.createMany({
    data: [
      { clienteId: carlos.id, tipo: "lead_nuevo", descripcion: "Lead nuevo desde Instagram", fecha: hace(15), autorNombre: "Sistema" },
      { clienteId: carlos.id, tipo: "llamada", descripcion: "Primera llamada de 20 min. Interesado en el programa completo.", fecha: hace(13), autorNombre: admin.nombre },
      { clienteId: carlos.id, tipo: "cita", descripcion: "Videollamada de demostración", fecha: hace(10), autorNombre: admin.nombre },
      { clienteId: carlos.id, tipo: "propuesta", descripcion: "Propuesta enviada por correo: $45,000 por programa de 12 semanas", fecha: hace(5), autorNombre: admin.nombre },
      { clienteId: carlos.id, tipo: "mensaje", descripcion: 'Respondió por WhatsApp: "Está un poco alto, ¿tienen algo más accesible?"', fecha: hace(2), autorNombre: admin.nombre },
    ],
  });

  // 2. Laura Rodríguez - ACTIVO, CALIENTE, Cita agendada
  const laura = await prisma.cliente.create({
    data: {
      nombre: "Laura Rodríguez Sánchez",
      telefono: "5213398765002",
      correo: "laura.rodriguez@refinerias.mx",
      origen: "Landing",
      etapa: "CITA_AGENDADA",
      estadoCartera: "ACTIVO",
      temperatura: "CALIENTE",
      objecion: "Lo voy a pensar",
      productoInteres: "Taller intensivo de mentalidad de confiabilidad",
      empresa: "Refinerías del Norte S.A.",
      empresaGiro: "Refinación de petróleo",
      empresaPuesto: "Coordinadora de Mantenimiento",
      valorEstimado: 28000,
      proximaAccion: "Confirmar asistencia a la cita de hoy",
      proximaAccionFecha: ahora,
      ultimoContacto: hace(1),
      primerContacto: hace(7),
      notas: "Llegó por la landing. Muy puntual respondiendo mensajes.",
      vendedorId: admin.id,
      creadoEn: hace(7),
    },
  });
  await prisma.clienteEtiqueta.create({ data: { clienteId: laura.id, etiquetaId: etiquetas[1].id } });

  const citaLaura = await prisma.cita.create({
    data: {
      clienteId: laura.id,
      vendedorId: admin.id,
      titulo: "Demo del programa - Laura Rodríguez",
      fechaInicio: new Date(new Date().setHours(10, 0, 0, 0)),
      fechaFin: new Date(new Date().setHours(10, 30, 0, 0)),
      estatus: "programada",
    },
  });

  // 3. Roberto Herrera - ACTIVO, TIBIO, Contactado
  const roberto = await prisma.cliente.create({
    data: {
      nombre: "Roberto Herrera Castillo",
      telefono: "5213355442003",
      correo: "r.herrera@cemex.com.mx",
      origen: "Facebook",
      utmCampaign: "facebook",
      etapa: "CONTACTADO",
      estadoCartera: "ACTIVO",
      temperatura: "TIBIO",
      objecion: "Tengo que consultarlo con mi socio",
      productoInteres: "Certificación en Mantenimiento Predictivo",
      empresa: "CEMEX Guadalajara",
      empresaGiro: "Cementera",
      empresaPuesto: "Supervisor de Planta",
      valorEstimado: 22000,
      proximaAccion: "Seguimiento: ¿ya habló con su socio?",
      proximaAccionFecha: hace(3), // vencida
      ultimoContacto: hace(5),
      primerContacto: hace(20),
      notas: "Interesado pero necesita aprobación. Tiene buen presupuesto según comentó.",
      vendedorId: vendedora.id,
      creadoEn: hace(20),
    },
  });

  // 4. María Torres - GANADO (completado el mes pasado)
  const maria = await prisma.cliente.create({
    data: {
      nombre: "María Torres Vega",
      telefono: "5213322110004",
      correo: "mtorres@industriasmex.com",
      origen: "Recomendado",
      etapa: "GANADO",
      estadoCartera: "GANADO",
      temperatura: "CALIENTE",
      objecion: null,
      productoInteres: "Programa de Confiabilidad Industrial 12 semanas",
      empresa: "Industrias Mex",
      empresaGiro: "Manufactura automotriz",
      empresaPuesto: "Gerente de Mantenimiento",
      valorEstimado: 45000,
      proximaAccion: "Post-venta: check-in semana 2",
      proximaAccionFecha: new Date(new Date().setDate(new Date().getDate() + 5)),
      ultimoContacto: hace(2),
      primerContacto: mesAnterior(2, 5),
      notas: "Excelente cliente. Pagó completo. Potencial de referidos.",
      vendedorId: admin.id,
      creadoEn: mesAnterior(2, 5),
    },
  });
  await prisma.clienteEtiqueta.create({ data: { clienteId: maria.id, etiquetaId: etiquetas[0].id } });
  await prisma.clienteEtiqueta.create({ data: { clienteId: maria.id, etiquetaId: etiquetas[2].id } });

  await prisma.pago.create({
    data: {
      clienteId: maria.id,
      vendedorId: admin.id,
      monto: 45000,
      metodo: "TRANSFERENCIA",
      estatus: "PAGADO",
      fechaPago: mesAnterior(1, 15),
      concepto: "Programa de Confiabilidad 12 semanas - pago completo",
      folio: "PAG-2026-0001",
    },
  });

  // 5. Juan Palacios - PERDIDO
  const juan = await prisma.cliente.create({
    data: {
      nombre: "Juan Palacios Moreno",
      telefono: "5213311220005",
      correo: "jpalacios@grupo-alfa.mx",
      origen: "Instagram",
      utmCampaign: "instagram",
      etapa: "PERDIDO",
      estadoCartera: "PERDIDO",
      temperatura: "FRIO",
      objecion: "Ya tengo otro proveedor",
      motivoPerdida: "Se fue con la competencia",
      productoInteres: "Taller intensivo de mentalidad de confiabilidad",
      empresa: "Grupo Alfa Industrial",
      empresaGiro: "Metal-mecánica",
      empresaPuesto: "Jefe de Ingeniería",
      valorEstimado: 18000,
      proximaAccion: "Reactivar en 3 meses",
      proximaAccionFecha: new Date(new Date().setMonth(new Date().getMonth() + 2)),
      ultimoContacto: hace(30),
      primerContacto: hace(45),
      notas: "Dijo que contrató a otra empresa. No descartar para el futuro.",
      vendedorId: admin.id,
      creadoEn: hace(45),
    },
  });

  // 6. Sandra López - ACTIVO, NUEVO (lead reciente sin contactar)
  const sandra = await prisma.cliente.create({
    data: {
      nombre: "Sandra López Fuentes",
      telefono: "5213399887006",
      correo: "sandra@biofarma.mx",
      origen: "WhatsApp",
      utmCampaign: "whatsapp",
      etapa: "NUEVO",
      estadoCartera: "ACTIVO",
      temperatura: "CALIENTE",
      objecion: null,
      productoInteres: "Programa de Confiabilidad Industrial 12 semanas",
      empresa: "BioFarma Laboratorios",
      empresaGiro: "Farmacéutica",
      empresaPuesto: "Directora de Operaciones",
      valorEstimado: 55000,
      proximaAccion: "Contactar en menos de 24 horas",
      proximaAccionFecha: haceHoras(2),
      primerContacto: haceHoras(3),
      notas: "Lead nuevo. Llegó por WhatsApp preguntando por el programa.",
      vendedorId: admin.id,
      creadoEn: haceHoras(3),
    },
  });

  // 7. Ernesto Guzmán - ACTIVO, FRIO, Contactado
  const ernesto = await prisma.cliente.create({
    data: {
      nombre: "Ernesto Guzmán Tapia",
      telefono: "5213377654007",
      correo: "e.guzman@plasticos-del-norte.mx",
      origen: "Facebook",
      utmCampaign: "facebook",
      etapa: "CONTACTADO",
      estadoCartera: "ACTIVO",
      temperatura: "FRIO",
      objecion: "Lo voy a pensar",
      productoInteres: "Taller intensivo de mentalidad de confiabilidad",
      empresa: "Plásticos del Norte",
      empresaGiro: "Industria plástica",
      empresaPuesto: "Técnico Senior de Mantenimiento",
      valorEstimado: 15000,
      proximaAccion: "Enviar caso de éxito y dar seguimiento",
      proximaAccionFecha: hace(8), // muy vencida
      ultimoContacto: hace(14),
      primerContacto: hace(30),
      notas: "Le interesa pero no hay urgencia. Hay que reactivarlo.",
      vendedorId: vendedora.id,
      creadoEn: hace(30),
    },
  });

  // 8. Patricia Núñez - ACTIVO, TIBIO, Nuevo
  const patricia = await prisma.cliente.create({
    data: {
      nombre: "Patricia Núñez Bravo",
      telefono: "5213344556008",
      correo: "p.nunez@electrosur.mx",
      origen: "Landing",
      etapa: "NUEVO",
      estadoCartera: "ACTIVO",
      temperatura: "TIBIO",
      objecion: null,
      productoInteres: "Certificación en Mantenimiento Predictivo",
      empresa: "ElectroSur S.A.",
      empresaGiro: "Distribución eléctrica",
      empresaPuesto: "Supervisora de Mantenimiento",
      valorEstimado: 22000,
      proximaAccion: "Primer contacto por WhatsApp",
      proximaAccionFecha: ahora,
      primerContacto: haceHoras(5),
      notas: "Agendó cita desde la landing hace unas horas.",
      vendedorId: admin.id,
      creadoEn: haceHoras(5),
    },
  });

  // 9. Miguel Ángel Torres (cliente con parcialidades)
  const miguel = await prisma.cliente.create({
    data: {
      nombre: "Miguel Ángel Torres Duarte",
      telefono: "5213366778009",
      correo: "ma.torres@logis-mex.mx",
      origen: "Recomendado",
      etapa: "GANADO",
      estadoCartera: "GANADO",
      temperatura: "CALIENTE",
      objecion: null,
      productoInteres: "Programa de Confiabilidad Industrial 12 semanas",
      empresa: "LogisMex",
      empresaGiro: "Logística y transporte",
      empresaPuesto: "Gerente de Flota y Mantenimiento",
      valorEstimado: 45000,
      notas: "Pagando en parcialidades. Excelente comunicación.",
      vendedorId: vendedora.id,
      creadoEn: mesAnterior(1, 10),
    },
  });
  await prisma.clienteEtiqueta.create({ data: { clienteId: miguel.id, etiquetaId: etiquetas[2].id } });

  // Parcialidades para Miguel
  await prisma.pago.create({
    data: {
      clienteId: miguel.id,
      vendedorId: vendedora.id,
      monto: 15000,
      metodo: "TRANSFERENCIA",
      estatus: "PAGADO",
      fechaPago: mesAnterior(1, 12),
      concepto: "Anticipo 33% - Programa Confiabilidad",
      folio: "PAG-2026-0002",
    },
  });
  await prisma.pago.create({
    data: {
      clienteId: miguel.id,
      vendedorId: vendedora.id,
      monto: 15000,
      metodo: "TARJETA",
      estatus: "PAGADO",
      fechaPago: mesAnterior(0, 5),
      concepto: "Segundo pago - Programa Confiabilidad",
      folio: "PAG-2026-0003",
    },
  });
  await prisma.pago.create({
    data: {
      clienteId: miguel.id,
      vendedorId: vendedora.id,
      monto: 15000,
      metodo: "MESES_SIN_INTERESES",
      estatus: "PENDIENTE",
      fechaVencimiento: new Date(new Date().setDate(new Date().getDate() + 10)),
      concepto: "Tercer pago - Programa Confiabilidad",
      folio: "PAG-2026-0004",
    },
  });

  // 10. Fernando Reyes - ARCHIVADO
  const fernando = await prisma.cliente.create({
    data: {
      nombre: "Fernando Reyes Olmedo",
      telefono: "5213388991010",
      correo: "f.reyes@trituradoras.mx",
      origen: "Facebook",
      utmCampaign: "facebook",
      etapa: "CONTACTADO",
      estadoCartera: "ARCHIVADO",
      temperatura: "FRIO",
      objecion: "No era buen momento",
      productoInteres: "Taller intensivo",
      valorEstimado: 12000,
      notas: "Archivado temporalmente, retomar en Q4 2026.",
      vendedorId: admin.id,
      creadoEn: hace(60),
    },
  });

  // 11. Gabriela Morales - ACTIVO, Propuesta
  const gabriela = await prisma.cliente.create({
    data: {
      nombre: "Gabriela Morales Castro",
      telefono: "5213300112011",
      correo: "g.morales@autopartes-mx.com",
      origen: "Agenda ana",
      etapa: "PROPUESTA_ENVIADA",
      estadoCartera: "ACTIVO",
      temperatura: "TIBIO",
      objecion: "Está caro",
      productoInteres: "Programa de Confiabilidad Industrial 12 semanas",
      empresa: "AutoPartes MX",
      empresaGiro: "Autopartes",
      empresaPuesto: "Ingeniera de Planta",
      valorEstimado: 38000,
      proximaAccion: "Enviar opciones de financiamiento",
      proximaAccionFecha: new Date(new Date().setDate(new Date().getDate() + 2)),
      ultimoContacto: hace(3),
      primerContacto: hace(12),
      vendedorId: vendedora.id,
      creadoEn: hace(12),
    },
  });
  await prisma.clienteEtiqueta.create({ data: { clienteId: gabriela.id, etiquetaId: etiquetas[3].id } });

  // Pago vencido para Carlos
  await prisma.pago.create({
    data: {
      clienteId: carlos.id,
      vendedorId: admin.id,
      monto: 10000,
      metodo: "LIGA_PAGO",
      estatus: "VENCIDO",
      fechaVencimiento: hace(3),
      concepto: "Anticipo para separar lugar",
      folio: "PAG-2026-0005",
    },
  });

  // ============ HISTORIAL DE 6 MESES (para gráficas) ============
  // Clientes ganados en meses anteriores con pagos
  const clientesHistoricos = [
    { mes: 5, nombre: "Arturo Blanco", monto: 28000, folio: "PAG-2025-0010" },
    { mes: 5, nombre: "Claudia Reyes", monto: 22000, folio: "PAG-2025-0011" },
    { mes: 4, nombre: "Héctor Salas", monto: 45000, folio: "PAG-2025-0012" },
    { mes: 4, nombre: "Iris Cortés", monto: 18000, folio: "PAG-2025-0013" },
    { mes: 3, nombre: "Luis Peña", monto: 38000, folio: "PAG-2025-0014" },
    { mes: 3, nombre: "Norma Valdez", monto: 22000, folio: "PAG-2025-0015" },
    { mes: 3, nombre: "Óscar Rueda", monto: 28000, folio: "PAG-2025-0016" },
    { mes: 2, nombre: "Pilar Gutiérrez", monto: 18000, folio: "PAG-2025-0017" },
    { mes: 2, nombre: "Raúl Medina", monto: 45000, folio: "PAG-2025-0018" },
    { mes: 1, nombre: "Sofía Campos", monto: 28000, folio: "PAG-2025-0019" },
    { mes: 1, nombre: "Tomás Espinoza", monto: 38000, folio: "PAG-2025-0020" },
  ];

  for (const ch of clientesHistoricos) {
    const c = await prisma.cliente.create({
      data: {
        nombre: ch.nombre,
        telefono: `521330000${Math.floor(Math.random() * 9000) + 1000}`,
        etapa: "GANADO",
        estadoCartera: "GANADO",
        temperatura: "CALIENTE",
        valorEstimado: ch.monto,
        productoInteres: "Programa de Confiabilidad Industrial",
        vendedorId: Math.random() > 0.5 ? admin.id : vendedora.id,
        creadoEn: mesAnterior(ch.mes, Math.floor(Math.random() * 20) + 1),
      },
    });
    await prisma.pago.create({
      data: {
        clienteId: c.id,
        monto: ch.monto,
        metodo: "TRANSFERENCIA",
        estatus: "PAGADO",
        fechaPago: mesAnterior(ch.mes, Math.floor(Math.random() * 20) + 1),
        concepto: "Pago completo",
        folio: ch.folio,
      },
    });
  }

  // ============ PLANTILLAS DEL SISTEMA ============
  await prisma.plantilla.createMany({
    data: [
      {
        nombre: "Primer contacto (caliente)",
        tipo: "whatsapp",
        etapa: "NUEVO",
        contenido: "Hola {nombre}, gracias por tu interés en C.L.A.V.E. 🎯 Vi que te interesa transformar la forma en que tu equipo de mantenimiento trabaja. ¿Te late si agendamos una llamada rápida de 30 minutos esta semana para platicar cómo podemos ayudarte? Yo me adapto a tu horario.",
        esSistema: true,
      },
      {
        nombre: "Vencer objeción: Está caro",
        tipo: "whatsapp",
        objecion: "Está caro",
        contenido: "Hola {nombre}, entiendo perfectamente que el presupuesto es importante. Lo que me dices me hace pensar en algo: ¿cuánto le cuesta a {empresa} un paro no planeado de producción? 💡 Nuestros clientes como {empresa} recuperan la inversión en los primeros 2 meses simplemente por reducir paros. ¿Tienes 15 minutos para que te muestre los números?",
        esSistema: true,
      },
      {
        nombre: "Vencer objeción: Lo voy a pensar",
        tipo: "whatsapp",
        objecion: "Lo voy a pensar",
        contenido: "Hola {nombre} 👋 Con mucho gusto. Para que tu decisión sea más fácil, ¿qué es lo que más te genera duda? ¿El precio, el tiempo, los resultados? Cuéntame y juntos lo resolvemos. Solo déjame decirte que el grupo que empieza este mes cierra el {fecha_limite}, y quiero asegurarme de que tengas tu lugar.",
        esSistema: true,
      },
      {
        nombre: "Vencer objeción: Tengo que consultarlo",
        tipo: "whatsapp",
        objecion: "Tengo que consultarlo con mi pareja/socio",
        contenido: "Hola {nombre}, claro que sí, me parece muy bien que lo platiques. ¿Qué te parece si preparamos una presentación breve (10 minutos) para tu socio/pareja donde explico el retorno de inversión con números concretos? Así tienen toda la info para decidir juntos. ¿Cuándo podrían los dos conectarse?",
        esSistema: true,
      },
      {
        nombre: "Vencer objeción: Ya tengo proveedor",
        tipo: "whatsapp",
        objecion: "Ya tengo otro proveedor",
        contenido: "Hola {nombre}, me alegra que ya tengas un programa de mantenimiento. La pregunta es: ¿tu equipo ya pasó de 'apagar fuegos' a ser responsable de la confiabilidad? 🔧 Eso es exactamente lo que nosotros hacemos diferente. ¿Me das 20 minutos para mostrarte la diferencia con casos reales de empresas como {empresa}?",
        esSistema: true,
      },
      {
        nombre: "Confirmación de cita",
        tipo: "whatsapp",
        etapa: "CITA_AGENDADA",
        contenido: "Hola {nombre} ✅ Te confirmo nuestra llamada para mañana. Nos vemos puntual para que aprovechemos el tiempo al máximo. Si necesitas cambiar el horario, avísame hoy. ¡Nos vemos pronto!",
        esSistema: true,
      },
      {
        nombre: "Recuperar pago vencido",
        tipo: "whatsapp",
        contenido: "Hola {nombre}, quería checarte que el pago de {valor} que habíamos acordado venció el {fecha_vencimiento}. 💳 ¿Todo bien? Si tuviste algún imprevisto, con gusto buscamos una solución. Cuéntame cómo podemos ayudarte.",
        esSistema: true,
      },
      {
        nombre: "Cerrar con urgencia",
        tipo: "whatsapp",
        etapa: "PROPUESTA_ENVIADA",
        contenido: "Hola {nombre} 🎯 Solo paso a avisarte que el precio actual del programa cierra el viernes. Después de esa fecha sube un 15%. Ya tenemos 2 lugares apartados para este grupo. ¿Lo cerramos hoy? Con una señal de $3,000 separo tu lugar ahora mismo.",
        esSistema: true,
      },
      {
        nombre: "Pedir referidos (post-venta)",
        tipo: "whatsapp",
        etapa: "GANADO",
        contenido: "Hola {nombre}, ¿cómo vas con el programa? 🌟 Me da mucho gusto saber que ya estás viendo cambios en tu equipo. Tengo una pregunta: ¿conoces a alguien más en la industria que se beneficiaría de esto? Si nos refieres y se inscriben, te damos un mes extra de asesoría sin costo. ¿A quién se te viene a la mente?",
        esSistema: true,
      },
      {
        nombre: "Reactivar cliente frío",
        tipo: "whatsapp",
        contenido: "Hola {nombre}, ¿cómo has estado? Soy {vendedor} de C.L.A.V.E. Hace tiempo platicamos sobre el programa de confiabilidad. Estamos a punto de abrir un nuevo grupo y pensé en ti. ¿La situación de tu empresa ha cambiado desde la última vez? Me encantaría ponerte al día.",
        esSistema: true,
      },
    ],
  });

  // Recordatorio de muestra
  await prisma.recordatorio.create({
    data: {
      usuarioId: admin.id,
      clienteId: carlos.id,
      titulo: "Llamar a Carlos para negociar",
      descripcion: "Tiene la propuesta desde hace 5 días. Está caliente pero dice que está caro.",
      fecha: ahora,
    },
  });

  console.log("✅ Seed completado exitosamente.");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("👤 Admin: jacobino.vr@gmail.com / Admin2026!");
  console.log("👤 Vendedora: ana@clave.mx / Vendedora123!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main()
  .catch((e) => {
    console.error("❌ Error en seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

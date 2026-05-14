import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hash } from "bcryptjs";

export async function POST() {
  try {
    // Clean existing data
    await db.favorite.deleteMany();
    await db.alert.deleteMany();
    await db.energyReading.deleteMany();
    await db.event.deleteMany();
    await db.schedule.deleteMany();
    await db.networkDevice.deleteMany();
    await db.dashboardStats.deleteMany();
    await db.userSetting.deleteMany();
    await db.device.deleteMany();
    await db.room.deleteMany();
    await db.house.deleteMany();
    await db.user.deleteMany();

    // Create user
    const hashedPassword = await hash("demo123", 10);
    const user = await db.user.create({
      data: {
        email: "demo@plugintelligence.com",
        password: hashedPassword,
        name: "Usuario Demo",
        settings: { create: {} },
      },
    });

    // ═══════════════════════════════════════
    // HOUSE 1: Casa Principal
    // ═══════════════════════════════════════
    const casa1 = await db.house.create({ data: { name: "Casa Principal", icon: "🏠", address: "Av. Principal 123" } });

    const cocina = await db.room.create({ data: { name: "Cocina", icon: "🍳", safe: 2, warn: 0, danger: 0, houseId: casa1.id } });
    const salon = await db.room.create({ data: { name: "Salón", icon: "🛋️", safe: 3, warn: 1, danger: 0, houseId: casa1.id } });
    const garaje = await db.room.create({ data: { name: "Garaje", icon: "🚗", safe: 0, warn: 0, danger: 2, houseId: casa1.id } });
    const dormitorio = await db.room.create({ data: { name: "Dormitorio", icon: "🛏️", safe: 2, warn: 0, danger: 0, houseId: casa1.id } });
    const bano = await db.room.create({ data: { name: "Baño", icon: "🚿", safe: 0, warn: 1, danger: 0, houseId: casa1.id } });

    const d1 = await db.device.create({ data: { type: "outlet", name: "Enchufe Cocina", location: "Cocina · Tipo F", status: "safe", icon: "⚡", voltage: 220, stability: 98, lastSeen: "Hace 2 min", roomId: cocina.id, isOn: true } });
    const d2 = await db.device.create({ data: { type: "outlet", name: "Enchufe Salón", location: "Salón · Tipo F", status: "warning", icon: "⚡", voltage: 235, stability: 75, lastSeen: "Hace 5 min", roomId: salon.id, isFavorite: true, isOn: true } });
    const d3 = await db.device.create({ data: { type: "outlet", name: "Enchufe Garaje", location: "Garaje · Tipo 1", status: "danger", icon: "⚡", voltage: 239, stability: 45, lastSeen: "Hace 1 min", roomId: garaje.id, isOn: true } });
    const d4 = await db.device.create({ data: { type: "light", name: "Luz Salón Principal", location: "Salón · LED", status: "safe", icon: "💡", voltage: 220, stability: 95, lastSeen: "Hace 3 min", roomId: salon.id, isFavorite: true, isOn: true } });
    const d5 = await db.device.create({ data: { type: "light", name: "Luz Cocina", location: "Cocina · LED", status: "safe", icon: "💡", voltage: 220, stability: 97, lastSeen: "Hace 1 min", roomId: cocina.id, isOn: true } });
    const d6 = await db.device.create({ data: { type: "light", name: "Luz Dormitorio", location: "Dormitorio · LED", status: "safe", icon: "💡", voltage: 220, stability: 96, lastSeen: "Hace 4 min", roomId: dormitorio.id, isOn: false } });
    const d7 = await db.device.create({ data: { type: "cable", name: "Cable Ext. Garaje", location: "Garaje · Industrial", status: "danger", icon: "🔌", voltage: 238, stability: 45, lastSeen: "Hace 1 min", roomId: garaje.id, isOn: true } });
    const d8 = await db.device.create({ data: { type: "cable", name: "Cable HDMI TV", location: "Salón · HDMI 2.1", status: "safe", icon: "🔌", voltage: 0, stability: 100, lastSeen: "Hace 20 min", roomId: salon.id, isOn: true } });
    const d9 = await db.device.create({ data: { type: "switch", name: "Interruptor Principal", location: "Entrada · Smart", status: "safe", icon: "🔘", voltage: 220, stability: 99, lastSeen: "Hace 4 min", isFavorite: true, isOn: true } });
    const d10 = await db.device.create({ data: { type: "sensor", name: "Sensor Humo Cocina", location: "Cocina · Humo", status: "safe", icon: "📡", voltage: 3, stability: 98, lastSeen: "Hace 6 min", roomId: cocina.id, isOn: true } });
    const d11 = await db.device.create({ data: { type: "sensor", name: "Sensor Movimiento", location: "Pasillo · PIR", status: "warning", icon: "📡", voltage: 2.8, stability: 75, lastSeen: "Hace 12 min", isOn: true } });
    const d12 = await db.device.create({ data: { type: "thermostat", name: "Termostato Principal", location: "Salón", status: "safe", icon: "🌡️", voltage: 24, stability: 99, lastSeen: "Hace 8 min", roomId: salon.id, isFavorite: true, isOn: true } });
    const d13 = await db.device.create({ data: { type: "light", name: "Luz Baño", location: "Baño · LED", status: "warning", icon: "💡", voltage: 222, stability: 80, lastSeen: "Hace 7 min", roomId: bano.id, isOn: true } });
    const d14 = await db.device.create({ data: { type: "outlet", name: "Enchufe Baño", location: "Baño · IP44", status: "warning", icon: "⚡", voltage: 221, stability: 78, lastSeen: "Hace 9 min", roomId: bano.id, isOn: true } });
    const d15 = await db.device.create({ data: { type: "light", name: "Luz Garaje", location: "Garaje · LED", status: "safe", icon: "💡", voltage: 220, stability: 94, lastSeen: "Hace 5 min", roomId: garaje.id, isOn: false } });
    const d16 = await db.device.create({ data: { type: "cable", name: "Cable Carga EV", location: "Garaje", status: "safe", icon: "🔌", voltage: 220, stability: 98, lastSeen: "Hace 7 min", roomId: garaje.id, isFavorite: true, isOn: true } });
    const d17 = await db.device.create({ data: { type: "outlet", name: "Enchufe Dormitorio", location: "Dormitorio · Tipo F", status: "safe", icon: "⚡", voltage: 219, stability: 97, lastSeen: "Hace 3 min", roomId: dormitorio.id, isOn: true } });
    const d18 = await db.device.create({ data: { type: "light", name: "Luz Techo Salón", location: "Salón · LED RGB", status: "safe", icon: "💡", voltage: 220, stability: 99, lastSeen: "Hace 2 min", roomId: salon.id, isOn: true } });

    // ═══════════════════════════════════════
    // HOUSE 2: Oficina
    // ═══════════════════════════════════════
    const casa2 = await db.house.create({ data: { name: "Oficina", icon: "🏢", address: "Calle Comercio 456" } });

    const oficina_main = await db.room.create({ data: { name: "Oficina Principal", icon: "💻", safe: 3, warn: 0, danger: 0, houseId: casa2.id } });
    const sala_reuniones = await db.room.create({ data: { name: "Sala de Reuniones", icon: "📋", safe: 2, warn: 1, danger: 0, houseId: casa2.id } });
    const cocina_of = await db.room.create({ data: { name: "Cocina Office", icon: "☕", safe: 1, warn: 0, danger: 0, houseId: casa2.id } });
    const server_room = await db.room.create({ data: { name: "Sala de Servidores", icon: "🖥️", safe: 1, warn: 0, danger: 1, houseId: casa2.id } });

    const d19 = await db.device.create({ data: { type: "outlet", name: "Enchufe Escritorio 1", location: "Oficina · Tipo F", status: "safe", icon: "⚡", voltage: 220, stability: 97, lastSeen: "Hace 2 min", roomId: oficina_main.id, isOn: true } });
    const d20 = await db.device.create({ data: { type: "outlet", name: "Enchufe Escritorio 2", location: "Oficina · Tipo F", status: "safe", icon: "⚡", voltage: 221, stability: 96, lastSeen: "Hace 3 min", roomId: oficina_main.id, isOn: true } });
    const d21 = await db.device.create({ data: { type: "light", name: "Luz Oficina Principal", location: "Oficina · LED Panel", status: "safe", icon: "💡", voltage: 220, stability: 98, lastSeen: "Hace 1 min", roomId: oficina_main.id, isOn: true } });
    const d22 = await db.device.create({ data: { type: "cable", name: "Cable Ethernet Principal", location: "Oficina · Cat6", status: "safe", icon: "🔌", voltage: 0, stability: 100, lastSeen: "Hace 10 min", roomId: oficina_main.id, isOn: true } });
    const d23 = await db.device.create({ data: { type: "sensor", name: "Sensor Presencia", location: "Oficina · PIR", status: "safe", icon: "📡", voltage: 3, stability: 99, lastSeen: "Hace 5 min", roomId: oficina_main.id, isOn: true } });
    const d24 = await db.device.create({ data: { type: "thermostat", name: "Aire Acondicionado", location: "Oficina · Split", status: "safe", icon: "🌡️", voltage: 220, stability: 97, lastSeen: "Hace 4 min", roomId: oficina_main.id, isOn: true } });
    const d25 = await db.device.create({ data: { type: "light", name: "Proyector", location: "Sala Reuniones · HDMI", status: "warning", icon: "💡", voltage: 220, stability: 82, lastSeen: "Hace 8 min", roomId: sala_reuniones.id, isOn: false } });
    const d26 = await db.device.create({ data: { type: "outlet", name: "Enchufe Mesa Reuniones", location: "Sala Reuniones · Tipo F", status: "safe", icon: "⚡", voltage: 220, stability: 95, lastSeen: "Hace 6 min", roomId: sala_reuniones.id, isOn: true } });
    const d27 = await db.device.create({ data: { type: "light", name: "Luz Sala Reuniones", location: "Sala Reuniones · LED", status: "safe", icon: "💡", voltage: 220, stability: 98, lastSeen: "Hace 2 min", roomId: sala_reuniones.id, isOn: true } });
    const d28 = await db.device.create({ data: { type: "outlet", name: "Enchufe Cafetera", location: "Cocina Office", status: "safe", icon: "⚡", voltage: 220, stability: 97, lastSeen: "Hace 15 min", roomId: cocina_of.id, isOn: false } });
    const d29 = await db.device.create({ data: { type: "light", name: "Luz Cocina Office", location: "Cocina Office · LED", status: "safe", icon: "💡", voltage: 220, stability: 96, lastSeen: "Hace 7 min", roomId: cocina_of.id, isOn: true } });
    const d30 = await db.device.create({ data: { type: "switch", name: "Interruptor Servidores", location: "Sala Servidores · UPS", status: "safe", icon: "🔘", voltage: 220, stability: 99, lastSeen: "Hace 1 min", roomId: server_room.id, isOn: true } });
    const d31 = await db.device.create({ data: { type: "sensor", name: "Sensor Temperatura Server", location: "Sala Servidores", status: "danger", icon: "📡", voltage: 3.1, stability: 40, lastSeen: "Hace 30 seg", roomId: server_room.id, isOn: true } });
    const d32 = await db.device.create({ data: { type: "outlet", name: "UPS Principal", location: "Sala Servidores · 3000W", status: "safe", icon: "⚡", voltage: 220, stability: 98, lastSeen: "Hace 1 min", roomId: server_room.id, isOn: true } });

    // ═══════════════════════════════════════
    // HOUSE 3: Casa de Playa
    // ═══════════════════════════════════════
    const casa3 = await db.house.create({ data: { name: "Casa de Playa", icon: "🏖️", address: "Rambla Costanera 789" } });

    const living_playa = await db.room.create({ data: { name: "Living", icon: "🛋️", safe: 2, warn: 0, danger: 0, houseId: casa3.id } });
    const terraza = await db.room.create({ data: { name: "Terraza", icon: "☀️", safe: 1, warn: 1, danger: 0, houseId: casa3.id } });
    const cocina_playa = await db.room.create({ data: { name: "Cocina", icon: "🍳", safe: 1, warn: 0, danger: 0, houseId: casa3.id } });
    const dormitorio_playa = await db.room.create({ data: { name: "Dormitorio", icon: "🛏️", safe: 1, warn: 0, danger: 0, houseId: casa3.id } });
    const bodega = await db.room.create({ data: { name: "Bodega", icon: "📦", safe: 0, warn: 1, danger: 0, houseId: casa3.id } });

    const d33 = await db.device.create({ data: { type: "outlet", name: "Enchufe Living", location: "Living · Tipo F", status: "safe", icon: "⚡", voltage: 218, stability: 96, lastSeen: "Hace 10 min", roomId: living_playa.id, isOn: true } });
    const d34 = await db.device.create({ data: { type: "light", name: "Luz Living", location: "Living · LED Cálida", status: "safe", icon: "💡", voltage: 218, stability: 97, lastSeen: "Hace 5 min", roomId: living_playa.id, isOn: true } });
    const d35 = await db.device.create({ data: { type: "thermostat", name: "Aire Living", location: "Living · Split Inverter", status: "safe", icon: "🌡️", voltage: 218, stability: 95, lastSeen: "Hace 8 min", roomId: living_playa.id, isOn: false } });
    const d36 = await db.device.create({ data: { type: "light", name: "Luz Terraza", location: "Terraza · Exterior LED", status: "warning", icon: "💡", voltage: 215, stability: 78, lastSeen: "Hace 20 min", roomId: terraza.id, isOn: true } });
    const d37 = await db.device.create({ data: { type: "outlet", name: "Enchufe Terraza", location: "Terraza · IP65", status: "safe", icon: "⚡", voltage: 216, stability: 94, lastSeen: "Hace 15 min", roomId: terraza.id, isOn: false } });
    const d38 = await db.device.create({ data: { type: "light", name: "Luces Jardín Playa", location: "Terraza · Solar LED", status: "warning", icon: "💡", voltage: 0, stability: 70, lastSeen: "Hace 1 hora", roomId: terraza.id, isOn: true } });
    const d39 = await db.device.create({ data: { type: "outlet", name: "Enchufe Cocina Playa", location: "Cocina · Tipo F", status: "safe", icon: "⚡", voltage: 219, stability: 96, lastSeen: "Hace 12 min", roomId: cocina_playa.id, isOn: true } });
    const d40 = await db.device.create({ data: { type: "light", name: "Luz Cocina Playa", location: "Cocina · LED", status: "safe", icon: "💡", voltage: 219, stability: 97, lastSeen: "Hace 6 min", roomId: cocina_playa.id, isOn: true } });
    const d41 = await db.device.create({ data: { type: "sensor", name: "Sensor Puerta Playa", location: "Entrada · Magnético", status: "safe", icon: "📡", voltage: 3, stability: 98, lastSeen: "Hace 3 min", roomId: dormitorio_playa.id, isOn: true } });
    const d42 = await db.device.create({ data: { type: "light", name: "Luz Dormitorio Playa", location: "Dormitorio · LED", status: "safe", icon: "💡", voltage: 218, stability: 96, lastSeen: "Hace 7 min", roomId: dormitorio_playa.id, isOn: false } });
    const d43 = await db.device.create({ data: { type: "cable", name: "Extensión Bodega", location: "Bodega · 10m", status: "warning", icon: "🔌", voltage: 217, stability: 75, lastSeen: "Hace 30 min", roomId: bodega.id, isOn: true } });
    const d44 = await db.device.create({ data: { type: "outlet", name: "Enchufe Bodega", location: "Bodega · Tipo F", status: "warning", icon: "⚡", voltage: 217, stability: 72, lastSeen: "Hace 25 min", roomId: bodega.id, isOn: true } });

    // Create favorites
    await db.favorite.createMany({
      data: [
        { userId: user.id, deviceId: d2.id },
        { userId: user.id, deviceId: d4.id },
        { userId: user.id, deviceId: d9.id },
        { userId: user.id, deviceId: d12.id },
        { userId: user.id, deviceId: d16.id },
        { userId: user.id, deviceId: d24.id },
      ],
    });

    // Create alerts
    await db.alert.createMany({
      data: [
        { level: "danger", icon: "⚠️", title: "Enchufe Garaje", message: "Voltaje peligroso detectado (239V)", time: "Hace 1 min", deviceId: d3.id },
        { level: "danger", icon: "⚠️", title: "Cable Extensión Garaje", message: "Sobrecarga detectada en cable de extensión", time: "Hace 30 seg", deviceId: d7.id },
        { level: "warning", icon: "△", title: "Enchufe Baño", message: "Humedad detectada cerca del enchufe", time: "Hace 15 min", deviceId: d14.id },
        { level: "warning", icon: "△", title: "Enchufe Salón", message: "Estabilidad reducida detectada", time: "Hace 1 hora", deviceId: d2.id },
        { level: "warning", icon: "△", title: "Sensor Movimiento Pasillo", message: "Batería baja (25%) — Reemplazar pronto", time: "Hace 1 día", deviceId: d11.id },
        { level: "danger", icon: "⚠️", title: "Sensor Temp. Servidor", message: "Temperatura alta: 42°C (máx: 35°C)", time: "Hace 30 seg", deviceId: d31.id },
        { level: "warning", icon: "△", title: "Proyector Reuniones", message: "Estabilidad del voltaje baja (82%)", time: "Hace 8 min", deviceId: d25.id },
      ],
    });

    // Create energy readings
    await db.energyReading.createMany({
      data: [
        { period: "today", kwh: 4.2, cost: "$0.64", peakHour: "14:00", avgPower: 220 },
        { period: "week", kwh: 28.5, cost: "$4.35", peakHour: "Martes", avgPower: 195 },
        { period: "month", kwh: 112.3, cost: "$17.15", peakHour: "Semana 2", avgPower: 200 },
      ],
    });

    // Create events
    await db.event.createMany({
      data: [
        { type: "danger", title: "Sobrecarga — Cable Ext. Garaje", subtitle: "Corriente excedida: 16A (límite 10A)", time: "14:32", day: "Hoy" },
        { type: "danger", title: "Voltaje peligroso — Enchufe Garaje", subtitle: "239V detectado (umbral: 235V)", time: "14:01", day: "Hoy" },
        { type: "danger", title: "Temp. alta — Sala Servidores", subtitle: "42°C detectado (máx: 35°C)", time: "13:45", day: "Hoy" },
        { type: "warn", title: "Estabilidad baja — Enchufe Salón", subtitle: "Estabilidad: 75% (mín: 80%)", time: "12:15", day: "Hoy" },
        { type: "info", title: "Escaneo completado", subtitle: "44 dispositivos encontrados en 3 casas", time: "09:00", day: "Hoy" },
        { type: "warn", title: "Humedad — Enchufe Baño", subtitle: "Sensor de humedad activado", time: "20:44", day: "Ayer" },
        { type: "info", title: "Dispositivo añadido", subtitle: "Cable Carga EV registrado", time: "11:20", day: "Ayer" },
        { type: "success", title: "Alerta resuelta — Luz Jardín", subtitle: "Voltaje normalizado", time: "08:05", day: "Ayer" },
        { type: "info", title: "Oficina agregada", subtitle: "Casa Oficina registrada al sistema", time: "10:30", day: "Ayer" },
        { type: "danger", title: "Pico de voltaje — Enchufe Salón", subtitle: "Pico de 242V durante 3 segundos", time: "22:10", day: "Hace 2 días" },
        { type: "info", title: "App actualizada a v2.1.0", subtitle: "Nuevas funciones disponibles", time: "10:00", day: "Hace 2 días" },
      ],
    });

    // Create schedules
    await db.schedule.createMany({
      data: [
        { icon: "💡", name: "Luces jardín — apagar", time: "23:00", days: "LMXJVS", enabled: true },
        { icon: "🔍", name: "Escaneo matutino", time: "07:00", days: "LMXJV", enabled: true },
        { icon: "⚡", name: "Modo ahorro nocturno", time: "00:00–06:00", days: "LMXJVS", enabled: false },
        { icon: "📊", name: "Informe semanal", time: "Dom 09:00", days: "D", enabled: true },
        { icon: "🏢", name: "Apagar oficina", time: "20:00", days: "LV", enabled: true },
        { icon: "🏖️", name: "Revisar casa playa", time: "Sáb 10:00", days: "S", enabled: false },
      ],
    });

    // Create network devices
    await db.networkDevice.createMany({
      data: [
        { name: "⚡ Enchufe Cocina", ip: "192.168.1.21", status: "Conectado", signal: 4 },
        { name: "🌡️ Termostato Principal", ip: "192.168.1.22", status: "Conectado", signal: 3 },
        { name: "🔌 Cable Ext. Garaje", ip: "192.168.1.35", status: "Señal débil", signal: 2 },
        { name: "📡 Sensor Movimiento", ip: "192.168.1.40", status: "Conectado", signal: 4 },
        { name: "💡 Luz Exterior Terraza", ip: "192.168.1.44", status: "Intermitente", signal: 1 },
        { name: "🖥️ UPS Servidores", ip: "192.168.2.10", status: "Conectado", signal: 4 },
        { name: "📡 Sensor Temp. Server", ip: "192.168.2.11", status: "Conectado", signal: 3 },
      ],
    });

    // Create dashboard stats
    await db.dashboardStats.create({
      data: { safe: 28, warn: 10, danger: 4 },
    });

    return NextResponse.json({
      success: true,
      message: "Base de datos inicializada correctamente",
      user: { id: user.id, email: user.email, name: user.name },
      stats: { devices: 44, alerts: 7, rooms: 14, houses: 3, schedules: 6, networkDevices: 7, events: 11 },
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Error al inicializar base de datos" }, { status: 500 });
  }
}

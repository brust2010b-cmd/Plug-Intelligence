import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const rooms = await db.room.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        devices: {
          select: { id: true, status: true },
        },
      },
    });

    const roomsWithCounts = rooms.map(room => {
      const devCount = room.devices.length;
      const safeCount = room.devices.filter(d => d.status === "safe").length;
      const warnCount = room.devices.filter(d => d.status === "warning").length;
      const dangerCount = room.devices.filter(d => d.status === "danger").length;
      return {
        id: room.id,
        name: room.name,
        icon: room.icon,
        count: devCount,
        safe: safeCount,
        warn: warnCount,
        danger: dangerCount,
      };
    });

    return NextResponse.json(roomsWithCounts);
  } catch (error) {
    console.error("Rooms fetch error:", error);
    return NextResponse.json({ error: "Error al obtener habitaciones" }, { status: 500 });
  }
}

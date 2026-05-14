import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const houses = await db.house.findMany({
      include: {
        rooms: {
          include: {
            devices: { select: { id: true, type: true, name: true, icon: true, status: true, isOn: true, voltage: true, stability: true, lastSeen: true, location: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const formatted = houses.map((house) => {
      const totalDevices = house.rooms.reduce((acc, r) => acc + r.devices.length, 0);
      const safe = house.rooms.reduce((acc, r) => acc + r.devices.filter((d) => d.status === "safe").length, 0);
      const warn = house.rooms.reduce((acc, r) => acc + r.devices.filter((d) => d.status === "warning").length, 0);
      const danger = house.rooms.reduce((acc, r) => acc + r.devices.filter((d) => d.status === "danger").length, 0);

      const roomsFormatted = house.rooms.map((r) => ({
        id: r.id,
        icon: r.icon,
        name: r.name,
        count: r.devices.length,
        safe: r.devices.filter((d) => d.status === "safe").length,
        warn: r.devices.filter((d) => d.status === "warning").length,
        danger: r.devices.filter((d) => d.status === "danger").length,
        devices: r.devices.map((d) => ({
          id: d.id,
          type: d.type,
          name: d.name,
          icon: d.icon,
          status: d.status,
          isOn: d.isOn,
          volt: d.voltage,
          stab: d.stability,
          lastseen: d.lastSeen,
          loc: d.location,
        })),
      }));

      return {
        id: house.id,
        name: house.name,
        icon: house.icon,
        address: house.address,
        count: totalDevices,
        safe,
        warn,
        danger,
        rooms: roomsFormatted,
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Error fetching houses:", error);
    return NextResponse.json([], { status: 200 });
  }
}

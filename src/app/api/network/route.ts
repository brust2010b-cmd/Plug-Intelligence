import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const devices = await db.networkDevice.findMany({
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(devices);
  } catch (error) {
    console.error("Network fetch error:", error);
    return NextResponse.json({ error: "Error al obtener red" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const device = await db.networkDevice.create({ data: body });
    return NextResponse.json(device, { status: 201 });
  } catch (error) {
    console.error("Network create error:", error);
    return NextResponse.json({ error: "Error al crear dispositivo de red" }, { status: 500 });
  }
}

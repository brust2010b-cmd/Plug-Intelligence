import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const readings = await db.energyReading.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(readings);
  } catch (error) {
    console.error("Energy fetch error:", error);
    return NextResponse.json({ error: "Error al obtener datos energéticos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const reading = await db.energyReading.create({ data: body });
    return NextResponse.json(reading, { status: 201 });
  } catch (error) {
    console.error("Energy create error:", error);
    return NextResponse.json({ error: "Error al crear lectura" }, { status: 500 });
  }
}

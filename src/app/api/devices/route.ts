import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const devices = await db.device.findMany({
      orderBy: { createdAt: "asc" },
      include: { room: true },
    });
    return NextResponse.json(devices);
  } catch (error) {
    console.error("Devices fetch error:", error);
    return NextResponse.json({ error: "Error al obtener dispositivos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const device = await db.device.create({
      data: body,
    });
    return NextResponse.json(device, { status: 201 });
  } catch (error) {
    console.error("Device create error:", error);
    return NextResponse.json({ error: "Error al crear dispositivo" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { id, ...data } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }
    const device = await db.device.update({
      where: { id },
      data,
    });
    return NextResponse.json(device);
  } catch (error) {
    console.error("Device update error:", error);
    return NextResponse.json({ error: "Error al actualizar dispositivo" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }
    await db.device.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Device delete error:", error);
    return NextResponse.json({ error: "Error al eliminar dispositivo" }, { status: 500 });
  }
}

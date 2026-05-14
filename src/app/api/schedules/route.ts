import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const schedules = await db.schedule.findMany({
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(schedules);
  } catch (error) {
    console.error("Schedules fetch error:", error);
    return NextResponse.json({ error: "Error al obtener horarios" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const schedule = await db.schedule.create({ data: body });
    return NextResponse.json(schedule, { status: 201 });
  } catch (error) {
    console.error("Schedule create error:", error);
    return NextResponse.json({ error: "Error al crear horario" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { id, ...data } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }
    const schedule = await db.schedule.update({ where: { id }, data });
    return NextResponse.json(schedule);
  } catch (error) {
    console.error("Schedule update error:", error);
    return NextResponse.json({ error: "Error al actualizar horario" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }
    await db.schedule.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Schedule delete error:", error);
    return NextResponse.json({ error: "Error al eliminar horario" }, { status: 500 });
  }
}

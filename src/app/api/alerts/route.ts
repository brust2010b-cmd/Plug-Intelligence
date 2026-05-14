import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const alerts = await db.alert.findMany({
      where: { dismissed: false },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(alerts);
  } catch (error) {
    console.error("Alerts fetch error:", error);
    return NextResponse.json({ error: "Error al obtener alertas" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const alert = await db.alert.create({ data: body });
    return NextResponse.json(alert, { status: 201 });
  } catch (error) {
    console.error("Alert create error:", error);
    return NextResponse.json({ error: "Error al crear alerta" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { id, ...data } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }
    const alert = await db.alert.update({ where: { id }, data });
    return NextResponse.json(alert);
  } catch (error) {
    console.error("Alert update error:", error);
    return NextResponse.json({ error: "Error al actualizar alerta" }, { status: 500 });
  }
}

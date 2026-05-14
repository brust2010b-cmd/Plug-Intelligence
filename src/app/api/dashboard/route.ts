import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const stats = await db.dashboardStats.findFirst();

    const deviceCount = await db.device.groupBy({
      by: ["status"],
      _count: true,
    });

    const result = {
      safe: 0,
      warn: 0,
      danger: 0,
    };

    for (const dc of deviceCount) {
      if (dc.status === "safe") result.safe = dc._count;
      else if (dc.status === "warning") result.warn = dc._count;
      else if (dc.status === "danger") result.danger = dc._count;
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Dashboard fetch error:", error);
    return NextResponse.json({ error: "Error al obtener dashboard" }, { status: 500 });
  }
}

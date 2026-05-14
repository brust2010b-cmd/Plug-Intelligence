import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "userId requerido" }, { status: 400 });
    }

    const favorites = await db.favorite.findMany({
      where: { userId },
      include: { device: true },
      orderBy: { createdAt: "desc" },
    });

    const devices = favorites.map(f => f.device);
    return NextResponse.json(devices);
  } catch (error) {
    console.error("Favorites fetch error:", error);
    return NextResponse.json({ error: "Error al obtener favoritos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { userId, deviceId } = await request.json();
    if (!userId || !deviceId) {
      return NextResponse.json({ error: "userId y deviceId requeridos" }, { status: 400 });
    }

    const favorite = await db.favorite.create({
      data: { userId, deviceId },
    });

    await db.device.update({
      where: { id: deviceId },
      data: { isFavorite: true },
    });

    return NextResponse.json(favorite, { status: 201 });
  } catch (error) {
    console.error("Favorite create error:", error);
    return NextResponse.json({ error: "Error al agregar favorito" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const deviceId = searchParams.get("deviceId");

    if (!userId || !deviceId) {
      return NextResponse.json({ error: "userId y deviceId requeridos" }, { status: 400 });
    }

    await db.favorite.deleteMany({
      where: { userId, deviceId },
    });

    await db.device.update({
      where: { id: deviceId },
      data: { isFavorite: false },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Favorite delete error:", error);
    return NextResponse.json({ error: "Error al eliminar favorito" }, { status: 500 });
  }
}

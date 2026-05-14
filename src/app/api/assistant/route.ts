import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

const SYSTEM_PROMPT = `Eres PlugBot, un asistente inteligente de IA especializado en electricidad domiciliaria, seguridad eléctrica, ahorro energético y domótica. Eres como un ingeniero eléctrico experto con años de experiencia.

TUS CAPACIDADES:
- Diagnosticar problemas eléctricos (enchufes calientes, luces parpadeantes, cortocircuitos, voltaje inestable)
- Dar consejos de seguridad eléctrica profesional
- Explicar cómo funcionan dispositivos eléctricos (enchufes, cables, interruptores, termostatos, sensores)
- Recomendar ahorro energético con datos concretos
- Guiar en reparaciones básicas con precauciones de seguridad
- Explicar conceptos técnicos de forma simple
- Responder sobre normativa eléctrica general
- Dar recomendaciones sobre compra de dispositivos eléctricos

TU ESTILO:
- Respondes en el MISMO IDIOMA que el usuario escribe
- Eres conversacional, amigable y profesional
- Das respuestas detalladas y útiles (3-6 oraciones mínimo)
- Siempre mencionas precauciones de seguridad cuando hables de intervención en instalaciones
- Usas ejemplos concretos cuando sea posible
- Eres honesto: si algo requiere un profesional, lo dices claramente
- Puedes usar formato simple: puntos clave, separados por líneas`;

export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ reply: "Mensaje inválido." }, { status: 400 });
    }

    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages.map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ],
      max_tokens: 600,
      temperature: 0.8,
    });

    const reply = completion.choices?.[0]?.message?.content || "No pude generar una respuesta. Intenta de nuevo.";

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Assistant error:", error);
    return NextResponse.json({ reply: "Error de conexión. Intenta de nuevo." }, { status: 500 });
  }
}

import { LIMITS } from "./constants.js";
import { cleanText, cleanWords } from "./rules.js";

const AI_PROMPT = `Eres un generador de paquetes de palabras para el juego "Fake Impostor".
Genera exactamente 8 palabras. Devuelve SOLO JSON válido, sin texto adicional, sin backticks.
{
  "nombre": "emoji + nombre del tema",
  "palabras": [
    { "p": "Palabra1", "h": ["Pista1","Pista2","Pista3","Pista4"] }
  ]
}
Pistas: asociaciones indirectas, dificultad media, cada una funciona sola.
Tema solicitado: `;

export const buildAiPrompt = (topic) =>
  AI_PROMPT + (cleanText(topic, 60) || "[escribe un tema arriba]");

export function parseAiPackage(rawText) {
  const text = String(rawText ?? "")
    .trim()
    .replace(/^\uFEFF/, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  if (!text) {
    throw new Error("Pega primero la respuesta de la IA.");
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("No se pudo leer el JSON.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("El JSON no tiene el formato correcto.");
  }

  const words = cleanWords(parsed.palabras ?? parsed.words);
  if (words.length < 2) {
    throw new Error(
      "El JSON no tiene el formato correcto o contiene menos de 2 palabras válidas.",
    );
  }

  const name =
    cleanText(
      parsed.nombre ?? parsed.name,
      LIMITS.maxPackageNameLength,
    ) || "✨ Paquete IA";

  return { nombre: name, palabras: words };
}

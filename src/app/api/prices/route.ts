import { getComparisons, upsertPrice } from "@/lib/queries";
import { CHAINS } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const comparisons = await getComparisons();
  return Response.json({ comparisons, chains: CHAINS });
}

export async function POST(request: Request) {
  let body: {
    ingredientId?: number;
    chain?: string;
    packGrams?: number;
    packPrice?: number;
    inStock?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }
  const chain = CHAINS.find((item) => item.key === body.chain);
  if (!chain) {
    return Response.json({ error: "Неизвестная сеть." }, { status: 400 });
  }
  const result = await upsertPrice({
    ingredientId: Number(body.ingredientId),
    chain: chain.key,
    packGrams: Number(body.packGrams),
    packPrice: Number(body.packPrice),
    inStock: body.inStock,
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ ok: true });
}

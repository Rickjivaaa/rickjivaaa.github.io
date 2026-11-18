// Sorteio ponderado — função pura (testada em tests/game.test.ts).

export type DrawablePrize = { id: string; weight: number; quantity: number | null; awarded: number; active: boolean };

export function availablePrizes<T extends DrawablePrize>(prizes: T[]): T[] {
  return prizes.filter((p) => p.active && p.weight > 0 && (p.quantity == null || p.awarded < p.quantity));
}

/** `rand` em [0, 1). Respeita estoque (quantidade) e probabilidade (peso). */
export function drawPrize<T extends DrawablePrize>(prizes: T[], rand: number): T | null {
  const pool = availablePrizes(prizes);
  const total = pool.reduce((s, p) => s + p.weight, 0);
  if (!total) return null;
  let x = rand * total;
  for (const p of pool) {
    if (x < p.weight) return p;
    x -= p.weight;
  }
  return pool[pool.length - 1];
}

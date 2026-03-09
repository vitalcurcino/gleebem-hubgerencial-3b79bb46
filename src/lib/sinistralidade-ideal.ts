// Faixas de taxa de uso ideal baseadas na quantidade de vidas ativas
// O valor ideal é o PISO MÍNIMO — a empresa deve estar >= esse valor
const TIERS: { min: number; max: number; ideal: number }[] = [
  { min: 10, max: 20, ideal: 10 },
  { min: 21, max: 50, ideal: 8 },
  { min: 51, max: 100, ideal: 5 },
  { min: 101, max: 250, ideal: 3 },
  { min: 251, max: 500, ideal: 2 },
  { min: 501, max: 1000, ideal: 1.5 },
  { min: 1001, max: 2500, ideal: 1.2 },
  { min: 2501, max: 5000, ideal: 1 },
  { min: 5001, max: 10000, ideal: 0.8 },
  { min: 10001, max: 25000, ideal: 0.6 },
  { min: 25001, max: 50000, ideal: 0.5 },
  { min: 50001, max: Infinity, ideal: 0.4 },
];

export function getIdealSinistralidade(vidas: number): number | null {
  if (vidas == null || vidas <= 0) return null;
  // Empresas com menos de 10 vidas usam a faixa de 10
  const effective = Math.max(vidas, 10);
  const tier = TIERS.find((t) => effective >= t.min && effective <= t.max);
  return tier?.ideal ?? null;
}

export type SinistralityStatus = "ok" | "below" | "unknown";

export function getSinistralityStatus(
  vidas: number | null | undefined,
  sinistralidade: number | null | undefined
): SinistralityStatus {
  if (vidas == null || sinistralidade == null || vidas <= 0) return "unknown";
  const ideal = getIdealSinistralidade(vidas);
  if (ideal == null) return "unknown";
  // Ideal é o piso: empresa precisa estar >= ideal
  if (sinistralidade >= ideal) return "ok";
  return "below"; // abaixo do ideal = ruim
}

export function formatSinistralidade(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${value.toFixed(1)}%`;
}

/**
 * Checks if a given date string falls within the current month.
 * Used to "reset" sinistralidade at the start of each month —
 * data from previous months is treated as stale/unavailable.
 */
export function isCurrentMonthData(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

/**
 * Returns the effective sinistralidade value, considering monthly reset.
 * If the data is not from the current month, returns null (treated as no data).
 */
export function getEffectiveSinistralidade(
  sinistralidade: number | null | undefined,
  generatedAt: string | null | undefined
): number | null {
  if (sinistralidade == null) return null;
  if (!isCurrentMonthData(generatedAt)) return null;
  return sinistralidade;
}

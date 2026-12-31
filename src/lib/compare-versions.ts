export function isNewer(candidate: string, current: string) {
  const a = candidate.split(".").map(Number), b = current.split(".").map(Number);
  if (a.some(Number.isNaN)) return false;
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

/** Equal monthly instalment on a reducing-balance loan. `annualRate` is a percentage, e.g. 8.5. */
export function emi(principal: number, annualRate: number, years: number): number {
  const months = years * 12
  const r = annualRate / 12 / 100
  if (principal <= 0 || months <= 0) return 0
  if (r === 0) return principal / months
  const growth = (1 + r) ** months
  return (principal * r * growth) / (growth - 1)
}

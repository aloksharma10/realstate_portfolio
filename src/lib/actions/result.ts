/** Uniform return shape for admin server actions, so forms can show field errors and toasts. */
export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T }) & { warning?: string })
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

export function zodFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path.map(String).join(".")
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}

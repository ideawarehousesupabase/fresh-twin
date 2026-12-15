/** Search-param validator for pages that can open a specific item, e.g. /assets?id=A-102. */
export function idSearch(search: Record<string, unknown>): { id?: string } {
  return typeof search.id === "string" && search.id ? { id: search.id } : {};
}

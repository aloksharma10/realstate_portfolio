/** URL slug: lowercase ASCII words joined by single hyphens (matches the DB CHECK constraint). */
export function slugify(input: string, maxLength = 80): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (slug.length <= maxLength) return slug
  // Cut on a word boundary so slugs never end mid-word.
  const cut = slug.slice(0, maxLength)
  const lastDash = cut.lastIndexOf("-")
  return (lastDash > 20 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, "")
}

/** Slug suggested to the owner from title + locality/city, e.g. "luxury-3-bhk-apartment-gurgaon". */
export function propertySlug(title: string, place?: string | null): string {
  return slugify([title, place].filter(Boolean).join(" "))
}

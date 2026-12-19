import { Fragment } from "react"

/** Renders text with every mention of the company name (Admin → Settings) in bold. */
export function BrandText({ text, name }: { text: string; name: string }) {
  if (!name) return text
  return text.split(name).map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? <b className="font-bold">{name}</b> : null}
      {part}
    </Fragment>
  ))
}

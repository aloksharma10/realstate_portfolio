import Form from "next/form"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/constants"

/**
 * Homepage search. next/form with a string action submits as a GET to /properties with the fields as
 * search params — it is a client-side navigation with JS and a normal form submit without it.
 */
export function HeroSearch({ cities }: { cities: string[] }) {
  return (
    <Form
      action="/properties"
      className="grid gap-3 rounded-xl border border-white/15 bg-white/95 p-3 shadow-lift backdrop-blur-md sm:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_auto] lg:items-center lg:gap-2 lg:p-2.5"
    >
      <fieldset className="col-span-full grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1 lg:col-span-1">
        <legend className="sr-only">Buy or rent</legend>
        {[
          { value: "sale", label: "Buy" },
          { value: "rent", label: "Rent" },
        ].map((o, i) => (
          <label key={o.value} className="relative cursor-pointer">
            <input type="radio" name="listing" value={o.value} defaultChecked={i === 0} className="peer sr-only" />
            <span className="block rounded-md px-5 py-2 text-center text-sm font-medium text-muted-foreground transition-all peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:shadow-soft peer-focus-visible:ring-3 peer-focus-visible:ring-ring/40">
              {o.label}
            </span>
          </label>
        ))}
      </fieldset>
      <label className="block">
        <span className="sr-only">City</span>
        <NativeSelect name="city" defaultValue="" className="border-transparent bg-transparent lg:border-l lg:border-l-border lg:rounded-none">
          <option value="">All locations</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="block">
        <span className="sr-only">Property type</span>
        <NativeSelect name="type" defaultValue="" className="border-transparent bg-transparent lg:border-l lg:border-l-border lg:rounded-none">
          <option value="">All property types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABELS[t]}
            </option>
          ))}
        </NativeSelect>
      </label>
      <Button type="submit" size="lg" className="col-span-full h-11 px-6 lg:col-span-1" icon={Search}>
        Search
      </Button>
    </Form>
  )
}

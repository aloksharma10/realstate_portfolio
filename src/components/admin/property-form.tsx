"use client"

import { useEffect, useState, useTransition } from "react"
import { useForm, useFormContext, useWatch, type ControllerRenderProps, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"

import { Panel } from "@/components/admin/admin-ui"
import { PhotosStep } from "@/components/admin/photos-step"
import { SaveBar } from "@/components/admin/save-bar"
import { Checkbox } from "@/components/ui/checkbox"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { createProperty, updateProperty } from "@/lib/actions/properties"
import {
  AREA_UNIT_LABELS,
  AREA_UNITS,
  FURNISHING,
  FURNISHING_LABELS,
  LISTING_TYPE_LABELS,
  LISTING_TYPES,
  PROPERTY_TYPE_LABELS,
  PROPERTY_TYPES,
  STATUS_LABELS,
  STATUSES,
} from "@/lib/constants"
import { formatPriceFull, priceInWords } from "@/lib/format"
import { propertySlug } from "@/lib/slug"
import { propertySchema, type PropertyData, type PropertyInput } from "@/lib/validations/property"
import type { PropertyRow } from "@/types"

type EditableRow = Omit<PropertyRow, "search_text" | "id" | "created_at" | "updated_at">

type Props =
  | { mode: "create" }
  | { mode: "edit"; id: string; property: EditableRow; hasPhotos: boolean }

const EMPTY: PropertyInput = {
  title: "",
  slug: "",
  description: "",
  property_type: "apartment",
  listing_type: "sale",
  price: "",
  is_negotiable: false,
  bedrooms: "",
  bathrooms: "",
  area: "",
  area_unit: "sqft",
  furnishing: null,
  city: "",
  locality: "",
  address: "",
  google_maps_url: "",
  status: "available",
  is_featured: false,
  is_published: false,
}

/** DB row → form values: inputs need strings, never null. */
function toFormValues(p: EditableRow): PropertyInput {
  return {
    ...EMPTY,
    ...p,
    property_type: p.property_type as PropertyInput["property_type"],
    listing_type: p.listing_type as PropertyInput["listing_type"],
    area_unit: p.area_unit as PropertyInput["area_unit"],
    status: p.status as PropertyInput["status"],
    furnishing: p.furnishing as PropertyInput["furnishing"],
    description: p.description ?? "",
    city: p.city ?? "",
    price: p.price ?? "",
    bedrooms: p.bedrooms ?? "",
    bathrooms: p.bathrooms ?? "",
    area: p.area ?? "",
    locality: p.locality ?? "",
    address: p.address ?? "",
    google_maps_url: p.google_maps_url ?? "",
  }
}

function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null
  const n = Number(String(v).replace(/[,\s₹]/g, ""))
  return Number.isFinite(n) ? n : null
}

export function PropertyForm(props: Props) {
  const isEdit = props.mode === "edit"
  const [saving, startSaving] = useTransition()
  const [created, setCreated] = useState<{ id: string; title: string } | null>(null)
  // New listings: the web address follows the title until the owner edits it. Existing listings never
  // change it silently — links already shared on WhatsApp would break.
  const [slugTouched, setSlugTouched] = useState(isEdit)

  const form = useForm<PropertyInput, unknown, PropertyData>({
    resolver: zodResolver(propertySchema),
    defaultValues: isEdit ? toFormValues(props.property) : EMPTY,
    mode: "onTouched",
  })
  const { isDirty } = form.formState
  const [price, listingType, description, slug] = useWatch({
    control: form.control,
    name: ["price", "listing_type", "description", "slug"],
  })

  useEffect(() => {
    if (!isDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isDirty])

  const suggestSlug = (title: string, place: string) => {
    if (!slugTouched) form.setValue("slug", propertySlug(title, place), { shouldDirty: true })
  }
  const place = () => form.getValues("locality") || form.getValues("city")

  const onSubmit = form.handleSubmit(
    (values) =>
      startSaving(async () => {
        const res = isEdit ? await updateProperty(props.id, values) : await createProperty(values)
        if (!res.ok) {
          for (const [key, message] of Object.entries(res.fieldErrors ?? {})) {
            form.setError(key as FieldPath<PropertyInput>, { message }, { shouldFocus: true })
          }
          toast.error(res.error)
          return
        }
        form.reset(form.getValues())
        if (isEdit) {
          toast.success("Changes saved.")
        } else {
          toast.success("Saved as a draft.")
          setCreated({ id: res.data.id, title: values.title })
        }
      }),
    () => toast.error("Please fix the highlighted fields.")
  )

  const priceNumber = toNumber(price)
  const showBar = (isDirty || !isEdit) && !created

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <div className="space-y-6">
          <Section title="Basics">
            <Field
              name="title"
              label="Title"
              hint="What buyers see first, e.g. “3 BHK Apartment with Golf Course View”."
              render={(field) => (
                <Input
                  {...field}
                  maxLength={160}
                  onChange={(e) => {
                    field.onChange(e)
                    suggestSlug(e.target.value, place())
                  }}
                />
              )}
            />
            <Field
              name="slug"
              label="Web address"
              hint={
                <>
                  yoursite.com/properties/<span className="font-medium text-foreground">{slug || "…"}</span>
                  {isEdit ? " — changing this breaks links you have already shared." : null}
                </>
              }
              render={(field) => (
                <Input
                  {...field}
                  maxLength={120}
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => {
                    setSlugTouched(true)
                    field.onChange(e.target.value.toLowerCase().replace(/\s+/g, "-"))
                  }}
                />
              )}
            />
            <Field
              name="description"
              label="Description"
              hint={`${description?.length ?? 0} / 10,000 characters. Mention highlights, nearby landmarks and amenities.`}
              render={(field) => <Textarea {...field} rows={9} maxLength={10000} className="min-h-48" />}
            />
          </Section>

          <Section title="Type & price">
            <FormField
              name="listing_type"
              control={form.control}
              render={({ field }) => (
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">Listing</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {LISTING_TYPES.map((t) => (
                      <label
                        key={t}
                        className="flex h-10 cursor-pointer items-center justify-center rounded-lg border bg-background text-sm font-medium transition-colors has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                      >
                        <input
                          type="radio"
                          name={field.name}
                          value={t}
                          checked={field.value === t}
                          onChange={() => field.onChange(t)}
                          className="sr-only"
                        />
                        {LISTING_TYPE_LABELS[t]}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                name="property_type"
                label="Property type"
                render={(field) => (
                  <NativeSelect {...field} className="h-10">
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {PROPERTY_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              />
              <Field
                name="price"
                label={listingType === "rent" ? "Rent per month (₹)" : "Price (₹)"}
                hint={
                  priceNumber !== null ? (
                    <span aria-live="polite">
                      {formatPriceFull(priceNumber)} — {priceInWords(priceNumber)}
                      {listingType === "rent" ? " per month" : ""}
                    </span>
                  ) : (
                    "Leave empty to show “Price on request”."
                  )
                }
                render={(field) => (
                  <Input {...field} value={field.value ?? ""} inputMode="numeric" placeholder="e.g. 8500000" />
                )}
              />
            </div>
            <FormField
              name="is_negotiable"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2.5">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <FormLabel className="font-normal">Price is negotiable</FormLabel>
                </FormItem>
              )}
            />
          </Section>

          <Section title="Size & rooms">
            <div className="grid grid-cols-2 gap-5">
              <Field
                name="bedrooms"
                label="Bedrooms"
                render={(field) => <Input {...field} value={field.value ?? ""} inputMode="numeric" />}
              />
              <Field
                name="bathrooms"
                label="Bathrooms"
                render={(field) => <Input {...field} value={field.value ?? ""} inputMode="numeric" />}
              />
              <Field
                name="area"
                label="Area"
                render={(field) => <Input {...field} value={field.value ?? ""} inputMode="decimal" />}
              />
              <Field
                name="area_unit"
                label="Unit"
                render={(field) => (
                  <NativeSelect {...field} className="h-10">
                    {AREA_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {AREA_UNIT_LABELS[u]}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              />
            </div>
            <Field
              name="furnishing"
              label="Furnishing"
              render={(field) => (
                <NativeSelect
                  {...field}
                  value={field.value ?? ""}
                  onChange={(e) => field.onChange(e.target.value || null)}
                  className="h-10"
                >
                  <option value="">Not specified</option>
                  {FURNISHING.map((f) => (
                    <option key={f} value={f}>
                      {FURNISHING_LABELS[f]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            />
          </Section>

          <Section title="Location">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                name="city"
                label="City"
                render={(field) => (
                  <Input
                    {...field}
                    maxLength={80}
                    autoComplete="off"
                    onChange={(e) => {
                      field.onChange(e)
                      if (!form.getValues("locality")) suggestSlug(form.getValues("title"), e.target.value)
                    }}
                  />
                )}
              />
              <Field
                name="locality"
                label="Locality / sector"
                hint="e.g. Sector 54, Golf Course Road"
                render={(field) => (
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    maxLength={120}
                    onChange={(e) => {
                      field.onChange(e)
                      suggestSlug(form.getValues("title"), e.target.value || form.getValues("city"))
                    }}
                  />
                )}
              />
            </div>
            <Field
              name="address"
              label="Address"
              hint="Optional. Shown on the property page."
              render={(field) => <Textarea {...field} value={field.value ?? ""} rows={2} maxLength={300} />}
            />
            <Field
              name="google_maps_url"
              label="Google Maps link"
              hint="Optional. In Google Maps tap Share → Copy link, then paste it here."
              render={(field) => <Input {...field} value={field.value ?? ""} type="url" inputMode="url" placeholder="https://maps.app.goo.gl/…" />}
            />
          </Section>
        </div>

        <div className="space-y-6 lg:sticky lg:top-6">
          <Section title="Visibility">
            <Field
              name="status"
              label="Status"
              hint="Sold and rented listings stay on the site as proof of your track record."
              render={(field) => (
                <NativeSelect {...field} className="h-10">
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </NativeSelect>
              )}
            />
            <ToggleField name="is_featured" label="Featured" hint="Shown on the homepage." />
            {isEdit ? (
              <ToggleField
                name="is_published"
                label="Published"
                hint={props.hasPhotos ? "Visible to everyone on the website." : "Add at least one photo to publish."}
                disabled={!props.hasPhotos && !form.getValues("is_published")}
              />
            ) : (
              <p className="text-xs text-muted-foreground">New listings are saved as drafts. Add photos next, then publish.</p>
            )}
          </Section>
        </div>

        <SaveBar
          visible={showBar}
          dirty={isDirty}
          saving={saving}
          saveLabel={isEdit ? "Save changes" : "Save & add photos"}
          onDiscard={isEdit ? () => form.reset() : undefined}
        />
      </form>
      {created ? <PhotosStep id={created.id} title={created.title} /> : null}
    </Form>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Panel className="p-5 sm:p-6">
      <h2 className="mb-5 text-sm font-semibold tracking-wide text-primary uppercase">{title}</h2>
      <div className="space-y-5">{children}</div>
    </Panel>
  )
}

function Field<N extends FieldPath<PropertyInput>>({
  name,
  label,
  hint,
  render,
}: {
  name: N
  label: string
  hint?: React.ReactNode
  render: (field: ControllerRenderProps<PropertyInput, N>) => React.ReactElement
}) {
  const { control } = useFormContext<PropertyInput, unknown, PropertyData>()
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>{render(field)}</FormControl>
          {hint ? <FormDescription>{hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function ToggleField({
  name,
  label,
  hint,
  disabled,
}: {
  name: "is_featured" | "is_published"
  label: string
  hint: string
  disabled?: boolean
}) {
  const { control } = useFormContext<PropertyInput, unknown, PropertyData>()
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem className="flex flex-row items-start justify-between gap-4">
          <div className="grid gap-1">
            <FormLabel>{label}</FormLabel>
            <FormDescription>{hint}</FormDescription>
            <FormMessage />
          </div>
          <FormControl>
            <Switch checked={field.value} onCheckedChange={field.onChange} disabled={disabled} />
          </FormControl>
        </FormItem>
      )}
    />
  )
}

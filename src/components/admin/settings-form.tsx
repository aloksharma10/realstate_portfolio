"use client"

import { useEffect, useState, useTransition } from "react"
import {
  useFieldArray,
  useForm,
  useFormContext,
  type FieldArray,
  type FieldArrayPath,
  type FieldErrors,
  type Path,
} from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { cn } from "cn"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Panel } from "@/components/admin/admin-ui"
import { SaveBar } from "@/components/admin/save-bar"
import { SiteImageField } from "@/components/admin/site-image-field"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { saveSettings } from "@/lib/actions/settings"
import { SOCIAL_KEYS, settingsFormSchema, type SettingsData, type SettingsInput } from "@/lib/validations/settings"
import type { SiteSettings } from "@/types"

const TABS = [
  { value: "company", label: "Company" },
  { value: "contact", label: "Contact" },
  { value: "homepage", label: "Homepage" },
  { value: "highlights", label: "Highlights" },
  { value: "about", label: "About page" },
  { value: "testimonials", label: "Testimonials" },
  { value: "social", label: "Social" },
] as const
type Tab = (typeof TABS)[number]["value"]

const SOCIAL_LABELS: Record<(typeof SOCIAL_KEYS)[number], string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  x: "X (Twitter)",
}

/** Which tab holds the first error, so an invalid save never hides the problem in a closed tab. */
function tabWithError(errors: FieldErrors<SettingsInput>): Tab | null {
  if (errors.company_name || errors.about_description) return "company"
  if (errors.phone || errors.whatsapp_number || errors.email || errors.address || errors.office_maps_url) return "contact"
  if (errors.hero_heading || errors.hero_description) return "homepage"
  const pc = errors.page_content
  if (pc?.stats || pc?.why_choose_us) return "highlights"
  if (pc?.mission || pc?.values || pc?.team) return "about"
  if (pc?.testimonials) return "testimonials"
  if (errors.social_links) return "social"
  return null
}

function toFormValues(s: SiteSettings): SettingsInput {
  return {
    company_name: s.company_name,
    phone: s.phone ?? "",
    whatsapp_number: s.whatsapp_number ?? "",
    email: s.email ?? "",
    address: s.address ?? "",
    office_maps_url: s.office_maps_url ?? "",
    about_description: s.about_description ?? "",
    hero_heading: s.hero_heading ?? "",
    hero_description: s.hero_description ?? "",
    social_links: Object.fromEntries(SOCIAL_KEYS.map((k) => [k, s.social_links[k] ?? ""])) as SettingsInput["social_links"],
    page_content: s.page_content,
  }
}

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [tab, setTab] = useState<Tab>("company")
  const [saving, startSaving] = useTransition()
  const form = useForm<SettingsInput, unknown, SettingsData>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: toFormValues(settings),
    mode: "onTouched",
  })
  const { isDirty } = form.formState

  useEffect(() => {
    if (!isDirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isDirty])

  const onSubmit = form.handleSubmit(
    (values) =>
      startSaving(async () => {
        const res = await saveSettings(values)
        if (!res.ok) {
          for (const [key, message] of Object.entries(res.fieldErrors ?? {})) {
            form.setError(key as Path<SettingsInput>, { message })
          }
          const errTab = tabWithError(form.formState.errors)
          if (errTab) setTab(errTab)
          toast.error(res.error)
          return
        }
        form.reset(form.getValues())
        toast.success("Settings saved. The website is updated.")
      }),
    (errors) => {
      const errTab = tabWithError(errors)
      if (errTab) setTab(errTab)
      toast.error("Please fix the highlighted fields.")
    }
  )

  const errors = form.formState.errors
  const errorTab = tabWithError(errors)

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} noValidate>
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="gap-5">
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList className="h-10! w-max">
              {TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value} className="px-3">
                  {t.label}
                  {errorTab === t.value ? <span className="size-1.5 rounded-full bg-destructive" aria-label="has errors" /> : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value="company">
            <Card>
              <Text name="company_name" label="Company name" maxLength={100} />
              <SiteImageField
                field="logo_path"
                label="Logo"
                hint="PNG with a transparent background works best. Without a logo, the company name is shown in an elegant typeface."
                path={settings.logo_path}
                className="aspect-3/1"
                fit="contain"
              />
              <Text
                name="about_description"
                label="About the company"
                multiline
                rows={6}
                maxLength={5000}
                hint="Shown on the homepage and the About page."
              />
              <SiteImageField
                field="about_image_path"
                label="About image"
                hint="A photo of your office, team or a signature project. Landscape works best."
                path={settings.about_image_path}
                fallbackNote="Showing a sample photo"
                className="aspect-4/3"
              />
            </Card>
          </TabsContent>

          <TabsContent value="contact">
            <Card>
              <div className="grid gap-5 sm:grid-cols-2">
                <Text name="phone" label="Phone" type="tel" maxLength={30} hint="Shown on the site and used for “Call”." />
                <Text
                  name="whatsapp_number"
                  label="WhatsApp number"
                  type="tel"
                  maxLength={30}
                  hint="With country code, e.g. +91 98100 00000. Leave empty to hide WhatsApp buttons."
                />
              </div>
              <Text name="email" label="Email" type="email" maxLength={200} />
              <Text name="address" label="Office address" multiline rows={3} maxLength={300} />
              <Text
                name="office_maps_url"
                label="Office location on Google Maps"
                type="url"
                hint="In Google Maps tap Share → Copy link, then paste it here."
              />
            </Card>
          </TabsContent>

          <TabsContent value="homepage">
            <Card>
              <Text name="hero_heading" label="Headline" maxLength={140} hint="The large line at the top of the homepage." />
              <Text name="hero_description" label="Sub-heading" multiline rows={3} maxLength={400} />
              <SiteImageField
                field="hero_image_path"
                label="Homepage photo"
                hint="A wide, bright photo at least 2000px across. It sits behind the headline, so calm skies or interiors work well."
                path={settings.hero_image_path}
                fallbackNote="Showing a sample photo"
                className="aspect-video"
              />
            </Card>
          </TabsContent>

          <TabsContent value="highlights">
            <Card
              title="Numbers"
              description="Optional. Only add figures you can stand behind — the section stays hidden while this is empty."
            >
              <ListEditor
                name="page_content.stats"
                itemLabel="Number"
                addLabel="Add a number"
                max={6}
                fields={[
                  { key: "value", label: "Value", placeholder: "15+", maxLength: 20 },
                  { key: "label", label: "Label", placeholder: "Years in business", maxLength: 60 },
                ]}
              />
            </Card>
            <Card title="Why choose us" description="Up to six short reasons, shown as cards on the homepage.">
              <ListEditor
                name="page_content.why_choose_us"
                itemLabel="Reason"
                addLabel="Add a reason"
                max={6}
                fields={[
                  { key: "title", label: "Title", maxLength: 60 },
                  { key: "description", label: "Description", multiline: true, maxLength: 240 },
                ]}
              />
            </Card>
          </TabsContent>

          <TabsContent value="about">
            <Card>
              <Text name="page_content.mission" label="Mission" multiline rows={4} maxLength={1500} />
            </Card>
            <Card title="Values">
              <ListEditor
                name="page_content.values"
                itemLabel="Value"
                addLabel="Add a value"
                max={6}
                fields={[
                  { key: "title", label: "Title", maxLength: 60 },
                  { key: "description", label: "Description", multiline: true, maxLength: 240 },
                ]}
              />
            </Card>
            <Card title="Team">
              <ListEditor
                name="page_content.team"
                itemLabel="Team member"
                addLabel="Add a team member"
                max={12}
                fields={[
                  { key: "name", label: "Name", maxLength: 80 },
                  { key: "role", label: "Role", maxLength: 80 },
                  { key: "bio", label: "Short bio (optional)", multiline: true, maxLength: 300 },
                ]}
              />
            </Card>
          </TabsContent>

          <TabsContent value="testimonials">
            <Card
              title="Testimonials"
              description="Only add real words from real clients, with their permission. The section stays hidden while this is empty."
            >
              <ListEditor
                name="page_content.testimonials"
                itemLabel="Testimonial"
                addLabel="Add a testimonial"
                max={12}
                fields={[
                  { key: "quote", label: "What they said", multiline: true, maxLength: 600 },
                  { key: "name", label: "Client name", maxLength: 80 },
                  { key: "location", label: "Location (optional)", placeholder: "DLF Phase 5, Gurgaon", maxLength: 80 },
                ]}
              />
            </Card>
          </TabsContent>

          <TabsContent value="social">
            <Card description="Paste the full link to each profile. Leave empty to hide it.">
              <div className="grid gap-5 sm:grid-cols-2">
                {SOCIAL_KEYS.map((k) => (
                  <Text key={k} name={`social_links.${k}`} label={SOCIAL_LABELS[k]} type="url" placeholder="https://" />
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>

        <SaveBar visible={isDirty} dirty={isDirty} saving={saving} saveLabel="Save settings" onDiscard={() => form.reset()} />
      </form>
    </Form>
  )
}

function Card({ title, description, children }: { title?: string; description?: string; children: React.ReactNode }) {
  return (
    <Panel className="mb-6 p-5 sm:p-6">
      {title ? <h2 className="text-sm font-semibold tracking-wide text-primary uppercase">{title}</h2> : null}
      {description ? <p className={cn("text-sm text-muted-foreground", title && "mt-1")}>{description}</p> : null}
      <div className={cn("space-y-6", (title || description) && "mt-5")}>{children}</div>
    </Panel>
  )
}

function Text({
  name,
  label,
  hint,
  multiline,
  rows,
  ...input
}: {
  name: Path<SettingsInput>
  label: string
  hint?: string
  multiline?: boolean
  rows?: number
  type?: string
  maxLength?: number
  placeholder?: string
}) {
  const { control } = useFormContext<SettingsInput, unknown, SettingsData>()
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const value = typeof field.value === "string" ? field.value : ""
        return (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              {multiline ? (
                <Textarea {...field} value={value} rows={rows} maxLength={input.maxLength} placeholder={input.placeholder} />
              ) : (
                <Input {...field} value={value} {...input} />
              )}
            </FormControl>
            {hint ? <FormDescription>{hint}</FormDescription> : null}
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

type ListField = { key: string; label: string; multiline?: boolean; placeholder?: string; maxLength: number }

/** Add / remove / reorder rows of a repeatable section (stats, reasons, team, testimonials…). */
function ListEditor<N extends FieldArrayPath<SettingsInput>>({
  name,
  fields,
  itemLabel,
  addLabel,
  max,
}: {
  name: N
  fields: ListField[]
  itemLabel: string
  addLabel: string
  max: number
}) {
  const { control } = useFormContext<SettingsInput, unknown, SettingsData>()
  const { fields: rows, append, remove, move } = useFieldArray({ control, name })
  const blank = Object.fromEntries(fields.map((f) => [f.key, ""])) as FieldArray<SettingsInput, N>

  return (
    <div className="space-y-4">
      {rows.map((row, i) => (
        <fieldset key={row.id} className="rounded-lg border bg-background p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <legend className="float-left text-sm font-medium">
              {itemLabel} {i + 1}
            </legend>
            <div className="flex gap-0.5">
              <Button type="button" size="icon-xs" variant="ghost" aria-label={`Move ${itemLabel.toLowerCase()} ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                <ArrowUp />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={`Move ${itemLabel.toLowerCase()} ${i + 1} down`}
                disabled={i === rows.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown />
              </Button>
              <Button type="button" size="icon-xs" variant="ghost" aria-label={`Remove ${itemLabel.toLowerCase()} ${i + 1}`} onClick={() => remove(i)}>
                <Trash2 />
              </Button>
            </div>
          </div>
          <div className={cn("clear-both grid gap-4", fields.length > 1 && !fields.some((f) => f.multiline) && "sm:grid-cols-2")}>
            {fields.map((f) => (
              <Text
                key={f.key}
                name={`${name}.${i}.${f.key}` as Path<SettingsInput>}
                label={f.label}
                multiline={f.multiline}
                rows={3}
                maxLength={f.maxLength}
                placeholder={f.placeholder}
              />
            ))}
          </div>
        </fieldset>
      ))}
      {rows.length < max ? (
        <Button type="button" variant="outline" size="sm" icon={Plus} onClick={() => append(blank)}>
          {addLabel}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">Maximum of {max} reached.</p>
      )}
    </div>
  )
}

"use client"

import { useEffect, useState, useTransition } from "react"
import {
  useFieldArray,
  useForm,
  useFormContext,
  useWatch,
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
import { NativeSelect } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { saveSettings } from "@/lib/actions/settings"
import { PROPERTY_TYPE_LABELS, PROPERTY_TYPES } from "@/lib/constants"
import { CLASSIC_TEXTS, FALLBACK, MODERN_TEXTS, type TextDef, type TextTab } from "@/lib/content-defaults"
import { priceInWords } from "@/lib/format"
import { SITES, type SiteKey } from "@/lib/site"
import { TEXT_SIZE_LABELS, TEXT_WEIGHT_LABELS } from "@/lib/look"
import { CONTENT_PHOTOS, type ModernSection } from "@/lib/validations/content"
import { SOCIAL_KEYS, settingsFormSchema, type SettingsData, type SettingsInput } from "@/lib/validations/settings"
import type { SiteSettings } from "@/types"

type Tab = TextTab | "contact" | "highlights" | "social"
type Layout = (typeof SITES)[SiteKey]["layout"]

/** `only`: tabs for content that just one of the two layouts has. */
const TABS: { value: Tab; label: string; only?: Layout }[] = [
  { value: "company", label: "Company" },
  { value: "contact", label: "Contact" },
  { value: "homepage", label: "Homepage" },
  { value: "sections", label: "Home sections", only: "modern" },
  { value: "guides", label: "Guides", only: "modern" },
  { value: "questions", label: "Questions" },
  { value: "highlights", label: "Highlights" },
  { value: "about", label: "About page" },
  { value: "testimonials", label: "Testimonials" },
  { value: "pages", label: "Other pages" },
  { value: "social", label: "Social" },
  { value: "seo", label: "Google & SEO" },
]

const TEXTS: Record<Layout, Record<string, TextDef>> = { modern: MODERN_TEXTS, classic: CLASSIC_TEXTS }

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
  for (const layout of ["modern", "classic"] as const) {
    const key = Object.keys(pc?.[layout]?.texts ?? {})[0]
    if (key) return TEXTS[layout][key].tab
  }
  const m = pc?.modern
  if (m?.popular) return "homepage"
  if (m?.guides) return "guides"
  if (m?.faqs || pc?.classic?.faqs) return "questions"
  if (m?.facts) return "about"
  if (m?.owners_tell_us) return "pages"
  if (m) return "sections"
  if (errors.social_links) return "social"
  if (pc?.seo) return "seo"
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

/** Admin photo names of the home page tiles; the rest are described where they are used. */
const TILE_PHOTOS = CONTENT_PHOTOS.filter((k) => k !== "guides" && k !== "favicon")

export function SettingsForm({ site, isThisSite, settings }: { site: SiteKey; isThisSite: boolean; settings: SiteSettings }) {
  const layout: Layout = SITES[site].layout
  const modern = layout === "modern"
  const fallback = FALLBACK[layout]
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
        const res = await saveSettings(site, values)
        if (!res.ok) {
          for (const [key, message] of Object.entries(res.fieldErrors ?? {})) {
            form.setError(key as Path<SettingsInput>, { message })
          }
          const errTab = tabWithError(form.formState.errors)
          if (errTab) setTab(errTab)
          toast.error(res.error)
          return
        }
        form.reset(values)
        toast.success(isThisSite ? "Settings saved. The website is updated." : "Settings saved. That website updates within about 5 minutes.")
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
        {/* Locked while saving: the form resets to what was saved, so anything typed meanwhile would be lost. */}
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} inert={saving} className="gap-5">
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList className="h-10! w-max">
              {TABS.filter((t) => !t.only || t.only === layout).map((t) => (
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
                site={site}
                field="logo_path"
                label="Logo"
                hint="PNG with a transparent background works best. Without a logo, the company name is shown in an elegant typeface."
                path={settings.logo_path}
                className="aspect-3/1"
                fit="contain"
              />
              {modern ? null : (
                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <Text
                    name="page_content.look.logo_size"
                    label="Company name size"
                    kind="select"
                    options={TEXT_SIZE_LABELS}
                    hint="How the name looks at the top and bottom of every page when there is no logo image. Medium is the original."
                  />
                  <Text
                    name="page_content.look.logo_weight"
                    label="Company name weight"
                    kind="select"
                    options={TEXT_WEIGHT_LABELS}
                    hint="Bold is the original."
                  />
                </div>
              )}
              <SiteImageField
                site={site}
                field="favicon"
                label="Favicon (site icon)"
                hint="The small picture in the browser tab, in bookmarks and next to your website in Google results. Use a square picture of at least 192 × 192 pixels: the symbol from your logo works best, without small text. Until you add one, the first letter of the company name is used."
                path={settings.page_content.photos.favicon}
                fallbackNote="Using the first letter of the company name"
                className="aspect-square sm:w-32"
                fit="contain"
              />
              <Text
                name="about_description"
                label="About the company"
                multiline
                rows={6}
                maxLength={5000}
                placeholder={fallback.about_description}
                hint={
                  modern
                    ? "Shown on the About page, and on the homepage once you write your own. Leave a blank line between paragraphs. The grey text is used while this is empty."
                    : "Shown on the homepage and the About page. Leave a blank line between paragraphs."
                }
              />
              <SiteImageField
                site={site}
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
              <Text
                name="hero_heading"
                label="Headline"
                maxLength={140}
                placeholder={fallback.hero_heading}
                hint="The large line at the top of the homepage. The grey text is used while this is empty."
              />
              <Text name="hero_description" label="Sub-heading" multiline rows={3} maxLength={400} placeholder={fallback.hero_description} />
              {modern ? null : (
                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <Text
                    name="page_content.look.hero_name_size"
                    label="Company name line: size"
                    kind="select"
                    options={TEXT_SIZE_LABELS}
                    hint="The gold line with your company name above the headline. Medium is the original."
                  />
                  <Text
                    name="page_content.look.hero_name_weight"
                    label="Company name line: weight"
                    kind="select"
                    options={TEXT_WEIGHT_LABELS}
                    hint="Bold is the original."
                  />
                  <Text
                    name="page_content.look.heading_size"
                    label="Headline size"
                    kind="select"
                    options={TEXT_SIZE_LABELS}
                    hint="Medium is the original. Phones get a smaller version of each size."
                  />
                  <Text
                    name="page_content.look.heading_weight"
                    label="Headline weight"
                    kind="select"
                    options={TEXT_WEIGHT_LABELS}
                    hint="Medium is the original."
                  />
                </div>
              )}
              <SiteImageField
                site={site}
                field="hero_image_path"
                label="Homepage photo"
                hint={
                  modern
                    ? "A bright photo of a home, at least 1200px across. It sits beside the headline."
                    : "A wide, bright photo at least 2000px across. It sits behind the headline, so calm skies or interiors work well."
                }
                path={settings.hero_image_path}
                fallbackNote="Showing a sample photo"
                className="aspect-video"
              />
            </Card>
            {modern ? (
              <Card title="Popular searches" description="Quick links under the search box. Leave the list empty to hide them.">
                <ListEditor
                  name="page_content.modern.popular"
                  itemLabel="Link"
                  addLabel="Add a link"
                  max={6}
                  fields={[
                    { key: "label", label: "Text", placeholder: "Apartments for sale", maxLength: 40 },
                    { key: "href", label: "Link", placeholder: "/properties?type=apartment", hint: LINK_HINT, maxLength: 300 },
                  ]}
                />
              </Card>
            ) : null}
            <Card title="Headings">
              <Texts layout={layout} tab="homepage" />
            </Card>
          </TabsContent>

          {modern ? <ModernTabs site={site} photos={settings.page_content.photos} /> : null}

          <TabsContent value="questions">
            <Card
              title="Common questions"
              description={`Shown on the homepage and the Contact page.${modern ? "" : " Leave the list empty to hide them."} Clear answers to what people really ask help your website appear on Google and in AI answers such as ChatGPT. Keep every answer true for your business.`}
            >
              {modern ? <Show section="faq" /> : null}
              <Texts layout={layout} tab="questions" />
              <ListEditor
                name={modern ? "page_content.modern.faqs" : "page_content.classic.faqs"}
                itemLabel="Question"
                addLabel="Add a question"
                max={30}
                titleKey="q"
                fields={[
                  { key: "q", label: "Question", maxLength: 160 },
                  { key: "a", label: "Answer", multiline: true, maxLength: 1200 },
                ]}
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
            {modern ? (
              <Card
                title="Listing promises"
                description="Shown on the About page until you add values or “Why choose us” reasons. Keep only what is true for every listing."
              >
                <ListEditor
                  name="page_content.modern.facts"
                  itemLabel="Promise"
                  addLabel="Add a promise"
                  max={8}
                  fields={[
                    { key: "title", label: "Title", maxLength: 60 },
                    { key: "description", label: "Description", multiline: true, maxLength: 240 },
                  ]}
                />
              </Card>
            ) : null}
            <Card title="Headings" description={COMPANY_HINT}>
              <Texts layout={layout} tab="about" />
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
            <Card title="Headings">
              <Texts layout={layout} tab="testimonials" />
            </Card>
          </TabsContent>

          <TabsContent value="pages">
            {modern ? (
              <Card title="Contact page lists" description="What helps you answer an enquiry quickly.">
                <Text name="page_content.modern.owners_tell_us" label="What owners should send you" kind="lines" rows={5} />
                <p className="text-sm text-muted-foreground">The list for buyers and tenants is under Home sections → Enquiry form.</p>
              </Card>
            ) : null}
            <Card title="Headings and texts" description={COMPANY_HINT}>
              <Texts layout={layout} tab="pages" />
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

          <TabsContent value="seo">
            <Card
              title="How Google shows your website"
              description="Mention your city or area in the title, e.g. “Property Dealer in Gurugram”, so local searches find you. The text under the title on Google is the homepage sub-heading (Homepage tab)."
            >
              <Texts layout={layout} tab="seo" />
            </Card>
            <Card
              title="Google Search Console"
              description="Free from Google: it shows which searches find your website and tells Google about new pages. In Search Console add your website address as a “URL prefix” property, choose “HTML tag”, paste the tag here, save, then press Verify there. After that, submit sitemap.xml under Sitemaps."
            >
              <Text
                name="page_content.seo.google_verification"
                label="Verification tag or code"
                maxLength={300}
                placeholder='<meta name="google-site-verification" content="…" />'
                hint="Paste the whole tag or only the code inside content=“…”. Each website needs its own."
              />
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

const LINK_HINT = "Open the page on your website and copy the part after the domain, starting with /"
const COMPANY_HINT = "Type {company} wherever the company name should appear."

/** The parts only the modern layout has: home page sections, guides and common questions. */
function ModernTabs({ site, photos }: { site: SiteKey; photos: SiteSettings["page_content"]["photos"] }) {
  const photo = (field: (typeof CONTENT_PHOTOS)[number], label: string, hint: string) => (
    <SiteImageField
      key={field}
      site={site}
      field={field}
      label={label}
      hint={hint}
      path={photos[field]}
      fallbackNote="Showing a sample photo"
      className="aspect-4/3"
    />
  )

  return (
    <>
      <TabsContent value="sections">
        <Card title="Browse by type and budget">
          <Show section="browse" />
          <Texts layout="modern" tab="sections" prefix="browse_" />
          <div className="grid gap-5 sm:grid-cols-2">
            {PROPERTY_TYPES.map((t) => (
              <Text key={t} name={`page_content.modern.types.${t}`} label={`${PROPERTY_TYPE_LABELS[t]}: short text`} maxLength={120} />
            ))}
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            {TILE_PHOTOS.map((t) => photo(t, `${PROPERTY_TYPE_LABELS[t]} photo`, "Landscape works best. Saved as soon as it uploads."))}
          </div>
        </Card>
        <Card
          title="Budget buttons"
          description="The amounts where one budget ends and the next begins. The buttons are made from these. Leave a list empty to hide it."
        >
          <p className="text-sm font-medium">Buying</p>
          <ListEditor name="page_content.modern.buy_limits" itemLabel="Buying amount" addLabel="Add an amount" max={8} fields={AMOUNT} />
          <p className="text-sm font-medium">Monthly rent</p>
          <ListEditor name="page_content.modern.rent_limits" itemLabel="Rent amount" addLabel="Add an amount" max={8} fields={AMOUNT} />
        </Card>
        <Card title="How it works">
          <Show section="steps" />
          <Texts layout="modern" tab="sections" prefix="steps_" />
          <ListEditor
            name="page_content.modern.steps"
            itemLabel="Step"
            addLabel="Add a step"
            max={8}
            titleKey="title"
            fields={[
              { key: "title", label: "Title", maxLength: 60 },
              { key: "text", label: "Text", multiline: true, maxLength: 240 },
            ]}
          />
        </Card>
        <Card title="Services" description="What you offer. Remove anything your business does not do.">
          <Show section="services" />
          <Texts layout="modern" tab="sections" prefix="services_" />
          <ListEditor
            name="page_content.modern.services"
            itemLabel="Service"
            addLabel="Add a service"
            max={6}
            titleKey="title"
            fields={[
              { key: "title", label: "Title", maxLength: 60 },
              { key: "text", label: "Text", multiline: true, maxLength: 300 },
              { key: "points", label: "Points", kind: "lines", maxLength: 6000 },
              { key: "label", label: "Link text", placeholder: "See properties for sale", maxLength: 60 },
              { key: "href", label: "Link", placeholder: "/properties?listing=sale", hint: LINK_HINT, maxLength: 300 },
            ]}
          />
        </Card>
        <Card title="Loan calculator" description="Shown on the homepage, the Guides page and properties for sale.">
          <Show section="loan" />
          <Texts layout="modern" tab="sections" prefix="loan_" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Text name="page_content.modern.loan.price" label="Starting price (₹)" kind="money" />
            <Text name="page_content.modern.loan.down" label="Starting down payment (%)" kind="number" />
            <Text name="page_content.modern.loan.rate" label="Starting interest rate (% a year)" kind="number" />
            <Text name="page_content.modern.loan.years" label="Starting loan period (years)" kind="number" />
          </div>
        </Card>
        <Card title="Enquiry form" description="The last section of the homepage.">
          <Show section="enquiry" />
          <Texts layout="modern" tab="sections" prefix="enquiry_" />
          <Text
            name="page_content.modern.tell_us"
            label="What visitors should tell you"
            kind="lines"
            rows={5}
            hint="One per line. Also shown on the Contact page and when a search finds nothing."
          />
        </Card>
      </TabsContent>

      <TabsContent value="guides">
        <Card title="Guides page" description="Short articles for buyers and tenants. The first one is shown with the photo on the homepage.">
          <Show section="guides" />
          <Texts layout="modern" tab="guides" />
          {photo("guides", "Photo beside the first guide", "Landscape works best. Saved as soon as it uploads.")}
        </Card>
        <Card title="Guides">
          <ListEditor
            name="page_content.modern.guides"
            itemLabel="Guide"
            addLabel="Add a guide"
            max={30}
            titleKey="title"
            fields={[
              { key: "title", label: "Title", maxLength: 120 },
              { key: "summary", label: "Summary", multiline: true, maxLength: 240, hint: "One sentence, shown in lists and on Google." },
              { key: "intro", label: "Introduction", multiline: true, maxLength: 800 },
              {
                key: "show_on",
                label: "Suggest it on property pages",
                kind: "select",
                maxLength: 0,
                options: { none: "No", sale: "Properties for sale", rent: "Properties for rent", both: "All properties" },
              },
              {
                key: "slug",
                label: "Web address (optional)",
                maxLength: 80,
                hint: "Made from the title when empty. Changing it later breaks links people have already shared.",
              },
            ]}
            nested={(i) => (
              <ListEditor
                // The key makes the inner list follow its guide when guides are moved or removed.
                key={i}
                name={`page_content.modern.guides.${i}.sections`}
                itemLabel="Section"
                addLabel="Add a section"
                max={15}
                fields={[
                  { key: "heading", label: "Heading", maxLength: 120 },
                  { key: "text", label: "Text (optional)", multiline: true, maxLength: 2000 },
                  { key: "points", label: "Points (optional)", kind: "lines", maxLength: 6000 },
                ]}
              />
            )}
          />
        </Card>
      </TabsContent>

    </>
  )
}

/** Every single text of one tab, straight from the list in content-defaults.ts. */
function Texts({ layout, tab, prefix = "" }: { layout: Layout; tab: TextTab; prefix?: string }) {
  return Object.entries(TEXTS[layout])
    .filter(([key, d]) => d.tab === tab && key.startsWith(prefix))
    .map(([key, d]) => (
      <Text
        key={key}
        name={`page_content.${layout}.texts.${key}` as Path<SettingsInput>}
        label={d.long ? `${d.label} (optional)` : d.label}
        multiline={d.long}
        rows={2}
        maxLength={d.long ? 600 : 140}
      />
    ))
}

function Show({ section }: { section: ModernSection }) {
  const { control } = useFormContext<SettingsInput, unknown, SettingsData>()
  return (
    <FormField
      control={control}
      name={`page_content.modern.show.${section}`}
      render={({ field }) => (
        <FormItem className="flex items-center justify-between gap-4 rounded-lg border bg-background p-4">
          <div className="grid gap-1">
            <FormLabel>Show on the website</FormLabel>
            <FormDescription>Switching it off keeps your text.</FormDescription>
          </div>
          <FormControl>
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </FormControl>
        </FormItem>
      )}
    />
  )
}

/** lines: a list typed one per line. money: a number with the amount in words under it. */
type Kind = "text" | "lines" | "number" | "money" | "select"

function Text({
  name,
  label,
  hint,
  kind = "text",
  options,
  multiline,
  rows,
  ...input
}: {
  name: Path<SettingsInput>
  label: string
  hint?: string
  kind?: Kind
  options?: Record<string, string>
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
        const raw: unknown = field.value
        const value = typeof raw === "string" ? raw : ""
        const amount = typeof raw === "number" && Number.isFinite(raw) ? raw : null
        const help = kind === "money" ? (amount ? priceInWords(amount) : undefined) : (hint ?? (kind === "lines" ? "One per line." : undefined))
        return (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              {kind === "lines" ? (
                <Textarea
                  {...field}
                  value={Array.isArray(raw) ? raw.join("\n") : ""}
                  onChange={(e) => field.onChange(e.target.value.split("\n"))}
                  rows={rows ?? 4}
                />
              ) : kind === "number" || kind === "money" ? (
                <Input {...field} type="number" inputMode="decimal" step="any" value={amount ?? ""} onChange={(e) => field.onChange(e.target.valueAsNumber)} />
              ) : kind === "select" ? (
                <NativeSelect {...field} value={value}>
                  {Object.entries(options ?? {}).map(([key, text]) => (
                    <option key={key} value={key}>
                      {text}
                    </option>
                  ))}
                </NativeSelect>
              ) : multiline ? (
                <Textarea {...field} value={value} rows={rows} maxLength={input.maxLength} placeholder={input.placeholder} />
              ) : (
                <Input {...field} value={value} {...input} />
              )}
            </FormControl>
            {help ? <FormDescription>{help}</FormDescription> : null}
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

type ListField = {
  key: string
  label: string
  kind?: Kind
  options?: Record<string, string>
  hint?: string
  multiline?: boolean
  placeholder?: string
  maxLength: number
}
const AMOUNT: ListField[] = [{ key: "amount", label: "Amount (₹)", kind: "money", maxLength: 0 }]
const blankValue = (f: ListField) =>
  f.kind === "lines" ? [] : f.kind === "number" || f.kind === "money" ? 0 : f.kind === "select" ? Object.keys(f.options ?? {})[0] : ""

/** Add / remove / reorder rows of a repeatable section (stats, reasons, team, testimonials…). */
function ListEditor<N extends FieldArrayPath<SettingsInput>>({
  name,
  fields,
  itemLabel,
  addLabel,
  max,
  titleKey,
  nested,
}: {
  name: N
  fields: ListField[]
  itemLabel: string
  addLabel: string
  max: number
  /** For long rows: show only this field's text until the row is opened. */
  titleKey?: string
  /** A list inside each row (a guide's sections). */
  nested?: (index: number) => React.ReactNode
}) {
  const { control } = useFormContext<SettingsInput, unknown, SettingsData>()
  const { fields: rows, append, remove, move } = useFieldArray({ control, name })
  const blank = {
    ...Object.fromEntries(fields.map((f) => [f.key, blankValue(f)])),
    ...(nested ? { sections: [] } : {}),
  } as unknown as FieldArray<SettingsInput, N>
  const rowFields = (i: number) => (
    <>
      <div className={cn("clear-both grid gap-4", fields.length > 1 && !fields.some((f) => f.multiline) && "sm:grid-cols-2")}>
        {fields.map(({ key, ...f }) => (
          <Text key={key} name={`${name}.${i}.${key}` as Path<SettingsInput>} rows={3} {...f} maxLength={f.maxLength || undefined} />
        ))}
      </div>
      {nested ? <div className="mt-5">{nested(i)}</div> : null}
    </>
  )

  return (
    <div className={fields.length === 1 ? "grid items-start justify-items-start gap-4 sm:grid-cols-2 [&>fieldset]:w-full" : "space-y-4"}>
      {rows.map((row, i) => (
        <fieldset key={row.id} className="min-w-0 rounded-lg border bg-background p-4">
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
          {titleKey ? (
            <CollapsedRow path={`${name}.${i}`} titleKey={titleKey}>
              {rowFields(i)}
            </CollapsedRow>
          ) : (
            rowFields(i)
          )}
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

/** A long row folded behind its title. New rows start open, and a row with a problem opens by itself. */
function CollapsedRow({ path, titleKey, children }: { path: string; titleKey: string; children: React.ReactNode }) {
  const { control, getFieldState, formState } = useFormContext<SettingsInput, unknown, SettingsData>()
  const title = useWatch({ control, name: `${path}.${titleKey}` as Path<SettingsInput> }) as unknown as string
  const [open, setOpen] = useState(!title)
  const invalid = getFieldState(path as Path<SettingsInput>, formState).invalid
  return (
    <details open={open || invalid} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer rounded-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none">
        {title || "New"}
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  )
}

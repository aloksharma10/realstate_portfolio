// End-to-end check against the LOCAL stack: drives headless Chrome over the DevTools protocol (no test
// framework, no extra dependencies). Creates, publishes and deletes a test listing, sends an enquiry,
// changes a setting, and restores everything it touched.
//
//   pnpm db:start && pnpm seed:demo && pnpm build && pnpm start   # in one terminal
//   pnpm test:e2e [baseUrl=http://localhost:3000]                  # in another
//
// Needs Google Chrome (override the path with CHROME_PATH). Screenshots go to .e2e/.
import { spawn } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const BASE = process.argv[2] ?? "http://localhost:3000"
const OUT = resolve(".e2e")
const PHOTO1 = resolve("public/images/hero-demo.jpg")
const PHOTO2 = resolve("public/images/about-demo.jpg")
mkdirSync(OUT, { recursive: true })
const PROFILE = mkdtempSync(join(tmpdir(), "e2e-chrome-")) // throwaway browser profile, removed at the end
// .env.local, with anything set in the shell winning (as Next does), so a hosted .env.local can be overridden.
const env = {
  ...Object.fromEntries(
    readFileSync(".env.local", "utf8")
      .split("\n")
      .filter((l) => l.includes("=") && !l.startsWith("#"))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)])
  ),
  ...process.env,
}
const SITE = env.NEXT_PUBLIC_SITE || "main" // which website BASE is serving (src/lib/site.ts)
const SB = env.NEXT_PUBLIC_SUPABASE_URL
const SRK = env.SUPABASE_SERVICE_ROLE_KEY
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(SB)) {
  console.error(`Refusing to run: ${SB} is not a local Supabase. This script writes test data.`)
  process.exit(1)
}
const results = []
const check = (name, ok, detail = "") => {
  results.push({ name, ok: !!ok, detail })
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`)
}

// ---- service-role REST helpers (verification only) ----
const rest = async (path, init = {}) => {
  const r = await fetch(`${SB}${path}`, {
    ...init,
    headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  })
  const text = await r.text()
  return text ? JSON.parse(text) : null
}

// ---- launch Chrome ----
const chrome = spawn(
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--remote-debugging-port=9333", `--user-data-dir=${PROFILE}`, "--no-first-run", "--no-default-browser-check", "--window-size=1440,900", "about:blank"],
  { stdio: "ignore" }
)
let wsUrl
for (let i = 0; i < 60 && !wsUrl; i++) {
  await new Promise((r) => setTimeout(r, 250))
  try {
    const list = await (await fetch("http://127.0.0.1:9333/json/list")).json()
    wsUrl = list.find((t) => t.type === "page")?.webSocketDebuggerUrl
  } catch {}
}
if (!wsUrl) throw new Error("Chrome did not start")

const ws = new WebSocket(wsUrl)
await new Promise((r) => ws.addEventListener("open", r, { once: true }))
let seq = 0
const pending = new Map()
const listeners = []
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(msg.error.message))
    else resolve(msg.result)
  } else if (msg.method) listeners.forEach((l) => l(msg))
})
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
const consoleErrors = []
let currentPath = "about:blank"
listeners.push((m) => {
  if (m.method === "Runtime.exceptionThrown") consoleErrors.push(`[${currentPath}] ${m.params.exceptionDetails?.exception?.description?.split("\n")[0]}`)
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") consoleErrors.push(`[${currentPath}] ${m.params.entry.text} ${m.params.entry.url ?? ""}`)
})
await send("Page.enable")
await send("Runtime.enable")
await send("Log.enable")
await send("DOM.enable")

const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}
const waitFor = async (expr, timeout = 20000) => {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    try {
      const v = await evaluate(expr)
      if (v) return v
    } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  return null
}
const goto = async (path) => {
  currentPath = path
  await send("Page.navigate", { url: `${BASE}${path}` })
  await waitFor(`document.readyState === "complete" && location.href.startsWith(${JSON.stringify(BASE)})`)
  await new Promise((r) => setTimeout(r, 400))
}
const viewport = (width, height = 900, mobile = false) =>
  send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile })
const shot = async (name, full = false) => {
  await new Promise((r) => setTimeout(r, 900))
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 60, captureBeyondViewport: full })
  writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(data, "base64"))
}
const text = () => evaluate("document.body.innerText")
const fill = (selector, value) =>
  evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error("missing ${selector.replace(/"/g, "'")}");
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    el.focus();
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.blur();
    return true;
  })()`)
const clickText = (tag, label) =>
  evaluate(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(tag)})].find((b) => b.innerText.trim() === ${JSON.stringify(label)} || b.getAttribute("aria-label") === ${JSON.stringify(label)});
    if (!el) return false; el.click(); return true;
  })()`)

const original = (await rest(`/rest/v1/site_settings?id=eq.${SITE}&select=whatsapp_number,page_content`))[0]
// This website's arranged order, restored at the end (an empty list clears it).
const originalOrder = (await rest(`/rest/v1/properties?select=id&site_positions->>${SITE}=not.is.null&order=site_positions->${SITE}.asc`)).map((p) => p.id)
if (!original) throw new Error(`Save the "${SITE}" website's company details in /admin/settings before running this.`)
const outsider = { email: "e2e-visitor@parmar.local", password: "visitor-pass-123" }
const E2E_PHONE = "9810012345"

try {
  // ---------------- Public pages: screenshots ----------------
  for (const [w, h, mobile] of [[1440, 900, false], [768, 1024, false], [375, 812, true]]) {
    await viewport(w, h, mobile)
    await goto("/")
    await shot(`home-${w}`)
    await goto("/properties")
    await shot(`properties-${w}`)
    await goto("/properties/demo-4-bhk-villa-dlf-phase-5-gurgaon")
    await shot(`detail-${w}`)
  }
  await viewport(1440, 900)

  // WhatsApp link on the detail page carries the real data
  await goto("/properties/demo-4-bhk-villa-dlf-phase-5-gurgaon")
  const settings = await rest(`/rest/v1/site_settings?id=eq.${SITE}&select=whatsapp_number`)
  const waHref = await evaluate(`[...document.querySelectorAll("a[href*='wa.me']")].map(a => a.href)[0] ?? null`)
  check("detail: WhatsApp link (only if a number is set in settings)", settings[0].whatsapp_number ? waHref?.includes("4%20BHK") : waHref === null, waHref ?? "no number configured yet → no WhatsApp button")

  // Filters
  await goto("/properties?listing=rent")
  const rentText = await text()
  check("filter listing=rent shows rentals only", rentText.includes("Bright 2 BHK Apartment for Rent") && !rentText.includes("4 BHK Designer Villa"))
  await goto("/properties?q=golf")
  const golf = await text()
  check("search q=golf", golf.includes("3 BHK Apartment with Golf Course Views") && !golf.includes("Bright 2 BHK"))

  // Written content that only the modern layout has (starting content, src/lib/content-defaults.ts)
  if (SITE === "second") {
    await goto("/guides/papers-to-check-before-buying")
    check("guide page opens", (await text()).includes("Proof that the seller owns it"))
    await goto("/properties?type=plot&max=5000000")
    check("no results → enquiry form with the search filled in", (await evaluate(`document.querySelector("textarea[name=message]")?.value`)) === "I'm looking for: Plot up to ₹50 L.")
    await goto("/")
    const emiBefore = await evaluate(`document.querySelector("#emi-calculator output").textContent`)
    await evaluate(`(() => { const el = document.querySelectorAll("#emi-calculator input[type=range]")[3]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, "10"); el.dispatchEvent(new Event("input", { bubbles: true })) })()`)
    check("EMI calculator updates", await waitFor(`document.querySelector("#emi-calculator output").textContent === "₹99,189"`), `${emiBefore} → ${await evaluate(`document.querySelector("#emi-calculator output").textContent`)}`)
  }

  // ---------------- Non-admin is rejected ----------------
  await rest("/auth/v1/admin/users", { method: "POST", body: JSON.stringify({ ...outsider, email_confirm: true }) })
  await goto("/admin/login")
  await fill('input[name="email"]', outsider.email)
  await fill('input[name="password"]', outsider.password)
  await clickText("button", "Sign in")
  check("non-admin login rejected", await waitFor(`document.body.innerText.includes("not authorised")`))
  await goto("/admin")
  check("non-admin was signed out (bounced to login)", (await evaluate("location.pathname")) === "/admin/login")

  // ---------------- Admin login ----------------
  await fill('input[name="email"]', env.ADMIN_EMAIL)
  await fill('input[name="password"]', env.ADMIN_PASSWORD)
  await clickText("button", "Sign in")
  check("admin login → dashboard", await waitFor(`location.pathname === "/admin" && document.body.innerText.includes("Total listings")`))
  await shot("admin-dashboard-1440")

  // ---------------- Create property ----------------
  await goto("/admin/properties/new")
  await fill('input[name="title"]', "E2E Test Penthouse")
  await fill('textarea[name="description"]', "A test listing created by the automated end-to-end check. It has a terrace.")
  await fill('input[name="price"]', "12500000")
  await fill('input[name="city"]', "Gurgaon")
  await fill('input[name="locality"]', "Sector 42")
  const slug = await evaluate(`document.querySelector('input[name="slug"]').value`)
  check("slug auto-generated from title + locality", slug === "e2e-test-penthouse-sector-42", slug)
  check("price shown in words", (await text()).includes("1.25 Crore"))
  await clickText("button", "Save & add photos")
  check("create → the photos window opens on the same page", await waitFor(`document.querySelector('[role="dialog"]')?.innerText.includes("Add photos") && location.pathname === "/admin/properties/new"`))
  const row = (await rest(`/rest/v1/properties?slug=eq.${slug}&select=id,is_published,price`))[0]
  const propertyId = row?.id
  check("saved as draft with numeric price", row && row.is_published === false && Number(row.price) === 12500000, JSON.stringify(row))
  const PUBLISH_NOW = `[...document.querySelectorAll('[role="dialog"] button')].find(b => b.innerText.trim() === "Publish now")`
  check("Publish now waits for a photo", await evaluate(`(${PUBLISH_NOW})?.disabled === true`))
  await shot("admin-photos-window-1440")

  // ---------------- Upload 2 photos ----------------
  const { root } = await send("DOM.getDocument")
  const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: '[role="dialog"] input[type="file"]' })
  await send("DOM.setFileInputFiles", { nodeId, files: [PHOTO1, PHOTO2] })
  check("2 photos uploaded and shown", await waitFor(`document.querySelectorAll('[role="dialog"] ul li img').length === 2`, 40000))
  const imgs = await rest(`/rest/v1/property_images?property_id=eq.${propertyId}&select=id,storage_path,sort_order,blur_data_url,width&order=sort_order`)
  check("2 image rows with blur + dimensions", imgs.length === 2 && imgs.every((i) => i.blur_data_url?.startsWith("data:image/") && i.width > 0), imgs.map((i) => i.storage_path).join(", "))

  // Set second as cover → reorder RPC
  await clickText("button", "Set as cover")
  await new Promise((r) => setTimeout(r, 1500))
  const reordered = await rest(`/rest/v1/property_images?property_id=eq.${propertyId}&select=id&order=sort_order`)
  check("'Set as cover' reorders in the DB", reordered[0]?.id === imgs[1].id)

  // ---------------- Publish from the photos window ----------------
  check("Publish now is enabled once the photos are in", await waitFor(`(${PUBLISH_NOW})?.disabled === false`))
  await evaluate(`(${PUBLISH_NOW}).click()`)
  check("publish → back to the list with a toast", await waitFor(`location.pathname === "/admin/properties" && document.body.innerText.includes("Published — it is now live")`))

  // ---------------- The edit form still saves ----------------
  await goto(`/admin/properties/${propertyId}/edit`)
  const formSwitch = (label) => `[...document.querySelectorAll('[role="switch"]')].find(s => s.closest('[data-slot="form-item"]')?.innerText.includes(${JSON.stringify(label)}))`
  check("edit page shows it as published", await waitFor(`(${formSwitch("Published")})?.getAttribute("aria-checked") === "true"`))
  await evaluate(`(${formSwitch("Featured")}).click()`)
  check("changing a switch marks the form dirty", await waitFor(`!document.querySelector('[inert] button[type="submit"]')`))
  await clickText("button", "Save changes")
  check("edit + save → toast", await waitFor(`document.body.innerText.includes("Changes saved")`))
  await new Promise((r) => setTimeout(r, 800))
  await shot("admin-edit-1440", true)
  await viewport(375, 812, true)
  await shot("admin-edit-375")
  await viewport(1440, 900)

  // Public page now live
  const pub = await fetch(`${BASE}/properties/${slug}`)
  const pubHtml = await pub.text()
  check("published property is live on the public site", pub.status === 200 && pubHtml.includes("E2E Test Penthouse") && !pubHtml.includes('content="noindex"'))
  const list = await (await fetch(`${BASE}/properties?q=penthouse`)).text()
  check("appears in /properties search", list.includes("E2E Test Penthouse"))

  // ---------------- Enquiry from the property page ----------------
  await goto(`/properties/${slug}`)
  await fill('input[name="name"]', "E2E Visitor")
  await fill('input[name="phone"]', E2E_PHONE)
  await fill('textarea[name="message"]', "Is the terrace private?")
  await clickText("button", "Send enquiry")
  await waitFor(`document.body.innerText.toLowerCase().includes("thank")`)
  const enq = await rest(`/rest/v1/enquiries?phone=eq.${E2E_PHONE}&select=property_id,source,status,site`)
  check("enquiry stored, linked to the property and this website", enq[0]?.property_id === propertyId && enq[0]?.source === "property" && enq[0]?.site === SITE, JSON.stringify(enq[0]))
  await goto("/admin/enquiries")
  check("enquiry visible in admin inbox", (await text()).includes("E2E Visitor"))
  await clickText("button", "Mark handled")
  await new Promise((r) => setTimeout(r, 1500))
  const handled = await rest(`/rest/v1/enquiries?phone=eq.${E2E_PHONE}&select=status`)
  check("mark handled", handled[0]?.status === "handled")
  await shot("admin-enquiries-1440")

  // ---------------- Duplicate slug ----------------
  await goto("/admin/properties/new")
  await fill('input[name="title"]', "E2E Test Penthouse")
  await fill('textarea[name="description"]', "Duplicate to check the friendly slug error message.")
  await fill('input[name="city"]', "Gurgaon")
  await fill('input[name="locality"]', "Sector 42")
  await clickText("button", "Save & add photos")
  check("duplicate slug → friendly error", await waitFor(`document.body.innerText.includes("already used")`))
  await fill('input[name="slug"]', "e2e-draft-only")
  await clickText("button", "Save & add photos")
  await waitFor(`!!document.querySelector('[role="dialog"]')`)
  await clickText("button", "Save as draft")
  await waitFor(`location.pathname === "/admin/properties"`)
  const draft = (await rest(`/rest/v1/properties?slug=eq.e2e-draft-only&select=is_published`))[0]
  check("photos window: Save as draft → back to the list, still a draft", (await evaluate("location.pathname")) === "/admin/properties" && draft?.is_published === false)

  // ---------------- Unpublish → not found ----------------
  await goto("/admin/properties?q=penthouse")
  await shot("admin-properties-1440")
  await evaluate(`document.querySelector('[role="switch"][aria-checked="true"]').click()`)
  await waitFor(`document.body.innerText.includes("Unpublished")`)
  const gone = await (await fetch(`${BASE}/properties/${slug}`)).text()
  check("unpublished → public page shows not-found + noindex", gone.includes('content="noindex"') && !gone.includes("Is the terrace private"))

  // ---------------- Delete → files removed ----------------
  // Radix menus open on pointerdown (a bare .click() does nothing)
  await evaluate(`(() => { const b = document.querySelector('button[aria-label="Actions for E2E Test Penthouse"]'); b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" })); return true })()`)
  await waitFor(`[...document.querySelectorAll('[role="menuitem"]')].some(m => m.innerText.includes("Delete"))`)
  await evaluate(`[...document.querySelectorAll('[role="menuitem"]')].find(m => m.innerText.includes("Delete")).click()`)
  await waitFor(`!!document.querySelector('[role="alertdialog"]')`)
  await clickText("button", "Delete property")
  check("delete → toast", await waitFor(`document.body.innerText.includes("was deleted")`))
  const leftRows = await rest(`/rest/v1/properties?id=eq.${propertyId}&select=id`)
  const leftFiles = await rest(`/storage/v1/object/list/property-images`, { method: "POST", body: JSON.stringify({ prefix: `properties/${propertyId}`, limit: 10 }) })
  check("row and storage files removed", leftRows.length === 0 && Array.isArray(leftFiles) && leftFiles.length === 0, `files left: ${JSON.stringify(leftFiles)}`)

  // ---------------- Arrange order (this website only) ----------------
  const other = SITE === "main" ? "second" : "main"
  const positions = (site) => rest(`/rest/v1/properties?select=id,pos:site_positions->${site}&order=id`)
  const otherBefore = JSON.stringify(await positions(other))
  await goto("/admin/properties/arrange")
  await waitFor(`document.querySelectorAll("ol li").length > 1`)
  const arranged = () => evaluate(`[...document.querySelectorAll("ol li p.font-medium")].map(p => p.innerText)`)
  const before = await arranged()
  await evaluate(`document.querySelector('ol li button[aria-label$=" down"]').click()`)
  check("arrange: the arrows move a listing", (await arranged())[1] === before[0], (await arranged()).slice(0, 2).join(" | "))
  await clickText("button", "Save order")
  check("arrange: order saved", await waitFor(`document.body.innerText.includes("Order saved for")`))
  const listHtml = await (await fetch(`${BASE}/properties`)).text()
  const firstSlug = listHtml.match(/href="\/properties\/([a-z0-9-]+)"/)?.[1]
  const firstTitle = (await rest(`/rest/v1/properties?slug=eq.${firstSlug}&select=title`))[0]?.title
  check("arrange: the Properties page follows the new order", firstTitle === before[1], `${firstTitle} (expected ${before[1]})`)
  check("arrange: the other website's order is untouched", JSON.stringify(await positions(other)) === otherBefore)
  await shot("admin-arrange-1440")
  // Leave with an unsaved move: the browser's "unsaved changes" warning must fire (checked at the end).
  await evaluate(`document.querySelector('ol li button[aria-label$=" down"]').click()`)

  // ---------------- Settings save ----------------
  await goto("/admin/settings")
  // Radix tabs activate on mousedown
  await evaluate(`(() => { const t = [...document.querySelectorAll('[role="tab"]')].find(t => t.innerText.trim() === "Contact"); t.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })); return true })()`)
  await waitFor(`!!document.querySelector('input[name="whatsapp_number"]')`)
  await fill('input[name="whatsapp_number"]', "+91 98100 00000")
  await clickText("button", "Save settings")
  check("settings save", await waitFor(`document.body.innerText.includes("Settings saved")`))
  // Stale-while-revalidate may serve one stale copy; poll a few times. Every response must be a 200.
  const statuses = []
  let fresh = false
  for (let i = 0; i < 8 && !fresh; i++) {
    const r = await fetch(`${BASE}/properties/demo-4-bhk-villa-dlf-phase-5-gurgaon`)
    statuses.push(r.status)
    fresh = r.status === 200 && (await r.text()).includes("wa.me/919810000000")
    if (!fresh) await new Promise((r) => setTimeout(r, 1000))
  }
  check("listing page picks up the new WhatsApp number (updateTag)", fresh && statuses.every((c) => c === 200), `statuses ${statuses.join(",")}`)
  const others = await Promise.all(["/", "/properties", "/about", "/contact", "/properties/demo-3-bhk-apartment-golf-course-road-gurgaon"].map(async (p) => `${p}:${(await fetch(BASE + p)).status}`))
  check("other pages still 200 after the settings change", others.every((o) => o.endsWith(":200")), others.join(" "))
  await shot("admin-settings-1440")

  // ---------------- "Send enquiry" saves AND opens WhatsApp with the visitor's words (a number is set now) ----------------
  await goto("/contact")
  await fill('input[name="name"]', "E2E Visitor")
  await fill('input[name="phone"]', E2E_PHONE)
  await fill('textarea[name="message"]', "Do you have plots near the metro? 50% down")
  // A real mouse click: browsers only allow a new tab from an actual user action, so a scripted .click() would not prove it
  const sendBtn = `[...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Send enquiry")`
  await evaluate(`${sendBtn}.scrollIntoView({ block: "center" })`)
  // Smooth scrolling moves it for a moment: click once it has stopped and is really under the pointer
  const box = await waitFor(`(() => { const b = ${sendBtn}, r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const still = window.__sendY === y; window.__sendY = y; return still && b.contains(document.elementFromPoint(x, y)) ? { x, y } : null })()`)
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 })
  let chat
  for (let i = 0; i < 40 && !chat; i++) {
    await new Promise((r) => setTimeout(r, 250))
    chat = (await (await fetch("http://127.0.0.1:9333/json/list")).json()).find((t) => t.type === "page" && /wa\.me|whatsapp\.com/.test(t.url))
  }
  const chatText = chat ? new URL(chat.url).searchParams.get("text") : null
  check(
    "send enquiry opens WhatsApp to the business with the typed message",
    !!chat && chat.url.includes("919810000000") && chatText?.startsWith("Do you have plots near the metro? 50% down") && chatText.includes("Name: E2E Visitor"),
    chat?.url.slice(0, 160)
  )
  if (chat) await fetch(`http://127.0.0.1:9333/json/close/${chat.id}`)
  await waitFor(`document.body.innerText.toLowerCase().includes("thank")`)
  const contactEnq = await rest(`/rest/v1/enquiries?phone=eq.${E2E_PHONE}&source=eq.contact&select=message,site`)
  check("…and the same click saves the enquiry", contactEnq.length === 1 && contactEnq[0].site === SITE && contactEnq[0].message.startsWith("Do you have plots"), JSON.stringify(contactEnq))
  check("…with a way back to WhatsApp if it was blocked", (await text()).includes("WhatsApp did not open?"))
  await goto("/admin/settings")
  await evaluate(`(() => { const t = [...document.querySelectorAll('[role="tab"]')].find(t => t.innerText.trim() === "Contact"); t.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })); return true })()`)
  await waitFor(`!!document.querySelector('input[name="whatsapp_number"]')`)

  // "Discard" is there exactly while something is unsaved. A toast would not do: an older one may still be showing.
  const unsaved = `[...document.querySelectorAll("button")].some((b) => b.innerText.trim() === "Discard")`
  const saveSettings = async () => (await waitFor(unsaved)) && (await clickText("button", "Save settings")) && (await waitFor(`!(${unsaved})`))

  // Put the setting back through the UI, so the public pages' cache is invalidated too
  await fill('input[name="whatsapp_number"]', original.whatsapp_number ?? "")
  check("setting restored", await saveSettings())

  // ---------------- Page content is edited in Settings, not in code ----------------
  const openTab = (label) =>
    evaluate(`(() => { const t = [...document.querySelectorAll('[role="tab"]')].find(t => t.innerText.trim() === ${JSON.stringify(label)}); t.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })); return true })()`)
  const pageHas = async (path, wanted, present = true) => {
    for (let i = 0; i < 8; i++) {
      const html = await (await fetch(BASE + path)).text()
      if (html.includes(wanted) === present) return true
      await new Promise((r) => setTimeout(r, 1000))
    }
    return false
  }
  const heading = `[name="page_content.${SITE === "second" ? "modern" : "classic"}.texts.contact_title"]`
  await openTab("Other pages")
  await waitFor(`!!document.querySelector('${heading}')`)
  const headingBefore = await evaluate(`document.querySelector('${heading}').value`)
  await fill(heading, "E2E heading for {company}")
  await saveSettings()
  check("a heading changed in Settings shows on the website", await pageHas("/contact", "E2E heading for "))
  await fill(heading, headingBefore)
  await saveSettings()
  check("…and changes back", await pageHas("/contact", "E2E heading for ", false))

  // ---------------- Google & SEO: site icon, favicon upload, Search Console tag, common questions ----------------
  const png = async (path) => {
    const r = await fetch(BASE + path)
    return { type: r.headers.get("content-type"), bytes: Buffer.from(await r.arrayBuffer()) }
  }
  const iconIs = async (wanted, same = true) => {
    for (let i = 0; i < 10; i++) {
      if ((await png("/icon")).bytes.equals(wanted.bytes) === same) return true
      await new Promise((r) => setTimeout(r, 1000))
    }
    return false
  }
  const homeHtml = await (await fetch(BASE + "/")).text()
  const iconLinks = homeHtml.match(/<link rel="(?:shortcut icon|icon|apple-touch-icon)"[^>]*>/g) ?? []
  check("the page names one site icon and one Apple icon, both generated (no default favicon.ico)", iconLinks.length === 2 && iconLinks.every((l) => /href="\/(icon|apple-icon)\?/.test(l)), iconLinks.join(" "))
  const monogram = await png("/icon")
  check("site icon: a square 192px PNG", monogram.type === "image/png" && monogram.bytes.readUInt32BE(16) === 192 && monogram.bytes.readUInt32BE(20) === 192)
  check("/favicon.ico gives the same icon", (await png("/favicon.ico")).bytes.equals(monogram.bytes))
  const appleIcon = await png("/apple-icon")
  check("Apple home-screen icon: a 180px PNG", appleIcon.type === "image/png" && appleIcon.bytes.readUInt32BE(16) === 180)
  check("homepage tells Google the site name (WebSite data)", homeHtml.includes('"@type":"WebSite"') && homeHtml.includes('"@id":"'))
  check("common questions are on the homepage and the Contact page", (await pageHas("/", "How do I arrange a visit?")) && (await pageHas("/contact", "How do I arrange a visit?")))

  await openTab("Company")
  const favField = `[...document.querySelectorAll("span")].find((s) => s.innerText.trim() === "Favicon (site icon)")?.parentElement`
  await waitFor(`!!${favField}?.querySelector('input[type="file"]')`)
  await evaluate(`${favField}.querySelector('input[type="file"]').setAttribute("data-e2e", "favicon")`)
  const { root: settingsRoot } = await send("DOM.getDocument")
  const { nodeId: favNode } = await send("DOM.querySelector", { nodeId: settingsRoot.nodeId, selector: '[data-e2e="favicon"]' })
  await send("DOM.setFileInputFiles", { nodeId: favNode, files: [PHOTO2] })
  check("favicon uploads in Settings", await waitFor(`document.body.innerText.includes("Favicon (site icon) updated.")`, 40000))
  const favPath = (await rest(`/rest/v1/site_settings?id=eq.${SITE}&select=page_content`))[0]?.page_content?.photos?.favicon
  check("…is saved with the site's photos, as a PNG", /^site\/[0-9a-f-]{36}\.png$/.test(favPath ?? ""), favPath)
  check("…and becomes the site icon", await iconIs(monogram, false))
  // A blank 192px PNG is well under 1 KB; the photo drawn in it is tens of KB.
  const uploadedIcon = await png("/icon")
  check("…drawn, not blank", uploadedIcon.bytes.length > 4000, `${uploadedIcon.bytes.length} bytes`)
  await waitFor(`!![...${favField}.querySelectorAll("button")].find((b) => b.innerText.trim() === "Remove")`)
  await evaluate(`[...${favField}.querySelectorAll("button")].find((b) => b.innerText.trim() === "Remove").click()`)
  check("removing it brings back the first-letter icon", await iconIs(monogram))
  const favLeft = await rest(`/storage/v1/object/list/property-images`, { method: "POST", body: JSON.stringify({ prefix: "site", search: favPath?.slice(5) ?? "-", limit: 10 }) })
  check("…and deletes the file", Array.isArray(favLeft) && favLeft.length === 0, JSON.stringify(favLeft))

  const verification = '[name="page_content.seo.google_verification"]'
  await openTab("Google & SEO")
  await waitFor(`!!document.querySelector('${verification}')`)
  await fill(verification, '<meta name="google-site-verification" content="e2e-Code_123" />')
  await saveSettings()
  check("Search Console tag pasted in Settings is printed on the homepage", await pageHas("/", 'name="google-site-verification" content="e2e-Code_123"'))
  await fill(verification, "")
  await saveSettings()
  check("…and is gone once cleared", await pageHas("/", "google-site-verification", false))

  if (SITE !== "second") {
    // Size and weight of the company name and headline are chosen in Settings too
    const pick = (name, value) =>
      evaluate(`(() => { const el = document.querySelector('[name="page_content.look.${name}"]');
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(el, ${JSON.stringify(value)});
        el.dispatchEvent(new Event("change", { bubbles: true })); return true })()`)
    await openTab("Company")
    await waitFor(`!!document.querySelector('[name="page_content.look.logo_size"]')`)
    await pick("logo_size", "xl")
    await openTab("Homepage")
    await waitFor(`!!document.querySelector('[name="page_content.look.heading_weight"]')`)
    await pick("heading_weight", "semibold")
    await saveSettings()
    check("company name size chosen in Settings shows in the header", await pageHas("/", "font-size:min(2rem, 5.75vw)"))
    check("headline weight chosen in Settings shows on the homepage", await pageHas("/", "font-weight:600"))
    await pick("heading_weight", "medium")
    await openTab("Company")
    await waitFor(`!!document.querySelector('[name="page_content.look.logo_size"]')`)
    await pick("logo_size", "m")
    await saveSettings()
    check("…and both change back", (await pageHas("/", "font-size:min(2rem, 5.75vw)", false)) && (await pageHas("/", "font-weight:600", false)))
  }

  if (SITE === "second") {
    await openTab("Guides")
    await waitFor(`!!document.querySelector('[name="page_content.modern.guides.0.title"]')`)
    const n = await evaluate(`document.querySelectorAll('[name^="page_content.modern.guides."][name$=".title"]').length`)
    const g = `page_content.modern.guides.${n}`
    await clickText("button", "Add a guide")
    await waitFor(`!!document.querySelector('[name="${g}.title"]')`)
    await fill(`[name="${g}.title"]`, "E2E Home Loan Basics")
    await fill(`[name="${g}.summary"]`, "Written by the automated check.")
    await evaluate(`[...document.querySelector('[name="${g}.title"]').closest("fieldset").querySelectorAll("button")].find((b) => b.innerText.trim() === "Add a section").click()`)
    await waitFor(`!!document.querySelector('[name="${g}.sections.0.heading"]')`)
    await fill(`[name="${g}.sections.0.heading"]`, "E2E first section")
    await fill(`[name="${g}.sections.0.points"]`, "Point one\n\nPoint two")
    await saveSettings()
    check("a guide written in Settings gets its own page", await pageHas("/guides/e2e-home-loan-basics", "E2E first section"))
    check("…and is linked from the Guides page", await pageHas("/guides", "/guides/e2e-home-loan-basics"))
    await clickText("button", `Remove guide ${n + 1}`)
    await saveSettings()
    check("…and a removed guide is gone", await pageHas("/guides/e2e-home-loan-basics", "E2E first section", false))
  }

  // ---------------- Reduced motion: content visible ----------------
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] })
  await goto("/")
  await evaluate("window.scrollTo(0, document.body.scrollHeight)")
  await new Promise((r) => setTimeout(r, 800))
  const hidden = await evaluate(`[...document.querySelectorAll("main *")].filter(el => el.children.length === 0 && el.innerText?.trim() && getComputedStyle(el).opacity === "0").length`)
  check("reduced motion: no text left invisible", hidden === 0, `${hidden} invisible text nodes`)
} catch (e) {
  check("script crashed", false, e.stack)
} finally {
  // The unsaved-changes guard firing when the script leaves a dirty form is expected, not an error.
  const realErrors = consoleErrors.filter((e) => !e.includes("beforeunload"))
  check("no uncaught browser errors", realErrors.length === 0, realErrors.slice(0, 12).join(" | "))
  check("unsaved-changes guard fired when leaving the dirty form", consoleErrors.some((e) => e.includes("beforeunload")))
  ws.close()
  const exited = new Promise((r) => chrome.once("exit", r))
  chrome.kill()
  await exited
  rmSync(PROFILE, { recursive: true, force: true })
  // Restore what the run changed. The test listing deletes itself in the "Delete" step; if the run
  // crashed before that, remove it here (files first, then the row).
  for (const p of (await rest("/rest/v1/properties?slug=like.e2e-*&select=id")) ?? []) {
    const files = await rest("/storage/v1/object/list/property-images", { method: "POST", body: JSON.stringify({ prefix: `properties/${p.id}`, limit: 100 }) })
    const prefixes = (files ?? []).map((f) => `properties/${p.id}/${f.name}`)
    if (prefixes.length) await rest("/storage/v1/object/property-images", { method: "DELETE", body: JSON.stringify({ prefixes }) })
    await rest(`/rest/v1/properties?id=eq.${p.id}`, { method: "DELETE" })
  }
  await rest(`/rest/v1/enquiries?phone=eq.${E2E_PHONE}`, { method: "DELETE" })
  await rest("/rest/v1/rpc/set_site_order", { method: "POST", body: JSON.stringify({ p_site: SITE, p_property_ids: originalOrder }) })
  // A crash between the favicon upload and its removal would leave the test file in storage.
  const favLeftover = (await rest(`/rest/v1/site_settings?id=eq.${SITE}&select=page_content`))?.[0]?.page_content?.photos?.favicon
  if (favLeftover && favLeftover !== original.page_content?.photos?.favicon)
    await rest("/storage/v1/object/property-images", { method: "DELETE", body: JSON.stringify({ prefixes: [favLeftover] }) })
  // Matters after a crash before the UI restore: a direct write skips cache invalidation, so the public
  // pages may show test values until their cache expires or the server restarts.
  await rest(`/rest/v1/site_settings?id=eq.${SITE}`, { method: "PATCH", body: JSON.stringify(original) })
  const users = await rest("/auth/v1/admin/users?per_page=1000")
  for (const u of users?.users?.filter((u) => u.email === outsider.email) ?? []) await rest(`/auth/v1/admin/users/${u.id}`, { method: "DELETE" })
  const failed = results.filter((r) => !r.ok).length
  console.log(`\n${results.length - failed}/${results.length} checks passed`)
  process.exit(failed ? 1 : 0)
}

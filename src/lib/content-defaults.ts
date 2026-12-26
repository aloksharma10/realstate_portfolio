/*
 * Starting content for both websites. Everything here is only what a site shows until the owner changes it in
 * Admin → Settings; after that the database wins (site_settings.page_content). src/lib/validations/content.ts turns these
 * into the checks and the admin form.
 *
 * Rules for editing: say only what the website or the law actually does. No reviews, client numbers, years in
 * business or awards here. "{company}" is replaced with the company name, in owner-written text too.
 */
import type { PropertyType } from "./constants.ts"

export type TextTab = "company" | "homepage" | "sections" | "guides" | "questions" | "about" | "pages" | "testimonials" | "seo"
/** One editable text: where it is edited, its label there, and its starting value. `long` ones may be left empty. */
export type TextDef = { tab: TextTab; label: string; value: string; long?: true }

const line = (tab: TextTab, label: string, value: string): TextDef => ({ tab, label, value })
const long = (tab: TextTab, label: string, value: string): TextDef => ({ tab, label, value, long: true })

const SEO_TAGLINE = line("seo", "Title on Google, after the company name", "Homes, Villas & Commercial Property")

/** Headings and single texts of the modern layout. A new entry here appears in the admin form by itself. */
export const MODERN_TEXTS = {
  seo_tagline: SEO_TAGLINE,
  home_featured_title: line("homepage", "Heading above featured properties", "Featured properties"),
  home_newest_title: line("homepage", "Heading above the newest properties (when none is featured)", "Newest properties"),
  browse_title: line("sections", "Heading", "Browse by property type"),
  browse_text: long("sections", "Text", "Pick a type to see what is available to buy or rent."),
  browse_buy_title: line("sections", "Heading above the buying budgets", "Buy by budget"),
  browse_rent_title: line("sections", "Heading above the rent budgets", "Rent by monthly budget"),
  steps_title: line("sections", "Heading", "How it works"),
  services_title: line("sections", "Heading", "Whether you're buying, renting or selling"),
  loan_title: line("sections", "Heading", "Work out your monthly payment"),
  loan_text: long("sections", "Text", "Move the sliders to see what a home loan could cost each month."),
  loan_note: long("sections", "Small print", "An estimate to help you plan. Your lender sets the actual rate, and its fees are extra."),
  loan_property_title: line("sections", "Heading on a property's page", "Monthly payment on a home loan"),
  enquiry_title: line("sections", "Heading", "Tell us what you're looking for"),
  enquiry_text: long("sections", "Text", "Haven't found the right place? A few details help us suggest properties that fit."),
  guides_title: line("guides", "Heading", "Guides for buyers and tenants"),
  guides_text: long("guides", "Text", "Short, practical reads for before you sign or pay."),
  guides_note: long(
    "guides",
    "Note under every guide",
    "General information, checked in December 2026. It is not legal or tax advice. Rules and rates differ between states and change over time, so confirm them with a lawyer or the government website before you act."
  ),
  guides_property_title: line("guides", "Heading on a property's page", "Before you visit"),
  faq_title: line("questions", "Heading", "Common questions"),
  about_title: line("about", "Heading of the About page", "About {company}"),
  about_mission_title: line("about", "Heading above the mission", "Our mission"),
  about_values_title: line("about", "Heading above the values", "What we value"),
  about_team_title: line("about", "Heading above the team", "The people you'll work with"),
  about_facts_title: line("about", "Heading above the listing promises", "What you get with every listing"),
  why_title: line("about", "Heading above “Why choose us”", "Why choose {company}"),
  testimonials_title: line("testimonials", "Heading", "What clients say"),
  listings_title: line("pages", "Properties page: heading", "Properties for sale and rent"),
  listings_text: long("pages", "Properties page: text", "Filter by city, type and budget. Open a listing for all its photos and details."),
  listings_empty_title: line("pages", "Before there are any properties: heading", "New listings are on their way"),
  listings_empty_text: long("pages", "Before there are any properties: text", "Tell us what you're looking for and we'll let you know when something fits."),
  listings_none_title: line("pages", "Search finds nothing: heading", "No properties match these filters"),
  listings_none_text: long("pages", "Search finds nothing: text", "Try a wider search, or tell us what you need and we'll let you know what we have."),
  property_similar_title: line("pages", "Property page: heading above similar properties", "Similar properties"),
  contact_title: line("pages", "Contact page: heading", "Contact us"),
  contact_text: long("pages", "Contact page: text", "Ask about a property, arrange a visit, or tell us about one you want to sell or let."),
  contact_buyers_title: line("pages", "Contact page: heading for buyers and tenants", "Looking for a place? Tell us"),
  contact_owners_title: line("pages", "Contact page: heading for owners", "Selling or letting? Send us"),
  contact_form_title: line("pages", "Contact page: heading above the form", "Send an enquiry"),
  contact_form_text: long("pages", "Contact page: text above the form", "Only your name and phone number are required."),
  cta_title: line("pages", "Contact band at the end of pages: heading", "Haven't found the right place?"),
  cta_text: long("pages", "Contact band at the end of pages: text", "Tell us your budget and preferred area, and we'll suggest properties that fit."),
  footer_text: long("pages", "Footer: text under the logo", "Homes, plots and commercial property to buy and rent."),
  footer_note: long("pages", "Footer: small print", "Prices and availability can change. Please confirm the details before deciding."),
} satisfies Record<string, TextDef>

/** Headings and single texts of the classic layout. */
export const CLASSIC_TEXTS = {
  seo_tagline: SEO_TAGLINE,
  home_featured_label: line("homepage", "Small label above featured properties", "Featured"),
  home_newest_label: line("homepage", "Small label when none is featured", "Latest listings"),
  home_listings_title: line("homepage", "Heading above the properties", "Selected properties"),
  home_listings_text: long("homepage", "Text above the properties", "A curated look at homes and spaces currently in our portfolio."),
  home_about_label: line("homepage", "About section: small label", "About us"),
  home_about_title: line("homepage", "About section: heading", "A considered approach to buying, selling and renting property"),
  why_label: line("homepage", "Why choose us: small label", "Why choose us"),
  why_title: line("homepage", "Why choose us: heading", "Advice you can trust, from first visit to handover"),
  faq_label: line("questions", "Small label", "Good to know"),
  faq_title: line("questions", "Heading", "Common questions"),
  testimonials_label: line("testimonials", "Small label", "Client stories"),
  testimonials_title: line("testimonials", "Heading", "What our clients say"),
  about_label: line("about", "Small label", "About us"),
  about_title: line("about", "Heading of the About page", "The story behind {company}"),
  about_story_label: line("about", "Story: small label", "Who we are"),
  about_story_title: line("about", "Story: heading", "Real estate advice built on trust"),
  about_mission_title: line("about", "Heading above the mission", "Our mission"),
  about_team_label: line("about", "Team: small label", "Our team"),
  about_team_title: line("about", "Team: heading", "The people you'll work with"),
  listings_label: line("pages", "Properties page: small label", "Our portfolio"),
  listings_title: line("pages", "Properties page: heading", "Properties for sale and rent"),
  listings_text: long("pages", "Properties page: text", "Every listing is personally verified by our team. Filter by location, budget and property type."),
  listings_none_title: line("pages", "Search finds nothing: heading", "No properties match these filters"),
  listings_none_text: long("pages", "Search finds nothing: text", "Try widening your search — or tell us what you are looking for and we will shortlist options for you."),
  contact_label: line("pages", "Contact page: small label", "Contact"),
  contact_title: line("pages", "Contact page: heading", "Let's talk about your next property"),
  contact_text: long("pages", "Contact page: text", "Send us a message and we'll get back to you — or reach us directly on WhatsApp or phone."),
  contact_direct_title: line("pages", "Contact page: heading above the phone and email", "Reach us directly"),
  contact_direct_text: long("pages", "Contact page: text above the phone and email", "We are happy to answer questions, arrange site visits and share details of new listings."),
  contact_form_title: line("pages", "Contact page: heading above the form", "Send an enquiry"),
  contact_form_text: long("pages", "Contact page: text above the form", "Your name and phone number are required — everything else is optional."),
  cta_label: line("pages", "Contact band at the end of pages: small label", "Let's talk"),
  cta_title: line("pages", "Contact band at the end of pages: heading", "Looking for something specific? Tell us what you need."),
  cta_text: long("pages", "Contact band at the end of pages: text", "Share your budget and preferred location — we will shortlist properties that fit."),
  footer_note: long("pages", "Footer: small print", "Prices and availability are subject to change. Please confirm details before making decisions."),
} satisfies Record<string, TextDef>

/** Used while the matching field in Settings is empty, and shown there in grey. */
export const FALLBACK = {
  classic: { hero_heading: "Find a home that fits the way you live", hero_description: "", about_description: "" },
  modern: {
    hero_heading: "Find your next home",
    hero_description:
      "Apartments, villas, builder floors, plots and offices to buy or rent. Compare photos, prices and details, then ask us before you visit.",
    about_description: [
      "{company} helps people buy, sell and rent homes and commercial property.",
      "Looking for a place takes long enough without missing details and wasted trips. So each listing here puts the photos, the area, the rooms and the location in one place, with the price wherever the owner allows it.",
      "When something looks right, send an enquiry from its page. We'll know which property you mean, answer your questions and arrange a time to see it.",
    ].join("\n\n"),
  },
}

export const POPULAR = [
  { label: "Apartments for sale", href: "/properties?type=apartment&listing=sale" },
  { label: "Homes under ₹1 Cr", href: "/properties?listing=sale&max=10000000" },
  { label: "Offices for rent", href: "/properties?type=office&listing=rent" },
]

export const TYPE_COPY: Record<PropertyType, string> = {
  apartment: "Flats in societies and towers, from compact 1 BHKs to large family homes.",
  villa: "Private homes with outdoor space.",
  independent_house: "A whole house on its own plot.",
  builder_floor: "One full floor of a low-rise building.",
  plot: "Land to build on now or hold for later.",
  office: "Furnished and bare-shell workspaces.",
  shop: "Street-facing shops and showrooms.",
  commercial: "Larger spaces for business use.",
}

/** Where one budget ends and the next begins, in rupees. The buttons and their labels are made from these. */
export const BUY_LIMITS = [5_000_000, 10_000_000, 20_000_000, 50_000_000]
export const RENT_LIMITS = [20_000, 50_000, 100_000]

/** What the loan calculator starts with (a property's own page uses that property's price). */
export const LOAN = { price: 10_000_000, down: 20, rate: 8.5, years: 20 }

export const STEPS = [
  { title: "Search", text: "Filter by city, property type and budget. Each listing shows its photos and key details." },
  { title: "Ask", text: "Send an enquiry from the listing page. It tells us exactly which property you mean." },
  { title: "Visit", text: "Agree a time and see it for yourself. Take our site visit checklist with you." },
  { title: "Decide", text: "Compare your options, agree the price and check the papers before you pay anything." },
]

export const SERVICES = [
  {
    title: "Buying",
    text: "Shortlist from photos and full details, then visit only the places worth your time.",
    points: ["Price, area and rooms on the listing", "Work out the monthly loan payment", "Know which papers to ask for"],
    label: "See properties for sale",
    href: "/properties?listing=sale",
  },
  {
    title: "Renting",
    text: "Search by monthly rent, and settle the terms before you hand over a deposit.",
    points: ["Filter by rent, city and type", "See furnishing before you visit", "Know what the agreement should say"],
    label: "See properties for rent",
    href: "/properties?listing=rent",
  },
  {
    title: "Selling or letting",
    text: "Have a property of your own? Send us the basics and we'll get back to you.",
    points: ["Location and property type", "Area, floor and age", "The price or rent you expect"],
    label: "Tell us about your property",
    href: "/contact",
  },
]

/** What helps us answer an enquiry, shown beside the enquiry forms. */
export const TELL_US = ["The city and areas you prefer", "Your budget, or monthly rent", "Property type and number of bedrooms", "When you'd like to move"]
export const OWNERS_TELL_US = ["The location and property type", "The area, floor and age", "The price or rent you expect", "The best time to call you"]

/** True of every listing because the website enforces it, e.g. nothing can be published without a photo. */
export const LISTING_FACTS = [
  { title: "Photos every time", description: "No listing goes live without at least one photo, so you can judge a place before you travel." },
  { title: "Clear status", description: "Sold and rented properties are marked, so you don't chase something that has gone." },
  { title: "Direct enquiries", description: "Your message arrives with the property attached. No need to explain which one you saw." },
  { title: "No sign-up", description: "Browse, compare and enquire without creating an account." },
]

export const FAQS = [
  {
    q: "Do I need an account to browse or enquire?",
    a: "No. You can see every listing and send an enquiry with just your name and phone number.",
  },
  {
    q: "How do I arrange a visit?",
    a: "Open the property and use the form on its page. Mention two or three times that suit you and we'll confirm one.",
  },
  {
    q: "What does “Price on request” mean?",
    a: "The owner has asked us not to publish the price. Send an enquiry and we'll share it with you.",
  },
  {
    q: "Is the listed price final?",
    a: "Listings marked “Negotiable” are open to offers. For the others, ask us and we'll check with the owner.",
  },
  {
    q: "A property I like is marked Sold or Rented. Can you help?",
    a: "That one is no longer available, but its page has a form to ask for similar properties.",
  },
  {
    q: "I can't find what I'm looking for. What should I do?",
    a: "Tell us your city, property type, budget and when you want to move. We'll look for options that fit.",
  },
  {
    q: "What happens to the details I send?",
    a: "We only use them to reply to your enquiry.",
  },
]

type DefaultGuide = {
  slug: string
  /** Property pages that suggest this guide. */
  show_on: "sale" | "rent" | "both" | "none"
  title: string
  summary: string
  intro: string
  sections: { heading: string; text?: string; points?: string[] }[]
}

/** Facts about tax and registration were checked in December 2026 (also said in guides_note above). */
export const GUIDES = [
  {
    slug: "papers-to-check-before-buying",
    show_on: "sale",
    title: "Papers to check before you buy",
    summary: "The ownership, loan and approval documents to ask for before you pay a token amount.",
    intro:
      "A good-looking property with weak papers can cost you years. Ask for copies of these before you pay a token amount, and have a property lawyer read them.",
    sections: [
      {
        heading: "Proof that the seller owns it",
        points: [
          "The sale deed or title deed in the seller's name.",
          "Earlier deeds that show how the property passed from owner to owner.",
          "Written consent from every owner, if it is inherited or jointly owned.",
          "A registered power of attorney, if someone is signing for the owner.",
        ],
      },
      {
        heading: "Proof that nobody else has a claim",
        text: "Ask for an encumbrance certificate from the sub-registrar's office. It lists the loans and transactions registered against the property.",
        points: [
          "If the seller has a home loan, get the outstanding amount from the bank in writing and agree how it will be closed.",
          "Ask directly whether there is any court case or family dispute, and have your lawyer check.",
        ],
      },
      {
        heading: "Approvals for the building",
        points: [
          "The building plan approved by the local authority.",
          "The completion or occupancy certificate, which confirms the building may be used.",
          "For a new project, the RERA registration number. Look it up on your state RERA website to see the promised completion date and any complaints.",
        ],
      },
      {
        heading: "Bills and local records",
        points: [
          "The latest property tax receipt.",
          "Recent electricity and water bills.",
          "A no-dues letter from the housing society or residents' association.",
          "The mutation record, which shows the owner's name in the local authority's books.",
        ],
      },
      {
        heading: "Before any money changes hands",
        text: "Check that the names, address and area match on every paper. Pay by bank transfer, get a signed receipt, and have the token agreement say when the money must be returned.",
      },
    ],
  },
  {
    slug: "what-buying-really-costs",
    show_on: "none",
    title: "What buying costs beyond the price",
    summary: "Stamp duty, GST, tax deducted at source, loan fees and moving-in costs to plan for.",
    intro:
      "The price on the listing is the largest number, not the only one. Add these before you decide what you can afford.",
    sections: [
      {
        heading: "Stamp duty and registration",
        text: "Each state sets its own rates. They usually apply to the sale price or the government's minimum value for the area, whichever is higher. Check the current rate on your state's registration website. Some states charge less when the buyer is a woman.",
      },
      {
        heading: "GST on homes still being built",
        text: "A home bought before completion currently carries 5% GST, or 1% if it meets the government's definition of affordable housing. There is no GST on a home sold after its completion certificate is issued.",
      },
      {
        heading: "Tax you deduct from the payment",
        text: "When the price or the stamp duty value is ₹50 lakh or more, the buyer normally deducts 1% as tax and deposits it with the government in the seller's name. It comes out of what you pay the seller, so it isn't an extra cost, but filing it is your job. The income tax website has the current form.",
      },
      {
        heading: "Loan costs",
        points: [
          "Your own share of the price. Lenders fund only part of it, so expect to pay roughly 10% to 25% yourself.",
          "The lender's processing, valuation and legal fees.",
          "Any insurance the lender offers. Ask whether it is optional.",
        ],
      },
      {
        heading: "Moving in",
        points: [
          "Society transfer fees, maintenance deposit and parking charges.",
          "Brokerage. Agree the amount in writing at the start.",
          "Electricity and water connections in your name.",
          "Repairs, painting, kitchen and wardrobes.",
        ],
      },
    ],
  },
  {
    slug: "carpet-area-explained",
    show_on: "none",
    title: "Carpet, built-up and super built-up area",
    summary: "Why two 1,300 sq.ft. flats can feel so different, and how to compare them fairly.",
    intro:
      "Two flats advertised at the same size can differ by a whole room. The reason is which area is being quoted.",
    sections: [
      {
        heading: "The three terms",
        points: [
          "Carpet area is the floor you can actually use inside the home. Under RERA it includes internal partition walls, but not external walls, service shafts, or your own balcony and terrace.",
          "Built-up area adds the external walls and usually the balconies.",
          "Super built-up area also adds a share of the lobby, lifts, stairs and other common spaces.",
        ],
      },
      {
        heading: "A quick example",
        text: "A flat costs ₹1.3 crore and is advertised as 1,300 sq.ft. super built-up. Its carpet area is 1,000 sq.ft. The advertised rate is ₹10,000 per sq.ft., but you pay ₹13,000 for each square foot you can use. The extra 300 sq.ft. is called loading: here, 30% of the carpet area.",
      },
      {
        heading: "How to compare two homes",
        points: [
          "Ask for the carpet area of both in writing.",
          "Divide each price by its carpet area.",
          "Ask what the balcony and terrace add, and whether parking is included.",
          "Check that the sale agreement states the carpet area.",
        ],
      },
      {
        heading: "Handy conversions",
        points: ["1 square yard (gaj) = 9 square feet.", "1 acre = 4,840 square yards = 43,560 square feet."],
      },
    ],
  },
  {
    slug: "before-you-pay-a-rent-deposit",
    show_on: "rent",
    title: "What to agree before you pay a rent deposit",
    summary: "The terms, checks and photos that prevent most arguments when you move out.",
    intro: "Most rental disputes start with something nobody wrote down. Settle these points first, then pay.",
    sections: [
      {
        heading: "Money",
        points: [
          "The monthly rent, the date it is due and how it is paid.",
          "The deposit, what can be deducted from it and how soon it is returned.",
          "Who pays maintenance, electricity, water and gas.",
          "How much the rent goes up at renewal.",
        ],
      },
      {
        heading: "Time",
        points: [
          "The start date and the length of the agreement.",
          "The notice period for each side.",
          "Any lock-in period, and what leaving early costs.",
        ],
      },
      {
        heading: "The agreement",
        text: "Get it in writing on stamp paper of the value your state requires. A lease for more than one year has to be registered, which is why many agreements run for 11 months. Some states and cities also ask for registration or police verification on shorter ones, so check the local rule.",
      },
      {
        heading: "The home itself",
        points: [
          "Confirm that the person letting it is the owner, or has the owner's written permission.",
          "List every fitting and appliance, and note its condition.",
          "Take dated photos of each room, including marks and damage, and send them to the owner.",
          "Agree who pays for repairs, large and small.",
          "Ask about society rules on pets, guests, parking and moving hours.",
        ],
      },
    ],
  },
  {
    slug: "site-visit-checklist",
    show_on: "both",
    title: "What to check on a site visit",
    summary: "A room-by-room list to use on your phone while you look around.",
    intro: "It is easy to notice the view and miss the damp. Open this list on your phone and work through it.",
    sections: [
      {
        heading: "Before you go",
        points: [
          "Visit in daylight, then once more in the evening if you are serious.",
          "Travel there at the hour you would normally commute.",
          "Ask for the carpet area and the floor plan.",
        ],
      },
      {
        heading: "Inside",
        points: [
          "Run every tap and flush, and check the water pressure.",
          "Look for damp on ceilings, in corners and behind cupboards.",
          "Open and close all the doors and windows.",
          "Check which rooms get sunlight and air.",
          "Count the plug points, and check your phone signal in every room.",
        ],
      },
      {
        heading: "The building",
        points: [
          "Water supply: how many hours a day, and from where.",
          "Power back-up: whether it covers the home or only the lifts and lobby.",
          "Parking: whether your space is marked and covered.",
          "Lifts, security and how clean the common areas are.",
          "The monthly maintenance charge and what it includes.",
        ],
      },
      {
        heading: "The neighbourhood",
        points: [
          "Noise from traffic, building work, restaurants or halls.",
          "Whether the road floods in the monsoon. Ask a neighbour or a shopkeeper.",
          "Walking distance to transport, groceries, a chemist and schools.",
          "Empty plots next door, and what may be built on them.",
        ],
      },
      {
        heading: "Before you leave",
        text: "Take photos and note the price, floor and area. After three visits, homes start to blur together.",
      },
    ],
  },
] satisfies DefaultGuide[]

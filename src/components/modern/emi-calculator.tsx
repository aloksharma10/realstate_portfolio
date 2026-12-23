"use client"

import { useId, useState } from "react"

import { emi } from "@/lib/emi"
import { formatPriceFull, formatPriceShort } from "@/lib/format"
import type { ModernContent } from "@/lib/validations/content"

const LAKH = 100_000

/** Home loan estimate. Native range inputs, so it works with touch, mouse, keyboard and screen readers. */
export function EmiCalculator({ start, note }: { start: ModernContent["loan"]; note: string }) {
  const startPrice = Math.max(LAKH, Math.round(start.price / LAKH) * LAKH)
  const [price, setPrice] = useState(startPrice)
  const [down, setDown] = useState(start.down)
  const [rate, setRate] = useState(start.rate)
  const [years, setYears] = useState(start.years)

  const loan = price * (1 - down / 100)
  const monthly = emi(loan, rate, years)
  const total = monthly * years * 12

  return (
    <div className="grid overflow-hidden rounded-3xl border bg-card shadow-soft md:grid-cols-[1.25fr_1fr]">
      <div className="grid content-start gap-7 p-6 sm:p-8">
        <Slider
          label="Property price"
          value={price}
          onChange={setPrice}
          min={Math.min(10 * LAKH, startPrice)}
          max={Math.max(500 * LAKH, startPrice * 2)}
          step={LAKH}
          text={formatPriceShort(price)}
        />
        <Slider label="Down payment" value={down} onChange={setDown} min={10} max={90} step={1} text={`${down}% · ${formatPriceShort(price - loan)}`} />
        <Slider label="Interest rate" value={rate} onChange={setRate} min={6} max={15} step={0.1} text={`${rate.toFixed(1)}% a year`} />
        <Slider label="Loan period" value={years} onChange={setYears} min={1} max={30} step={1} text={`${years} ${years === 1 ? "year" : "years"}`} />
      </div>

      <div className="flex flex-col bg-navy-deep p-6 text-white sm:p-8">
        <p className="text-sm text-white/75">Monthly payment</p>
        {/* <output> announces the new amount to screen readers as the sliders move. */}
        <output className="mt-1 block text-4xl font-bold tracking-tight tabular-nums">{formatPriceFull(Math.round(monthly))}</output>
        <dl className="mt-6 grid gap-3 border-t border-white/15 pt-6 text-sm">
          <Row label="Loan amount" value={formatPriceShort(loan)} />
          <Row label="Total interest" value={formatPriceShort(total - loan)} />
          <Row label="Total repaid" value={formatPriceShort(total)} />
        </dl>
        <p className="mt-auto pt-8 text-xs leading-relaxed text-white/70">
          {note}
        </p>
      </div>
    </div>
  )
}

function Slider({
  label,
  text,
  value,
  onChange,
  ...range
}: {
  label: string
  text: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step: number
}) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span className="font-semibold tabular-nums">{text}</span>
      </div>
      <input
        id={id}
        type="range"
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 block h-6 w-full cursor-pointer rounded-full accent-primary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        {...range}
      />
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-white/75">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

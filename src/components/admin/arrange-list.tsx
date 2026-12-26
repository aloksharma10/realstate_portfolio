"use client"

import { useEffect, useId, useState, useTransition } from "react"
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { cn } from "cn"
import { ArrowDown, ArrowUp, Building2, GripVertical } from "lucide-react"
import { toast } from "sonner"

import { Panel, StatusBadge, Thumb } from "@/components/admin/admin-ui"
import { SaveBar } from "@/components/admin/save-bar"
import { Button } from "@/components/ui/button"
import { saveSiteOrder } from "@/lib/actions/properties"
import type { AdminPropertyRow } from "@/lib/data/admin"
import { formatLocation, formatPrice } from "@/lib/format"
import type { SiteKey } from "@/lib/site"

export function ArrangeList({ site, siteName, items }: { site: SiteKey; siteName: string; items: AdminPropertyRow[] }) {
  const [saved, setSaved] = useState(items)
  const [order, setOrder] = useState(items)
  const [saving, startSaving] = useTransition()
  const dndId = useId() // server-stable, so dnd-kit's screen-reader ids match after hydration
  const dirty = order.some((p, i) => p.id !== saved[i]?.id)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Long-press on touch so the page can still scroll.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return
    setOrder(arrayMove(order, from, to))
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    move(
      order.findIndex((p) => p.id === active.id),
      order.findIndex((p) => p.id === over.id)
    )
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    startSaving(async () => {
      const res = await saveSiteOrder({ site, ids: order.map((p) => p.id) })
      if (!res.ok) return void toast.error(res.error)
      setSaved(order)
      toast.success(`Order saved for ${siteName}.`)
    })
  }

  const position = (id: UniqueIdentifier) => order.findIndex((p) => p.id === id) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up listing ${position(active.id)} of ${order.length}.`,
    onDragOver: ({ active, over }) =>
      over ? `Listing ${position(active.id)} is over position ${position(over.id)}.` : "Listing is not over a position.",
    onDragEnd: ({ over }) => (over ? `Listing dropped at position ${position(over.id)}.` : "Listing dropped."),
    onDragCancel: () => "Reordering cancelled.",
  }

  if (!order.length) {
    return (
      <Panel className="flex flex-col items-center px-6 py-16 text-center">
        <Building2 className="mb-4 size-10 text-muted-foreground/60" aria-hidden />
        <p className="font-medium">No published listings yet</p>
        <p className="mt-1 text-sm text-muted-foreground">Once a listing is published, you can choose where it appears here.</p>
      </Panel>
    )
  }

  return (
    <form onSubmit={save}>
      <p className="mb-3 text-xs text-muted-foreground">
        The top listing shows first. Drag a row by its handle (on a phone, press and hold), or use the arrows.
      </p>
      <Panel className="overflow-hidden">
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                "To reorder, press space or enter to pick up the listing, use the arrow keys to move it, then press space or enter to drop it. Press escape to cancel.",
            },
          }}
        >
          <SortableContext items={order.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            <ol className="divide-y">
              {order.map((p, index) => (
                <Row key={p.id} property={p} index={index} total={order.length} onMove={move} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      </Panel>
      <SaveBar
        visible={dirty}
        dirty={dirty}
        saving={saving}
        saveLabel="Save order"
        onDiscard={() => setOrder(saved)}
      />
    </form>
  )
}

function Row({
  property: p,
  index,
  total,
  onMove,
}: {
  property: AdminPropertyRow
  index: number
  total: number
  onMove: (from: number, to: number) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: p.id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("flex items-center gap-2 bg-card px-2 py-2.5 sm:gap-3 sm:px-4", isDragging && "relative z-10 shadow-lift ring-2 ring-gold")}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`${p.title}, position ${index + 1} of ${total}. Reorder`}
        className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical className="size-4" aria-hidden />
      </button>
      <span className="w-5 shrink-0 text-center text-sm text-muted-foreground tabular-nums" aria-hidden>
        {index + 1}
      </span>
      <Thumb image={p.cover} className="hidden sm:block" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{p.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {formatPrice(p)} · {formatLocation(p)}
        </p>
        <div className="mt-1 flex flex-wrap gap-1 empty:hidden">
          <StatusBadge status={p.status} />
          {p.is_featured ? <span className="text-[0.7rem] font-medium tracking-wide text-gold-ink uppercase">Featured</span> : null}
        </div>
      </div>
      <div className="flex shrink-0 flex-col sm:flex-row sm:gap-1">
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          disabled={index === 0}
          aria-label={`Move ${p.title} up`}
          onClick={() => onMove(index, index - 1)}
        >
          <ArrowUp />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          disabled={index === total - 1}
          aria-label={`Move ${p.title} down`}
          onClick={() => onMove(index, index + 1)}
        >
          <ArrowDown />
        </Button>
      </div>
    </li>
  )
}

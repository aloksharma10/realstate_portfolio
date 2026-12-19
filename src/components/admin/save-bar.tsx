import { cn } from "cn"
import { Button } from "@/components/ui/button"

/** Sticky footer that slides up while a form has unsaved changes (offset for the desktop sidebar). */
export function SaveBar({
  visible,
  dirty,
  saving,
  saveLabel,
  onDiscard,
}: {
  visible: boolean
  dirty: boolean
  saving: boolean
  saveLabel: string
  onDiscard?: () => void
}) {
  return (
    <div
      inert={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur transition-transform duration-300 ease-out motion-reduce:transition-none lg:left-60",
        visible ? "translate-y-0" : "translate-y-full"
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-10">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {dirty ? "You have unsaved changes" : "Nothing saved yet"}
        </p>
        <div className="flex gap-2">
          {onDiscard && dirty ? (
            <Button type="button" variant="ghost" disabled={saving} onClick={onDiscard}>
              Discard
            </Button>
          ) : null}
          <Button type="submit" isLoading={saving}>
            {saveLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

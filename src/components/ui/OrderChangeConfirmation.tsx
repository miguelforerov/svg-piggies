import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type OrderChangeConfirmationProps = {
  pending: boolean
  saving: boolean
  itemLabel: string
  onDiscard: () => void
  onSave: () => void
  className?: string
}

export function OrderChangeConfirmation({
  pending,
  saving,
  itemLabel,
  onDiscard,
  onSave,
  className,
}: OrderChangeConfirmationProps) {
  if (!pending) return null

  return <div className={cn("mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted p-3", className)}>
    <p className="text-sm">Unsaved {itemLabel} order. Save or discard the changes.</p>
    <div className="flex gap-2">
      <Button type="button" variant="outline" disabled={saving} onClick={onDiscard}>Discard</Button>
      <Button type="button" disabled={saving} onClick={onSave}>{saving ? "Saving..." : "Save order"}</Button>
    </div>
  </div>
}

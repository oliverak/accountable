/** Where the dragged card will land: shown only during a drag, the card's height, "Drop here". */
export function DropPlaceholder({ height }: { height: number }) {
  return (
    <div className="drop-placeholder" style={{ height }} aria-hidden="true">
      Drop here
    </div>
  )
}

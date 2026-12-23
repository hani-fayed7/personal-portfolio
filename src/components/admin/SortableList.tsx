"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, rectSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useTransition, type ReactNode } from "react";

export type SortableItem = { id: string; label: string; content: ReactNode };

type Props = {
  items: SortableItem[];
  /** Saves the new order (ids, first to last). */
  onReorder: (ids: string[]) => Promise<void>;
  layout?: "list" | "grid";
  className?: string;
  /** Names the list for screen readers. */
  ariaLabel?: string;
};

function DragHandle({
  label,
  ref,
  ...props
}: { label: string; ref?: React.Ref<HTMLButtonElement> } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={`Reorder ${label}`}
      className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted transition-colors hover:bg-grid hover:text-ink active:cursor-grabbing"
      {...props}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {[6, 12, 18].flatMap((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
      </svg>
    </button>
  );
}

function Row({ item, layout }: { item: SortableItem; layout: "list" | "grid" }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex gap-2 bg-paper ${layout === "grid" ? "flex-col rounded-lg border border-grid p-2" : "items-center"} ${isDragging ? "z-10 rounded-lg shadow-lg ring-1 ring-ink/10" : ""}`}
    >
      <DragHandle label={item.label} ref={setActivatorNodeRef} {...attributes} {...listeners} />
      <div className="min-w-0 flex-1">{item.content}</div>
    </li>
  );
}

/**
 * A list reordered by dragging. With a keyboard: focus a handle, press Space,
 * move with the arrow keys, press Space again (Escape cancels).
 */
export function SortableList({ items: fromServer, onReorder, layout = "list", className = "", ariaLabel }: Props) {
  // Only the order is kept here; each item's content always comes fresh from the server.
  const [order, setOrder] = useState(() => fromServer.map((item) => item.id));
  const [knownSet, setKnownSet] = useState(() => [...fromServer.map((item) => item.id)].sort().join(","));
  const [, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Items added or removed on the server: take the server's order. A refresh that only
  // confirms a reorder (same items) leaves the local order alone, even mid-drag.
  const incomingSet = [...fromServer.map((item) => item.id)].sort().join(",");
  if (incomingSet !== knownSet) {
    setKnownSet(incomingSet);
    setOrder(fromServer.map((item) => item.id));
  }
  const byId = new Map(fromServer.map((item) => [item.id, item]));
  const items = order.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((item) => item.id === active.id);
    const to = items.findIndex((item) => item.id === over.id);
    const next = arrayMove(order, from, to);
    setOrder(next);
    startTransition(() => onReorder(next));
  }

  const labelOf = (id: string | number) => items.find((item) => item.id === id)?.label ?? "item";
  const positionOf = (id: string | number) => items.findIndex((item) => item.id === id) + 1;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable: "To reorder, press Space to pick this item up, use the arrow keys to move it, then press Space to drop it. Press Escape to cancel.",
        },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${labelOf(active.id)}, position ${positionOf(active.id)} of ${items.length}.`,
          onDragOver: ({ active, over }) => (over ? `${labelOf(active.id)} is now at position ${positionOf(over.id)}.` : undefined),
          onDragEnd: ({ active, over }) => (over ? `Dropped ${labelOf(active.id)} at position ${positionOf(over.id)}.` : `Dropped ${labelOf(active.id)}.`),
          onDragCancel: ({ active }) => `Moving ${labelOf(active.id)} cancelled.`,
        },
      }}
    >
      <SortableContext items={items} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}>
        <ol className={className} aria-label={ariaLabel}>
          {items.map((item) => (
            <Row key={item.id} item={item} layout={layout} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

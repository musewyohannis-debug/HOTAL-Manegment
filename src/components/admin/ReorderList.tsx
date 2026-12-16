import { useState, type DragEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export interface ReorderListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  onReorder: (nextItems: T[]) => void;
  renderItem: (item: T, index: number) => ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
}

export function ReorderList<T>({
  items,
  getKey,
  onReorder,
  renderItem,
  disabled = false,
  ariaLabel = 'Reorderable list',
}: ReorderListProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const moveItem = (fromIndex: number, toIndex: number) => {
    if (
      disabled ||
      fromIndex === toIndex ||
      toIndex < 0 ||
      toIndex >= items.length
    ) {
      return;
    }
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onReorder(next);
  };

  const handleDragStart = (index: number, event: DragEvent<HTMLLIElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    setDraggedIndex(index);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (index: number, event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    if (disabled || draggedIndex === null) return;
    event.dataTransfer.dropEffect = 'move';
    if (overIndex !== index) {
      setOverIndex(index);
    }
  };

  const handleDrop = (index: number, event: DragEvent<HTMLLIElement>) => {
    event.preventDefault();
    if (disabled) return;
    const from =
      draggedIndex !== null
        ? draggedIndex
        : Number(event.dataTransfer.getData('text/plain'));
    setDraggedIndex(null);
    setOverIndex(null);
    if (Number.isInteger(from)) {
      moveItem(from, index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setOverIndex(null);
  };

  return (
    <ul aria-label={ariaLabel} className="space-y-2.5">
      {items.map((item, index) => {
        const key = getKey(item);
        const isDragged = draggedIndex === index;
        const isDropTarget = overIndex === index && draggedIndex !== index;

        return (
          <motion.li
            key={key}
            layout={!prefersReducedMotion}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            draggable={!disabled}
            onDragStart={(e) =>
              handleDragStart(index, e as unknown as DragEvent<HTMLLIElement>)
            }
            onDragOver={(e) =>
              handleDragOver(index, e as unknown as DragEvent<HTMLLIElement>)
            }
            onDrop={(e) =>
              handleDrop(index, e as unknown as DragEvent<HTMLLIElement>)
            }
            onDragEnd={handleDragEnd}
            className={`flex items-center gap-2 rounded-2xl border bg-[var(--bg-surface-elevated)] p-3 transition-colors sm:gap-3 sm:p-4 ${
              isDropTarget
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/30'
                : 'border-[var(--border-subtle)]'
            } ${isDragged ? 'opacity-50' : ''}`}
          >
            <div
              className={`flex shrink-0 items-center justify-center rounded-lg p-1.5 text-[var(--text-muted)] ${
                disabled ? 'opacity-40' : 'cursor-grab active:cursor-grabbing'
              }`}
              aria-hidden="true"
              title="Drag to reorder"
            >
              <GripVertical className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">{renderItem(item, index)}</div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={disabled || index === 0}
                onClick={() => moveItem(index, index - 1)}
                aria-label={`Move item ${index + 1} up`}
                title="Move up"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={disabled || index === items.length - 1}
                onClick={() => moveItem(index, index + 1)}
                aria-label={`Move item ${index + 1} down`}
                title="Move down"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}

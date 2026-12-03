"use client";

import { ArrowDown, ArrowUp, ArrowUpToLine, ChevronDown, GripVertical } from "lucide-react";
import { Children, createContext, isValidElement, useContext, useEffect, useId, useState, type ReactNode } from "react";

type Layout = { order: string[]; open: Record<string, boolean> };
const emptyLayout: Layout = { order: [], open: {} };

type Position = {
  id: string; index: number; count: number; open?: boolean; target: boolean;
  toggle: (open: boolean) => void;
  move: (index: number) => void;
  start: () => void; over: () => void; drop: () => void; end: () => void;
  dragging: boolean;
};
const PositionContext = createContext<Position | null>(null);

function readLayout(key: string): Layout {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (Array.isArray(saved?.order) && saved.order.every((id: unknown) => typeof id === "string") &&
        saved.open && typeof saved.open === "object" && Object.values(saved.open).every(v => typeof v === "boolean")) return saved;
  } catch { /* Browser storage may be unavailable. */ }
  return emptyLayout;
}

export function PanelGroup({ page, className = "grid gap-6", children }: {
  page: string; className?: string; children: ReactNode;
}) {
  const storageKey = `echo.panels.v1.${page}`;
  const [layout, setLayout] = useState<Layout>(emptyLayout);
  const [dragged, setDragged] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    // Restore browser preferences after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLayout(readLayout(storageKey));
  }, [storageKey]);

  const panels = new Map<string, ReactNode>();
  Children.forEach(children, child => {
    if (isValidElement(child) && child.key != null) panels.set(String(child.key), child);
  });
  const order = [...new Set([...layout.order, ...panels.keys()])];
  const visible = order.filter(id => panels.has(id));

  function save(next: Layout) {
    setLayout(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep in-memory changes. */ }
  }
  function move(id: string, index: number) {
    const ids = visible.filter(current => current !== id);
    ids.splice(index, 0, id);
    // Keep temporarily filtered-out panels in their saved slots.
    let position = 0;
    save({ ...layout, order: order.map(current => panels.has(current) ? ids[position++] : current) });
  }
  function expandAll(open: boolean) {
    save({ ...layout, open: { ...layout.open, ...Object.fromEntries(visible.map(id => [id, open])) } });
  }
  function end() { setDragged(null); setTarget(null); }

  return (
    <div>
      <div className="mb-3 flex justify-end gap-4 text-sm print:hidden">
        <button type="button" onClick={() => expandAll(true)} className="hover:underline">Expand all</button>
        <button type="button" onClick={() => expandAll(false)} className="hover:underline">Collapse all</button>
      </div>
      <div className={`panel-grid ${className}`}>
        {visible.map((id, index) => (
          <PositionContext.Provider key={id} value={{
            id, index, count: visible.length, open: layout.open[id], dragging: dragged !== null,
            target: target === id && dragged !== id,
            toggle: open => save({ ...layout, open: { ...layout.open, [id]: open } }),
            move: next => move(id, next), start: () => setDragged(id), over: () => setTarget(id),
            drop: () => { if (dragged && dragged !== id) move(dragged, index); end(); }, end,
          }}>{panels.get(id)}</PositionContext.Provider>
        ))}
      </div>
    </div>
  );
}

export function Panel({ title, stage, children, initiallyOpen = true, className = "" }: {
  title: string; stage: string; children: ReactNode; initiallyOpen?: boolean; className?: string;
}) {
  const position = useContext(PositionContext);
  const bodyId = useId();
  const [localOpen, setLocalOpen] = useState(initiallyOpen);
  const open = position?.open ?? localOpen;
  return (
    <section data-panel={position?.id} data-stage={stage} data-open={open} className={`min-w-0 self-start rounded-sm border bg-card print:border-0 ${position?.target ? "border-pencil ring-2 ring-pencil" : "border-border"} ${className}`}
      onDragOver={event => { if (position?.dragging) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; position.over(); } }}
      onDrop={event => { if (position?.dragging) { event.preventDefault(); position.drop(); } }}>
      <div className="flex items-center gap-1 px-2 sm:px-3">
        {position && <span draggable title={`Drag ${title} to reposition`} aria-hidden="true"
          className="cursor-grab p-1 text-muted-foreground active:cursor-grabbing print:hidden"
          onDragStart={event => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", title);
            position.start();
          }} onDragEnd={position.end}><GripVertical size={18} /></span>}
        <h2 className="min-w-0 flex-1">
          <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => (position?.toggle ?? setLocalOpen)(!open)}
            className="flex w-full items-center justify-between gap-2 py-3 text-left font-serif text-xl font-medium">
            <span>{stage && <span className="kicker mr-3">{stage}</span>}{title}</span>
            <ChevronDown aria-hidden size={16} className={`shrink-0 print:hidden ${open ? "" : "-rotate-90"}`} />
          </button>
        </h2>
        {position && <div className="ml-1 flex border-l border-border pl-1 text-muted-foreground print:hidden">
          {([[ArrowUpToLine, "Move to top", 0], [ArrowUp, "Move up", position.index - 1], [ArrowDown, "Move down", position.index + 1]] as const).map(([Icon, label, index]) => (
            <button key={label} type="button" title={label} aria-label={`${label}: ${title}`}
              disabled={index < 0 || index >= position.count || index === position.index}
              onClick={() => position.move(index)} className="rounded-sm p-1.5 hover:bg-muted disabled:opacity-25"><Icon size={14} /></button>
          ))}
        </div>}
      </div>
      <div id={bodyId} className={`min-w-0 border-t border-border p-4 sm:p-5 print:block print:p-0 ${open ? "" : "hidden"}`}>{children}</div>
    </section>
  );
}

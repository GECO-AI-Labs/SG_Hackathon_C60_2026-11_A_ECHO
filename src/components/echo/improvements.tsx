import { Panel } from "./panel";

export type Improvement = [priority: number, title: string, observation: string];

export function Improvements({ items }: { items: Improvement[] }) {
  const ranked = [...items].sort(([a], [b]) => b - a);
  return (
    <Panel stage="Stage 05" title="Recommended improvements">
      <ul className="list-disc space-y-3 pl-5 text-sm">
        {ranked.map(([, title, observation]) => (
          <li key={title}><strong>{title}.</strong> {observation}</li>
        ))}
      </ul>
    </Panel>
  );
}

import type { Metadata } from "next";
import { requireUser } from "@/lib/supabase/server";
import { DeskQueue, type QueueItem } from "@/components/echo/desk-queue";

export const metadata: Metadata = { title: "Desk" };

async function loadPending(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"]) {
  const items: QueueItem[] = [];
  const pageSize = 250;
  while (true) {
    const last = items.at(-1);
    let query = supabase.from("review_items")
      .select("*, parent:parent_id(title, final, draft), material:material_id(body, kind)")
      .eq("status", "pending").eq("held_out", false)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
    if (last) query = query.or(`created_at.lt.${last.created_at},and(created_at.eq.${last.created_at},id.lt.${last.id})`);
    const { data, error } = await query;
    if (error) throw error;
    items.push(...(data as QueueItem[]));
    if (data.length < pageSize) return items;
  }
}

export default async function DeskPage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const { supabase } = await requireUser();
  const { item } = await searchParams;

  const [pending, { data: recent }, { data: autonomy }, { data: topics }, { data: cls }] = await Promise.all([
    loadPending(supabase),
    supabase
      .from("review_items")
      .select("id, title, gate, item_type, status, decided_at, edit_ratio, source, profiles:decided_by(display_name)")
      .in("status", ["approved", "edited", "rejected"])
      .eq("held_out", false)
      .order("decided_at", { ascending: false })
      .limit(8),
    supabase.from("autonomy").select("item_type, level"),
    supabase.from("settings").select("value").eq("key", "topics").maybeSingle(),
    supabase.from("trust_stats").select("decided, approved_unedited").eq("item_type", "classification").maybeSingle(),
  ]);

  // Post images live in a private bucket: sign 1-hour preview links for the drafts that have one.
  const paths = pending.map((i) => i.image_path as string | null).filter((x): x is string => !!x);
  const { data: signed } = paths.length ? await supabase.storage.from("post-images").createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
  const items = pending.map((i) => ({ ...i, image_url: i.image_path ? urls.get(i.image_path) ?? null : null }));

  return (
    <DeskQueue
      items={items}
      recent={(recent ?? []) as unknown as RecentRow[]}
      initialId={item}
      batchTypes={(autonomy ?? []).filter((a) => a.level >= 1 && a.item_type !== "post_draft").map((a) => a.item_type)}
      topics={((topics?.value?.topics ?? []) as { label: string }[]).map((t) => t.label)}
      classificationProgress={{ decided: Number(cls?.decided ?? 0), unedited: Number(cls?.approved_unedited ?? 0) }}
    />
  );
}

export type RecentRow = {
  id: string; title: string; gate: number; item_type: string; status: string; decided_at: string;
  edit_ratio: number | null; source: string; profiles: { display_name: string } | null;
};

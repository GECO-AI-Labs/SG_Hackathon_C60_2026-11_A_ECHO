"use client";

import { Panel, PanelGroup } from "./panel";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { draftAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FORMATS, OBJECTIVES, OBJECTIVE_KEYS } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Improvements } from "./improvements";
import { PostImagePicker, type PostImage } from "./post-image";

type Rec = { id: string; title: string; text: string; objective?: string };

const STARTERS = [
  "Welcome post for the new cohort starting Monday",
  "Myth-buster: you don't need a computer science degree to switch into tech",
  "Mentor spotlight for the Java full-stack track",
  "Last call: applications for the next cohort close this week",
];

type Source = { id: string; title: string; kind: string; excerpt: string };

export function WriteForm({ children, library, rules, readyCount, syncIssues, recommendations, initialRec, initialBrief, source: initialSource }: {
  children: React.ReactNode;
  library: number | null; rules: number | null; readyCount: number; syncIssues: number;
  recommendations: Rec[]; initialRec?: string; initialBrief?: string; source?: Source | null;
}) {
  const [source, setSource] = useState<Source | null>(initialSource ?? null);
  const router = useRouter();
  const fromRec = recommendations.find((r) => r.id === initialRec);
  const [brief, setBrief] = useState(
    initialBrief ??
      (initialSource
        ? `Repurpose “${initialSource.title.split(" · ").slice(initialSource.kind === "linkedin_post" ? 2 : 0).join(" · ") || initialSource.title}” into a new LinkedIn post with a fresh angle.`
        : fromRec ? `Write a post that applies this recommendation: ${fromRec.text}` : ""),
  );
  const [objective, setObjective] = useState<string>("infer");
  const [format, setFormat] = useState<string>("image");
  const [rec, setRec] = useState<string>(initialRec ?? "none");
  const [image, setImage] = useState<PostImage | null>(null);
  const [pending, start] = useTransition();
  const chosenRec = recommendations.find((r) => r.id === rec);

  const submit = () =>
    start(async () => {
      try {
        const id = await draftAction({
          brief,
          objective: objective === "infer" ? null : objective,
          format,
          recommendationId: rec === "none" ? null : rec,
          sourceId: source?.id ?? null,
          imagePath: image?.path ?? null,
        });
        toast.success("Two versions are on your Desk");
        router.push(`/?item=${id}`);
      } catch (e) {
        toast.error((e as Error).message);
      }
    });

  return (
    <PanelGroup page="write">
      <Panel key="brief-editor" stage="Stage 01" title="Brief editor">
        <div className="max-w-2xl space-y-6">
          {source && (
            <div className="rounded-sm border border-border bg-card px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="kicker">Repurposing · always cited as source 1</p>
                  <p className="mt-1 font-serif text-[1.05rem] leading-snug">{source.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{source.excerpt}</p>
                </div>
                <button onClick={() => setSource(null)} className="kicker shrink-0 hover:text-foreground">Remove</button>
              </div>
            </div>
          )}
          {recommendations.length > 0 && (
            <div className="space-y-1.5">
              <Label>Shape it with an approved recommendation (Gate 4)</Label>
              <Select value={rec} onValueChange={setRec}>
                <SelectTrigger className="w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No recommendation</SelectItem>
                  {recommendations.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {chosenRec && <p className="border-l-2 border-pencil pl-3 text-xs text-muted-foreground">{chosenRec.text}</p>}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="brief">What is the post about?</Label>
            <Textarea
              id="brief"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="e.g. Repurpose the founder talk into a post on why we hire before we train"
              className="min-h-32 bg-card font-serif text-[1.05rem]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {STARTERS.map((s) => (
                <button key={s} onClick={() => setBrief(s)} className="rounded-sm border border-border px-2 py-1 text-left text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground">
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Objective</Label>
              <Select value={objective} onValueChange={setObjective}>
                <SelectTrigger className="w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="infer">Let ECHO suggest (marked inferred)</SelectItem>
                  {OBJECTIVE_KEYS.map((k) => (
                    <SelectItem key={k} value={k}>{OBJECTIVES[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger className="w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(FORMATS).filter(([k]) => k !== "reference").map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Image (optional)</Label>
            <PostImagePicker value={image} onChange={setImage} disabled={pending} />
            <p className="text-xs text-muted-foreground">Travels with the draft to Gate 2, where the reviewer can swap or remove it.</p>
          </div>

          <div className="flex items-center gap-4 border-t border-border pt-6">
            <Button onClick={submit} disabled={pending || brief.trim().length < 8} className="h-10 px-5">
              {pending ? "Drafting…" : "Draft two versions"}
            </Button>
            <p className={cn("text-xs text-muted-foreground transition-opacity", pending ? "opacity-100" : "opacity-0")}>
              Searching the library, applying your rules, writing. Usually 15–30 seconds.
            </p>
          </div>
        </div>
      </Panel>
      {children}
      <Panel key="stage-04" stage="Stage 04" title="What next">
        <p className="mt-2 text-sm">{chosenRec ? chosenRec.text : "Select an approved insight in the brief editor, or review performance in Signals to find a direction for this draft."}</p>
      </Panel>
      <Improvements key="stage-05" items={[
        [brief.trim().length < 8 ? 100 : 45, "Brief scope", brief.trim().length < 8 ? "The brief is below the eight-character drafting minimum. Name the audience and the change you want the post to prompt." : `The current brief has ${brief.trim().length} characters. Check that the two draft angles address the audience named in it.`],
        [library ? 55 : 98, "Source coverage", source ? `“${source.title}” is selected as source 1. Verify the central claim against its excerpt.` : library ? `The search spans ${library} approved items without a pinned source. Select a Library item if the brief depends on a particular claim.` : "No approved source count is available above zero. Check the Library for an approved reference before drafting."],
        [objective === "infer" ? 80 : 35, "Success metric", objective === "infer" ? "The objective is set to infer. Choose the intended goal so the reviewer can judge both versions against the same metric." : `The brief targets ${OBJECTIVES[objective as keyof typeof OBJECTIVES].label}. Check each draft's call to action against that goal.`],
        [chosenRec ? 50 : 75, "Insight selection", chosenRec ? `“${chosenRec.title}” is selected. Check both versions for a concrete application of that insight.` : recommendations.length ? `There are ${recommendations.length} approved insights available and none selected. Review them for a match with this brief.` : "There are no approved insights to apply in Stage 04. Review a Signals observation at Gate 4 before using it in a brief."],
        [rules ? 30 : 65, "Review criteria", rules ? `Drafting applies ${rules} active house rules. Check the generated versions against those rules on the Desk.` : "No active house-rule count is available above zero. Record the reason for your next draft edit so ECHO can learn the preference."],
        [syncIssues ? 85 : 25, "Draft handoff", syncIssues ? `The demo sync log shows ${syncIssues} failed or overdue sends. Inspect their status before retrying.` : readyCount ? `The demo panel lists ${readyCount} approved drafts. Check each send status before selecting one for the demo.` : "The demo panel has no approved draft to send. Review a draft at Gate 2 before planning a demo send."],
      ]} />
    </PanelGroup>
  );
}

"use client";

import dynamic from "next/dynamic";
import {
  Activity, AlertTriangle, ArrowRight, Box, Braces, Check, CircleDot, Code2, Database,
  Download, FileCode2, FileDiff, Files, GitBranch, GitCompareArrows, KeyRound,
  LayoutDashboard, Library, LoaderCircle, Menu, Moon, Network, PanelLeftClose, Play,
  Search, Settings, ShieldCheck, Sparkles, Sun, TerminalSquare, X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import type { ComparisonResult, EvidenceAnswer, FileChange } from "@/lib/types";

const DiffEditor = dynamic(() => import("@monaco-editor/react").then((module) => module.DiffEditor), { ssr: false });

const nav = [
  ["Overview", LayoutDashboard], ["File Diff", FileDiff], ["Feature Matrix", Braces],
  ["Dependency Graph", Network], ["License Audit", ShieldCheck], ["Ask Repository", Sparkles],
  ["Reports", Download], ["Settings", Settings],
] as const;
type View = (typeof nav)[number][0];

const statusStyle: Record<FileChange["status"], string> = {
  added: "bg-emerald-500/12 text-emerald-300 border-emerald-500/20",
  deleted: "bg-rose-500/12 text-rose-300 border-rose-500/20",
  modified: "bg-amber-500/12 text-amber-300 border-amber-500/20",
  identical: "bg-slate-500/10 text-slate-400 border-slate-500/15",
};

function cx(...values: Array<string | false | undefined>) {
  return values.filter(Boolean).join(" ");
}

export function RepoAuditor() {
  const [active, setActive] = useState<View>("Overview");
  const [sidebar, setSidebar] = useState(true);
  const [pathA, setPathA] = useState("");
  const [pathB, setPathB] = useState("");
  const [refA, setRefA] = useState("WORKTREE");
  const [refB, setRefB] = useState("WORKTREE");
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<EvidenceAnswer | null>(null);
  const [asking, setAsking] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const current = result?.changes.find((change) => change.path === selected) ?? result?.changes[0];
  const filteredChanges = useMemo(
    () => result?.changes.filter((change) => change.path.toLowerCase().includes(search.toLowerCase())) ?? [],
    [result, search],
  );

  async function analyze(sample = false) {
    setLoading(true);
    setError("");
    setAnswer(null);
    try {
      const payload = sample
        ? { name: "Sample commerce upgrade", pathA: "samples/repo-a", pathB: "samples/repo-b" }
        : { name: "Local repository comparison", pathA, pathB, refA, refB, exclusions: [".repodiff-cache/**"], persist: true };
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
      setSelected(data.changes.find((change: FileChange) => change.status !== "identical")?.path ?? data.changes[0]?.path ?? "");
      setActive("Overview");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  async function ask() {
    if (!result || !question.trim()) return;
    setAsking(true);
    const response = await fetch("/api/ask", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ comparison: result, question }),
    });
    setAnswer(await response.json());
    setAsking(false);
  }

  async function download(format: "markdown" | "json" | "html") {
    if (!result) return;
    const response = await fetch("/api/report", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ comparison: result, format }),
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `repodiff-report.${format === "markdown" ? "md" : format}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    setTheme(nextTheme);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center border-b border-border bg-background/90 px-4 backdrop-blur-xl">
        <button onClick={() => setSidebar(!sidebar)} className="mr-3 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Toggle sidebar">
          {sidebar ? <PanelLeftClose size={18} /> : <Menu size={18} />}
        </button>
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><GitCompareArrows size={19} /></div>
          <div><div className="text-sm font-semibold tracking-tight">RepoDiff Auditor</div><div className="text-[10px] uppercase tracking-[0.19em] text-muted-foreground">local intelligence</div></div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/8 px-3 py-1.5 text-xs text-emerald-400 sm:flex"><span className="size-1.5 rounded-full bg-emerald-400" /> Source stays local</div>
          <button onClick={toggleTheme} className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Toggle theme">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <aside className={cx("fixed bottom-0 left-0 top-16 z-30 border-r border-border bg-sidebar transition-all duration-200", sidebar ? "w-60" : "w-0 overflow-hidden")}>
        <div className="flex h-full w-60 flex-col p-3">
          <div className="mb-2 px-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Workspace</div>
          <nav className="space-y-1">
            {nav.map(([label, Icon]) => (
              <button key={label} onClick={() => setActive(label)} className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition", active === label ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <Icon size={16} /> {label}
                {label === "File Diff" && result && <span className="ml-auto rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">{result.stats.modified + result.stats.added + result.stats.deleted}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-auto rounded-xl border border-border bg-card p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium"><ShieldCheck size={14} className="text-emerald-400" /> Security boundary</div>
            <p className="text-[11px] leading-4 text-muted-foreground">Repository files are read as untrusted data and never executed.</p>
          </div>
        </div>
      </aside>

      <main className={cx("pt-16 transition-all duration-200", sidebar ? "lg:pl-60" : "")}>
        <div className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
          {!result ? (
            <ConnectView pathA={pathA} pathB={pathB} refA={refA} refB={refB} setPathA={setPathA} setPathB={setPathB} setRefA={setRefA} setRefB={setRefB} analyze={analyze} loading={loading} error={error} />
          ) : (
            <>
              <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground"><CircleDot size={13} className="text-primary" /> Analysis complete <span>·</span> {new Date(result.createdAt).toLocaleString()}</div>
                  <h1 className="text-2xl font-semibold tracking-tight">{active}</h1>
                  <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{result.name} · {result.sourceA.files + result.sourceB.files} indexed files</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setResult(null)} className="button-secondary"><GitBranch size={15} /> New comparison</button>
                  <button onClick={() => download("markdown")} className="button-primary"><Download size={15} /> Export report</button>
                </div>
              </div>
              {active === "Overview" && <Overview result={result} onNavigate={setActive} />}
              {active === "File Diff" && <FileDiffView changes={filteredChanges} current={current} selected={selected} setSelected={setSelected} search={search} setSearch={setSearch} theme={theme} />}
              {active === "Feature Matrix" && <FeatureMatrix result={result} />}
              {active === "Dependency Graph" && <DependencyGraph result={result} />}
              {active === "License Audit" && <LicenseAudit result={result} />}
              {active === "Ask Repository" && <AskView question={question} setQuestion={setQuestion} ask={ask} asking={asking} answer={answer} />}
              {active === "Reports" && <Reports result={result} download={download} />}
              {active === "Settings" && <SettingsView />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

interface ConnectProps {
  pathA: string; pathB: string; refA: string; refB: string; loading: boolean; error: string;
  setPathA: (value: string) => void; setPathB: (value: string) => void;
  setRefA: (value: string) => void; setRefB: (value: string) => void;
  analyze: (sample?: boolean) => void;
}

function ConnectView(props: ConnectProps) {
  return (
    <div className="mx-auto max-w-6xl py-8 lg:py-14">
      <div className="mb-10 max-w-3xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3 py-1.5 text-xs text-primary"><Sparkles size={13} /> Evidence-based repository intelligence</div>
        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">Understand every difference.<br /><span className="text-muted-foreground">Down to the exact line.</span></h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">Compare local repositories or Git refs, trace dependencies, audit licenses, and turn code changes into an actionable upgrade plan.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
        <RepositoryCard side="A" path={props.pathA} refValue={props.refA} setPath={props.setPathA} setRef={props.setRefA} />
        <div className="flex items-center justify-center"><div className="grid size-11 place-items-center rounded-full border border-border bg-card text-muted-foreground"><ArrowRight size={17} className="rotate-90 lg:rotate-0" /></div></div>
        <RepositoryCard side="B" path={props.pathB} refValue={props.refB} setPath={props.setPathB} setRef={props.setRefB} />
      </div>
      {props.error && <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/8 p-4 text-sm text-rose-300"><AlertTriangle size={17} className="mt-0.5 shrink-0" /> {props.error}</div>}
      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card/70 p-4 sm:flex-row">
        <div className="flex items-center gap-3 text-sm text-muted-foreground"><TerminalSquare size={18} /> Git refs are resolved without executing repository code.</div>
        <div className="flex gap-2">
          <button onClick={() => props.analyze(true)} disabled={props.loading} className="button-secondary"><Box size={15} /> Load sample</button>
          <button onClick={() => props.analyze()} disabled={props.loading || !props.pathA || !props.pathB} className="button-primary min-w-36">
            {props.loading ? <LoaderCircle size={16} className="animate-spin" /> : <Play size={15} />} {props.loading ? "Indexing…" : "Run comparison"}
          </button>
        </div>
      </div>
    </div>
  );
}

function RepositoryCard({ side, path, refValue, setPath, setRef }: { side: "A" | "B"; path: string; refValue: string; setPath: (value: string) => void; setRef: (value: string) => void }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-lg bg-muted font-mono text-sm font-bold text-primary">{side}</div><div><h2 className="text-sm font-semibold">Repository {side}</h2><p className="text-xs text-muted-foreground">Local Git repository or directory</p></div></div>
        <GitBranch size={18} className="text-muted-foreground" />
      </div>
      <label className="field-label">Folder path</label>
      <div className="relative"><Files className="absolute left-3 top-3 text-muted-foreground" size={16} /><input value={path} onChange={(event) => setPath(event.target.value)} placeholder="C:\source\my-repository" className="field pl-10 font-mono text-xs" /></div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div><label className="field-label">Git ref</label><input value={refValue} onChange={(event) => setRef(event.target.value)} placeholder="WORKTREE" className="field font-mono text-xs" /></div>
        <div><label className="field-label">Source</label><div className="field flex items-center gap-2 text-xs text-muted-foreground"><Database size={14} /> Local</div></div>
      </div>
    </section>
  );
}

function Overview({ result, onNavigate }: { result: ComparisonResult; onNavigate: (value: View) => void }) {
  const changed = result.changes.filter((item) => item.status !== "identical").slice(0, 7);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Metric label="Identical files" value={`${result.stats.identicalPercent}%`} detail={`${result.stats.identical} byte-exact`} icon={Check} tone="emerald" />
        <Metric label="Line similarity" value={`${result.stats.lineSimilarityPercent}%`} detail="Across text files" icon={Code2} tone="blue" />
        <Metric label="Added" value={result.stats.added} detail="Only in B" icon={FileCode2} tone="emerald" />
        <Metric label="Modified" value={result.stats.modified} detail="Content changed" icon={FileDiff} tone="amber" />
        <Metric label="Deleted" value={result.stats.deleted} detail="Only in A" icon={X} tone="rose" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.45fr_.8fr]">
        <section className="panel">
          <div className="panel-header"><div><h2 className="panel-title">Change inventory</h2><p className="panel-subtitle">Highest-signal file changes</p></div><button onClick={() => onNavigate("File Diff")} className="text-xs font-medium text-primary hover:underline">Open full diff</button></div>
          <div className="divide-y divide-border">
            {changed.map((change) => <div key={change.path} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-5 py-3.5"><span className={cx("rounded border px-2 py-0.5 text-[10px] font-semibold uppercase", statusStyle[change.status])}>{change.status[0]}</span><div className="min-w-0"><div className="truncate font-mono text-xs">{change.path}</div><div className="mt-1 text-[11px] text-muted-foreground">{change.similarity}% similar</div></div><div className="font-mono text-xs"><span className="text-emerald-400">+{change.addedLines}</span> <span className="text-rose-400">-{change.removedLines}</span></div></div>)}
          </div>
        </section>
        <div className="space-y-5">
          <section className="panel p-5">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="panel-title">Repository balance</h2><p className="panel-subtitle">Indexed tracked files</p></div><GitCompareArrows size={18} className="text-primary" /></div>
            <div className="space-y-4"><RepoBar label="Repository A" value={result.sourceA.files} max={Math.max(result.sourceA.files, result.sourceB.files)} /><RepoBar label="Repository B" value={result.sourceB.files} max={Math.max(result.sourceA.files, result.sourceB.files)} /></div>
          </section>
          <section className="panel p-5">
            <h2 className="panel-title">Audit signals</h2>
            <div className="mt-4 space-y-3 text-sm"><Signal icon={ShieldCheck} label="License boundaries" value={result.licenses.a.length + result.licenses.b.length} /><Signal icon={Network} label="Import edges" value={result.imports.a.length + result.imports.b.length} /><Signal icon={Braces} label="Feature groups" value={result.features.length} /></div>
          </section>
        </div>
      </div>
      {result.warnings.map((warning) => <div key={warning} className="flex gap-3 rounded-xl border border-amber-500/20 bg-amber-500/7 p-4 text-xs text-amber-200"><AlertTriangle size={15} className="shrink-0" />{warning}</div>)}
    </div>
  );
}

function Metric({ label, value, detail, icon: Icon, tone }: { label: string; value: string | number; detail: string; icon: typeof Check; tone: string }) {
  const tones: Record<string, string> = { emerald: "bg-emerald-500/10 text-emerald-400", blue: "bg-blue-500/10 text-blue-400", amber: "bg-amber-500/10 text-amber-400", rose: "bg-rose-500/10 text-rose-400" };
  return <div className="panel p-4"><div className="flex items-start justify-between"><div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{detail}</p></div><div className={cx("rounded-lg p-2", tones[tone])}><Icon size={16} /></div></div></div>;
}

function RepoBar({ label, value, max }: { label: string; value: number; max: number }) {
  return <div><div className="mb-2 flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-mono">{value}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${max ? value / max * 100 : 0}%` }} /></div></div>;
}

function Signal({ icon: Icon, label, value }: { icon: typeof ShieldCheck; label: string; value: number }) {
  return <div className="flex items-center gap-3"><div className="rounded-lg bg-muted p-2 text-muted-foreground"><Icon size={14} /></div><span className="text-muted-foreground">{label}</span><span className="ml-auto font-mono text-xs">{value}</span></div>;
}

function FileDiffView({ changes, current, selected, setSelected, search, setSearch, theme }: { changes: FileChange[]; current?: FileChange; selected: string; setSelected: (value: string) => void; search: string; setSearch: (value: string) => void; theme?: string }) {
  return (
    <div className="grid min-h-[720px] overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[320px_1fr]">
      <aside className="border-b border-border lg:border-b-0 lg:border-r">
        <div className="border-b border-border p-3"><div className="relative"><Search size={14} className="absolute left-3 top-2.5 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter changed files…" className="field h-9 pl-9 text-xs" /></div></div>
        <div className="max-h-[670px] overflow-auto p-2">{changes.map((change) => <button key={change.path} onClick={() => setSelected(change.path)} className={cx("flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left", selected === change.path ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted")}><span className={cx("w-4 text-center font-mono text-[10px] font-bold", change.status === "added" ? "text-emerald-400" : change.status === "deleted" ? "text-rose-400" : change.status === "modified" ? "text-amber-400" : "text-slate-500")}>{change.status[0].toUpperCase()}</span><span className="min-w-0 flex-1 truncate font-mono text-[11px]">{change.path}</span><span className="text-[10px]">{change.similarity}%</span></button>)}</div>
      </aside>
      <section className="min-w-0">
        {current ? <>
          <div className="flex h-14 items-center gap-3 border-b border-border px-4"><FileCode2 size={16} className="text-primary" /><div className="min-w-0 flex-1 truncate font-mono text-xs">{current.path}</div><span className={cx("rounded border px-2 py-0.5 text-[10px] uppercase", statusStyle[current.status])}>{current.status}</span><span className="font-mono text-[11px] text-emerald-400">+{current.addedLines}</span><span className="font-mono text-[11px] text-rose-400">-{current.removedLines}</span></div>
          {(current.contentA !== undefined || current.contentB !== undefined) ? <DiffEditor height="665px" original={current.contentA ?? ""} modified={current.contentB ?? ""} language={languageFor(current.path)} theme={theme === "dark" ? "vs-dark" : "light"} options={{ readOnly: true, renderSideBySide: true, minimap: { enabled: false }, fontSize: 12, lineNumbersMinChars: 3, scrollBeyondLastLine: false, wordWrap: "on" }} /> : <div className="grid h-[665px] place-items-center text-sm text-muted-foreground">Binary or oversized file. Hash comparison only.</div>}
        </> : <Empty label="No files match this filter." />}</section>
    </div>
  );
}

function languageFor(path: string) {
  const ext = path.split(".").pop();
  return ({ ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript", json: "json", py: "python", css: "css", md: "markdown", yml: "yaml", yaml: "yaml" } as Record<string, string>)[ext ?? ""] ?? "plaintext";
}

function FeatureMatrix({ result }: { result: ComparisonResult }) {
  return <section className="panel overflow-hidden"><div className="panel-header"><div><h2 className="panel-title">Feature matrix</h2><p className="panel-subtitle">Path-based signals with implementation evidence</p></div></div><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Category</th><th>Feature</th><th>Repository A</th><th>Repository B</th><th>Evidence</th><th>Confidence</th></tr></thead><tbody>{result.features.map((feature) => <tr key={feature.name}><td>{feature.category}</td><td className="font-medium text-foreground">{feature.name}</td><td><Availability yes={feature.side === "A" || feature.side === "both"} /></td><td><Availability yes={feature.side === "B" || feature.side === "both"} /></td><td className="max-w-md truncate font-mono text-[11px]">{feature.files.slice(0, 3).join(", ")}</td><td>{Math.round(feature.confidence * 100)}%</td></tr>)}</tbody></table></div></section>;
}

function Availability({ yes }: { yes: boolean }) {
  return yes ? <span className="inline-flex items-center gap-1.5 text-emerald-400"><Check size={13} /> Present</span> : <span className="inline-flex items-center gap-1.5 text-muted-foreground"><X size={13} /> Missing</span>;
}

function DependencyGraph({ result }: { result: ComparisonResult }) {
  const edges = [...result.imports.a.map((edge) => ({ ...edge, side: "A" })), ...result.imports.b.map((edge) => ({ ...edge, side: "B" }))].slice(0, 200);
  return <section className="panel"><div className="panel-header"><div><h2 className="panel-title">Import graph</h2><p className="panel-subtitle">Direct AST-resolved edges. External packages remain unresolved by design.</p></div><span className="badge">{edges.length} edges</span></div><div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">{edges.map((edge, index) => <div key={`${edge.side}-${edge.from}-${index}`} className="bg-card p-4"><div className="mb-3 flex items-center gap-2"><span className="badge">{edge.side}</span><span className="text-[10px] uppercase tracking-wider text-muted-foreground">{edge.kind}</span></div><div className="truncate font-mono text-xs">{edge.from}:{edge.line}</div><div className="my-2 h-px bg-border" /><div className="truncate font-mono text-xs text-primary">{edge.resolved ?? edge.specifier}</div></div>)}</div>{!edges.length && <Empty label="No TypeScript or JavaScript imports found." />}</section>;
}

function LicenseAudit({ result }: { result: ComparisonResult }) {
  const findings = [...result.licenses.a.map((finding) => ({ ...finding, side: "A" })), ...result.licenses.b.map((finding) => ({ ...finding, side: "B" }))];
  return <div className="space-y-5"><div className="flex gap-3 rounded-xl border border-blue-500/20 bg-blue-500/7 p-4 text-sm text-blue-200"><Library size={17} className="shrink-0" /><div><strong>Technical analysis, not legal advice.</strong><p className="mt-1 text-xs text-blue-200/70">Copyright ownership and permission to reuse are distinct. Unknown or custom terms require human review.</p></div></div><section className="panel overflow-hidden"><div className="panel-header"><div><h2 className="panel-title">Detected license boundaries</h2><p className="panel-subtitle">Root documents and file-level headers</p></div></div><table className="data-table"><thead><tr><th>Repo</th><th>Classification</th><th>Path</th><th>Confidence</th><th>Recommendation</th></tr></thead><tbody>{findings.map((finding, index) => <tr key={`${finding.side}-${finding.path}-${index}`}><td><span className="badge">{finding.side}</span></td><td className="font-medium text-foreground">{finding.license}</td><td className="font-mono text-xs">{finding.path}</td><td>{finding.confidence}</td><td className="text-primary">{finding.license.includes("Commercial") ? "REVIEW LICENSE" : "KEEP WITH ATTRIBUTION"}</td></tr>)}</tbody></table>{!findings.length && <Empty label="No conclusive license files or headers detected." />}</section></div>;
}

function AskView({ question, setQuestion, ask, asking, answer }: { question: string; setQuestion: (value: string) => void; ask: () => void; asking: boolean; answer: EvidenceAnswer | null }) {
  const suggestions = ["What features were added?", "Which files are exact copies?", "Audit the licenses", "What will break if this directory is removed?"];
  return <div className="mx-auto max-w-5xl space-y-5"><section className="panel p-6"><div className="mb-5 flex items-start gap-4"><div className="rounded-xl bg-primary/10 p-3 text-primary"><Sparkles size={21} /></div><div><h2 className="text-lg font-semibold">Ask the repositories</h2><p className="mt-1 text-sm text-muted-foreground">Answers are generated from hashes, diffs, manifests, and AST evidence. Precise lines appear only when established.</p></div></div><textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) ask(); }} placeholder="Which features does Repository A not have, and where are they implemented?" className="field min-h-28 resize-y p-4 text-sm" /><div className="mt-3 flex flex-wrap items-center gap-2">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => setQuestion(suggestion)} className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground">{suggestion}</button>)}<button onClick={ask} disabled={asking || !question.trim()} className="button-primary ml-auto">{asking ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />} Analyze question</button></div></section>{answer && <section className="panel overflow-hidden"><div className="border-b border-border bg-primary/5 p-5"><div className="mb-2 flex items-center gap-2"><span className="badge">{answer.confidence} confidence</span><span className="text-xs text-muted-foreground">{answer.items.length} evidence items</span></div><p className="text-sm leading-6">{answer.summary}</p></div><div className="divide-y divide-border">{answer.items.map((item, index) => <div key={`${item.path}-${index}`} className="grid gap-3 p-5 md:grid-cols-[110px_1fr_1fr]"><div><span className={cx("rounded border px-2 py-1 text-[10px] font-semibold uppercase", item.priority === "high" || item.priority === "critical" ? "border-rose-500/20 bg-rose-500/10 text-rose-300" : "border-amber-500/20 bg-amber-500/10 text-amber-300")}>{item.priority}</span></div><div><div className="font-mono text-xs text-primary">{item.path}{item.line ? `:${item.line}` : ""}</div><p className="mt-2 text-xs leading-5 text-muted-foreground">{item.reason}</p></div><div><div className="text-[10px] uppercase tracking-wider text-muted-foreground">Recommended action</div><p className="mt-2 text-xs leading-5">{item.action}</p><p className="mt-2 text-[10px] text-muted-foreground">Evidence: {item.source}</p></div></div>)}</div></section>}</div>;
}

function Reports({ result, download }: { result: ComparisonResult; download: (format: "markdown" | "json" | "html") => void }) {
  const reports: Array<{ label: string; detail: string; format: "markdown" | "json" | "html"; icon: LucideIcon }> = [
    { label: "Markdown", detail: "Portable, review-friendly audit with tables and checklist.", format: "markdown", icon: FileCode2 },
    { label: "JSON", detail: "Complete machine-readable comparison result and evidence.", format: "json", icon: Braces },
    { label: "HTML", detail: "Standalone report for sharing in a browser.", format: "html", icon: Code2 },
  ];
  return <div className="grid gap-4 md:grid-cols-3">{reports.map(({ label, detail, format, icon: Icon }) => <section key={label} className="panel p-5"><div className="mb-6 flex items-start justify-between"><div className="rounded-xl bg-primary/10 p-3 text-primary"><Icon size={20} /></div><span className="badge">{format.toUpperCase()}</span></div><h2 className="font-semibold">{label} report</h2><p className="mt-2 min-h-10 text-xs leading-5 text-muted-foreground">{detail}</p><div className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">{result.changes.length} files · {result.features.length} feature groups</div><button onClick={() => download(format)} className="button-secondary mt-4 w-full justify-center"><Download size={15} /> Download</button></section>)}</div>;
}

function SettingsView() {
  return <div className="grid gap-5 lg:grid-cols-2"><section className="panel p-5"><div className="mb-5 flex items-center gap-3"><KeyRound size={18} className="text-primary" /><div><h2 className="panel-title">Provider credentials</h2><p className="panel-subtitle">Session-only connectors are configured through environment variables.</p></div></div><div className="space-y-4">{["GitHub personal access token", "Azure DevOps personal access token", "OpenAI-compatible API key"].map((label) => <div key={label}><label className="field-label">{label}</label><div className="field flex items-center justify-between text-xs text-muted-foreground"><span>Not displayed in the interface</span><ShieldCheck size={14} /></div></div>)}</div></section><section className="panel p-5"><h2 className="panel-title">Analysis policy</h2><p className="panel-subtitle">Defaults applied to every repository.</p><div className="mt-5 space-y-3">{["Never execute repository code", "Redact credentials from errors", "Ignore dependencies and build output", "Use exact hashes for copy detection"].map((label) => <div key={label} className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm"><div className="grid size-5 place-items-center rounded bg-emerald-500/12 text-emerald-400"><Check size={13} /></div>{label}</div>)}</div></section></div>;
}

function Empty({ label }: { label: string }) {
  return <div className="grid min-h-44 place-items-center p-8 text-sm text-muted-foreground"><div className="text-center"><Activity size={24} className="mx-auto mb-3 opacity-50" />{label}</div></div>;
}

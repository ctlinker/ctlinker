import { useEffect, useRef, useState } from "preact/hooks";
import { navigate } from "astro:transitions/client";
import { matchesQuery, type VfsEntry } from "../lib/fs";

interface DockedTTYProps {
  entries: VfsEntry[];
  directories: Record<string, string[]>;
}

interface LogLine {
  id: number;
  kind: "info" | "cmd" | "help" | "ls" | "grep" | "error" | "ok";
  prompt?: string;
  text?: string;
  items?: { label: string; cmd: string; isDir?: boolean }[];
}

const COMMANDS = [
  "help",
  "ls",
  "cd",
  "cat",
  "open",
  "pwd",
  "grep",
  "search",
  "graph",
  "theme",
  "clear",
];

interface TtyStore {
  open: boolean;
  cwd: string;
  history: string[];
  logs: LogLine[];
  nextId: number;
}

const DEFAULT_LOGS: LogLine[] = [
  { id: 1, kind: "info", text: "// ctlinker/web v2.0 synced shell ready" },
  {
    id: 2,
    kind: "info",
    text: "Type help, ls, or click any file in the left tree.",
  },
];

function getTtyStore(): TtyStore | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { __ctlinkerTTY?: TtyStore }).__ctlinkerTTY;
}

function setTtyStore(store: TtyStore) {
  if (typeof window === "undefined") return;
  (window as unknown as { __ctlinkerTTY?: TtyStore }).__ctlinkerTTY = store;
}

export function DockedTTY({ entries, directories }: DockedTTYProps) {
  const saved = getTtyStore();
  const [open, setOpen] = useState(saved?.open ?? true);
  const [cwd, setCwd] = useState(saved?.cwd ?? "~");
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>(saved?.history ?? []);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [logs, setLogs] = useState<LogLine[]>(saved?.logs ?? DEFAULT_LOGS);

  const nextId = useRef(saved?.nextId ?? 3);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pushLog = (line: Omit<LogLine, "id">) => {
    setLogs((prev) => [...prev, { ...line, id: nextId.current++ }]);
  };

  useEffect(() => {
    if (!saved && window.innerWidth < 1024) setOpen(false);
  }, []);

  useEffect(() => {
    setTtyStore({ open, cwd, history, logs, nextId: nextId.current });
    window.dispatchEvent(
      new CustomEvent("workspace:tty-state", { detail: { open } }),
    );
  }, [open, cwd, history, logs]);

  useEffect(() => {
    const onPageLoad = () => {
      window.dispatchEvent(
        new CustomEvent("workspace:tty-state", { detail: { open } }),
      );
    };
    document.addEventListener("astro:page-load", onPageLoad);
    return () => document.removeEventListener("astro:page-load", onPageLoad);
  }, [open]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [logs]);

  useEffect(() => {
    const onToggle = () => {
      setOpen((prev) => {
        const next = !prev;
        if (next) setTimeout(() => inputRef.current?.focus(), 100);
        return next;
      });
    };

    const onClose = () => {
      if (window.innerWidth < 1024) setOpen(false);
    };

    const onUiOpen = (e: Event) => {
      const { path } = (e as CustomEvent<{ path: string }>).detail;
      const entry = entries.find((item) => item.path === path);
      if (entry) setCwd(entry.dir);
      pushLog({ kind: "info", text: `> open ${path}` });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        onToggle();
      } else if (e.key === "`" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        onToggle();
      }
    };

    window.addEventListener("workspace:toggle-tty", onToggle);
    window.addEventListener("workspace:close-drawers", onClose);
    window.addEventListener("workspace:ui-open", onUiOpen);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("workspace:toggle-tty", onToggle);
      window.removeEventListener("workspace:close-drawers", onClose);
      window.removeEventListener("workspace:ui-open", onUiOpen);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [entries]);

  const resolvePath = (target: string) => {
    if (!target || target === "~") return "~";
    if (target === "..") {
      if (cwd === "~") return "~";
      return cwd.split("/").slice(0, -1).join("/") || "~";
    }
    if (target.startsWith("~/")) return target.replace(/\/$/, "");
    return `${cwd}/${target}`.replace(/\/$/, "");
  };

  const runCommand = (rawCmd: string) => {
    const cmdLine = rawCmd.trim();
    if (!cmdLine) return;

    setHistory((prev) => [cmdLine, ...prev]);
    setHistoryIdx(-1);
    pushLog({ kind: "cmd", prompt: cwd, text: cmdLine });

    const [cmd, ...args] = cmdLine.split(/\s+/);
    const arg = args.join(" ");

    switch (cmd.toLowerCase()) {
      case "help":
        pushLog({ kind: "help" });
        break;

      case "pwd":
        pushLog({ kind: "info", text: cwd });
        break;

      case "ls": {
        const items = (directories[cwd] ?? []).map((item) =>
          item.endsWith("/")
            ? { label: item, cmd: `cd ${item.slice(0, -1)}`, isDir: true }
            : { label: item, cmd: `cat ${item}`, isDir: false },
        );
        pushLog({ kind: "ls", items });
        break;
      }

      case "cd": {
        const nextDir = resolvePath(arg);
        if (directories[nextDir]) {
          setCwd(nextDir);
        } else {
          pushLog({ kind: "error", text: `cd: no such directory: ${arg}` });
        }
        break;
      }

      case "cat":
      case "open": {
        if (!arg) {
          pushLog({ kind: "error", text: `usage: ${cmd} <filename>` });
          break;
        }
        const targetPath = resolvePath(arg);
        const entry = entries.find((e) => e.path === targetPath);
        if (entry) {
          setCwd(entry.dir);
          pushLog({ kind: "ok", text: `→ rendered ${entry.path}` });
          navigate(entry.href);
        } else {
          pushLog({ kind: "error", text: `${cmd}: file not found: ${arg}` });
        }
        break;
      }

      case "grep":
      case "search": {
        if (!arg) {
          pushLog({ kind: "error", text: `usage: ${cmd} <keyword | #tag>` });
          break;
        }
        const matches = entries.filter((e) => matchesQuery(e, arg));
        if (!matches.length) {
          pushLog({ kind: "info", text: `no matches for "${arg}"` });
        } else {
          pushLog({
            kind: "grep",
            items: matches.map((e) => ({
              label: e.path,
              cmd: `cat ${e.path}`,
            })),
          });
        }
        break;
      }

      case "graph":
        pushLog({ kind: "ok", text: "→ opened /graph" });
        navigate("/graph");
        break;

      case "theme": {
        const isDark = document.documentElement.classList.toggle("dark");
        localStorage.setItem("ctlinker-theme", isDark ? "dark" : "light");
        window.dispatchEvent(
          new CustomEvent("workspace:theme-change", { detail: { isDark } }),
        );
        pushLog({
          kind: "info",
          text: `theme switched to ${isDark ? "dark" : "light"}`,
        });
        break;
      }

      case "clear":
        setLogs([]);
        break;

      default:
        pushLog({
          kind: "error",
          text: `sh: command not found: ${cmd} (try 'help')`,
        });
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyIdx < history.length - 1) {
        const idx = historyIdx + 1;
        setHistoryIdx(idx);
        setInput(history[idx]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx > 0) {
        const idx = historyIdx - 1;
        setHistoryIdx(idx);
        setInput(history[idx]);
      } else {
        setHistoryIdx(-1);
        setInput("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const parts = input.split(/\s+/);
      if (parts.length === 1) {
        const match = COMMANDS.find((c) => c.startsWith(parts[0]));
        if (match) setInput(`${match} `);
      } else {
        const prefix = parts[parts.length - 1];
        const items = (directories[cwd] ?? []).map((i) => i.replace(/\/$/, ""));
        const match = items.find((i) => i.startsWith(prefix));
        if (match) {
          parts[parts.length - 1] = match;
          setInput(parts.join(" "));
        }
      }
    }
  };

  const handleSubmit = (e: Event) => {
    e.preventDefault();
    runCommand(input);
    setInput("");
  };

  return (
    <aside
      class={`tty-pane ${open ? "translate-x-0" : "translate-x-full lg:hidden"}`}
    >
      <div class="tty-header">
        <div class="flex items-center gap-2">
          <span class="w-1.5 h-1.5 bg-orange-500 inline-block" />
          <span class="text-primary font-semibold">TTY</span>
          <span class="text-muted">/bin/portfolio</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLogs([])}
            class="tty-header-btn"
          >
            CLEAR
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            class="tty-header-btn"
          >
            ×
          </button>
        </div>
      </div>

      <div class="h-4 border-b border-hairline hatch-pattern shrink-0" />

      <div
        ref={outputRef}
        onClick={() => inputRef.current?.focus()}
        class="tty-output"
      >
        {logs.map((line) => {
          if (line.kind === "cmd") {
            return (
              <div key={line.id} class="leading-tight">
                <div class="tty-prompt-top">
                  <span>┌──(</span>
                  <span class="tty-prompt-user">ctlinker㉿web</span>
                  <span>)-[</span>
                  <span class="tty-prompt-path">{line.prompt}</span>
                  <span>]</span>
                </div>
                <div class="tty-prompt-row">
                  <span class="tty-prompt-glyph">└─$</span>
                  <span class="text-primary break-all">{line.text}</span>
                </div>
              </div>
            );
          }
          if (line.kind === "error") {
            return (
              <div key={line.id} class="text-red-400">
                {line.text}
              </div>
            );
          }
          if (line.kind === "ok") {
            return (
              <div key={line.id} class="text-emerald-500">
                {line.text}
              </div>
            );
          }
          if (line.kind === "help") {
            return (
              <div
                key={line.id}
                class="text-secondary space-y-0.5 pl-2 border-l border-hairline"
              >
                <div>
                  <span class="text-primary">ls</span> — list files in current
                  dir
                </div>
                <div>
                  <span class="text-primary">cd &lt;dir&gt;</span> — change dir
                  (.., ~, projects, notes)
                </div>
                <div>
                  <span class="text-primary">cat / open &lt;file&gt;</span> —
                  navigate to file
                </div>
                <div>
                  <span class="text-primary">
                    grep / search &lt;word|#tag&gt;
                  </span>{" "}
                  — search files or tags
                </div>
                <div>
                  <span class="text-primary">pwd</span> ·{" "}
                  <span class="text-primary">theme</span> ·{" "}
                  <span class="text-primary">clear</span>
                </div>
              </div>
            );
          }
          if (line.kind === "ls") {
            return (
              <div key={line.id} class="flex flex-wrap">
                {line.items?.map((item) => (
                  <button
                    key={item.cmd}
                    type="button"
                    onClick={() => runCommand(item.cmd)}
                    class={`${item.isDir ? "text-sky-400" : "text-primary hover:text-accent"} hover:underline mr-3 cursor-pointer`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            );
          }
          if (line.kind === "grep") {
            return (
              <div
                key={line.id}
                class="pl-2 border-l border-hairline space-y-0.5"
              >
                {line.items?.map((item) => (
                  <div key={item.cmd}>
                    <button
                      type="button"
                      onClick={() => runCommand(item.cmd)}
                      class="text-accent hover:underline cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </div>
                ))}
              </div>
            );
          }
          return (
            <div key={line.id} class="text-muted">
              {line.text}
            </div>
          );
        })}
      </div>

      <div class="tty-footer">
        <div class="tty-hints">
          <span>HINT:</span>
          <button
            type="button"
            onClick={() => runCommand("ls")}
            class="tty-hint-btn"
          >
            ls
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => runCommand("cd notes")}
            class="tty-hint-btn"
          >
            cd notes
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => runCommand("grep astro")}
            class="tty-hint-btn"
          >
            grep astro
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => runCommand("help")}
            class="tty-hint-btn"
          >
            help
          </button>
        </div>
        <form onSubmit={handleSubmit} class="tty-form">
          <div class="tty-prompt-top">
            <span>┌──(</span>
            <span class="tty-prompt-user">ctlinker㉿web</span>
            <span>)-[</span>
            <span class="tty-prompt-path">{cwd}</span>
            <span>]</span>
          </div>
          <div class="tty-prompt-row">
            <span class="tty-prompt-glyph">└─$</span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onInput={(e) => setInput((e.target as HTMLInputElement).value)}
              onKeyDown={handleKeyDown}
              autocomplete="off"
              spellcheck={false}
              placeholder="type command..."
              class="tty-input"
            />
          </div>
        </form>
      </div>
    </aside>
  );
}

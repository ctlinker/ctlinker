import { useEffect, useState } from "preact/hooks";

interface StatusBarProps {
  activePath: string;
}

export function StatusBar({ activePath }: StatusBarProps) {
  const [ttyOpen, setTtyOpen] = useState(true);
  const [paneCount, setPaneCount] = useState(3);

  useEffect(() => {
    const compute = (isTtyOpen: boolean) =>
      1 + (window.innerWidth >= 1024 ? 1 : 0) + (isTtyOpen ? 1 : 0);

    setPaneCount(compute(ttyOpen));

    const onTtyState = (e: Event) => {
      const { open } = (e as CustomEvent<{ open: boolean }>).detail;
      setTtyOpen(open);
      setPaneCount(compute(open));
    };

    const onResize = () => setPaneCount(compute(ttyOpen));

    window.addEventListener("workspace:tty-state", onTtyState);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("workspace:tty-state", onTtyState);
      window.removeEventListener("resize", onResize);
    };
  }, [ttyOpen]);

  return (
    <footer class="statusbar">
      <div class="flex items-center h-full">
        <div class="statusbar-mode">NORMAL</div>
        <div class="statusbar-branch">
          <svg class="w-3 h-3 text-accent" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <line x1="6" y1="3" x2="6" y2="15" />
            <circle cx="18" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <path d="M18 9a9 9 0 0 1-9 9" />
          </svg>
          <span>main</span>
        </div>
        <div class="statusbar-path">{activePath}</div>
      </div>

      <div class="flex items-center h-full text-muted">
        <div class="hidden md:flex items-center h-full px-2.5 border-l border-hairline gap-3">
          <span>
            <strong class="text-secondary">Ctrl+J</strong> TTY
          </span>
          <span>
            <strong class="text-secondary">Tab</strong> Complete
          </span>
        </div>
        <div class="statusbar-cell">{paneCount} PANES</div>
        <div class="hidden sm:flex h-full px-2.5 border-l border-hairline bg-elevated text-secondary items-center">
          UTF-8
        </div>
      </div>
    </footer>
  );
}

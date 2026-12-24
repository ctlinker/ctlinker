import { useEffect, useState } from "preact/hooks";

export function TopBar() {
  const [clock, setClock] = useState("--/--/----, --:--:--");
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      setClock(
        `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}, ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
      );
    };

    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    setIsDark(document.documentElement.classList.contains("dark"));

    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent<{ isDark: boolean }>).detail;
      setIsDark(detail.isDark);
    };

    window.addEventListener("workspace:theme-change", onThemeChange);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("workspace:theme-change", onThemeChange);
    };
  }, []);

  const handleToggleTheme = () => {
    const nextDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("ctlinker-theme", nextDark ? "dark" : "light");
    setIsDark(nextDark);
    window.dispatchEvent(new CustomEvent("workspace:theme-change", { detail: { isDark: nextDark } }));
  };

  const handleToggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("workspace:toggle-sidebar"));
  };

  const handleToggleTTY = () => {
    window.dispatchEvent(new CustomEvent("workspace:toggle-tty"));
  };

  return (
    <header class="topbar">
      <div class="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={handleToggleSidebar}
          title="Toggle File Tree"
          class="topbar-btn lg:hidden"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
        </button>

        <a href="/" class="topbar-brand">
          <span class="topbar-brand-dot" />
          <span class="topbar-brand-text">ctlinker://portfolio</span>
        </a>

        <span class="topbar-version">v2.0.0-arch</span>
      </div>

      <div class="flex items-center gap-1.5 sm:gap-2 font-mono text-[11px]">
        <div class="topbar-clock">{clock}</div>

        <a
          href="/graph"
          title="Open Note Graph"
          class="topbar-btn px-2 gap-1.5 text-[11px]"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
            <circle cx="6" cy="18" r="2.5" />
            <circle cx="18" cy="6" r="2.5" />
            <circle cx="18" cy="18" r="2.5" />
            <path d="M8.2 16.2 15.8 7.8M8.5 18h7" />
          </svg>
          <span class="hidden sm:inline">Graph</span>
        </a>

        <button
          type="button"
          onClick={handleToggleTheme}
          title="Toggle Light/Dark Theme"
          class="topbar-btn"
        >
          {isDark ? (
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleTTY}
          title="Toggle Docked TTY (Ctrl+J or `)"
          class="topbar-tty-btn"
        >
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
            <polyline points="4 17 10 11 4 5" />
            <line x1="12" y1="19" x2="20" y2="19" />
          </svg>
          <span class="hidden sm:inline">TTY</span>
          <kbd class="hidden xl:inline text-[10px] opacity-75 ml-0.5">^J</kbd>
        </button>
      </div>
    </header>
  );
}

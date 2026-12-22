import { useEffect } from "preact/hooks";

function enhanceCodeBlocks(root: ParentNode) {
  const article = root.querySelector(".doc-prose");
  if (!article) return;

  // 1) Normalize raw `:::copy{path}` directive blocks rendered by Markdown
  for (const p of Array.from(article.querySelectorAll("p"))) {
    const text = p.textContent?.trim() ?? "";
    const openMatch = text.match(/^:::copy\{([^}]+)\}(?:\r?\n([\s\S]*))?$/);
    if (!openMatch) continue;

    const label = openMatch[1].trim();
    const nextEl = p.nextElementSibling;

    // Case A: `:::copy{file}` followed by a fenced <pre> and closing `:::`
    if (nextEl instanceof HTMLElement && nextEl.tagName === "PRE") {
      nextEl.dataset.copyLabel = label;
      const closing = nextEl.nextElementSibling;
      if (closing?.tagName === "P" && closing.textContent?.trim() === ":::") {
        closing.remove();
      }
      p.remove();
      continue;
    }

    // Case B: inline `:::copy{.gitignore}\n...\n:::` inside a single <p>
    const body = (openMatch[2] ?? "").replace(/\r?\n:::$/, "").trim();
    if (body) {
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = body;
      pre.appendChild(code);
      pre.dataset.copyLabel = label;
      p.replaceWith(pre);
    }
  }

  // 2) Wrap every <pre> in an architectural code compartment with a COPY button
  for (const pre of Array.from(article.querySelectorAll("pre"))) {
    if (pre.parentElement?.classList.contains("code-block")) continue;

    const wrapper = document.createElement("div");
    wrapper.className = "code-block";

    const header = document.createElement("div");
    header.className = "code-block-header";

    const labelWrap = document.createElement("div");
    labelWrap.className = "code-block-label";

    const fileLabel = pre.dataset.copyLabel;
    const lang = pre.getAttribute("data-language") || "";

    if (fileLabel) {
      const badge = document.createElement("span");
      badge.className = "code-block-badge";
      badge.textContent = "file";
      labelWrap.appendChild(badge);

      const textSpan = document.createElement("span");
      textSpan.className = "truncate";
      textSpan.textContent = fileLabel;
      labelWrap.appendChild(textSpan);
    } else {
      const langSpan = document.createElement("span");
      langSpan.textContent = lang || "code";
      labelWrap.appendChild(langSpan);
    }

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "code-block-copy";
    copyBtn.textContent = "Copy";

    copyBtn.addEventListener("click", async () => {
      const raw = pre.innerText.replace(/\n$/, "");
      try {
        await navigator.clipboard.writeText(raw);
        copyBtn.dataset.copied = "true";
        copyBtn.textContent = "Copied";
        window.setTimeout(() => {
          copyBtn.dataset.copied = "false";
          copyBtn.textContent = "Copy";
        }, 1600);
      } catch {
        copyBtn.textContent = "Failed";
        window.setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1600);
      }
    });

    header.appendChild(labelWrap);
    header.appendChild(copyBtn);

    pre.replaceWith(wrapper);
    wrapper.appendChild(header);
    wrapper.appendChild(pre);
  }
}

export function CodeBlockEnhancer() {
  useEffect(() => {
    enhanceCodeBlocks(document);
  }, []);

  return null;
}

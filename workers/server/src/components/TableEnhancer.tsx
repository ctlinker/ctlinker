import { useEffect } from "preact/hooks";

function enhanceTables(root: ParentNode) {
  const article = root.querySelector(".doc-prose");
  if (!article) return;

  for (const table of Array.from(article.querySelectorAll("table"))) {
    if (table.closest(".data-table-card")) continue;

    const colCount = table.querySelectorAll("thead th").length || table.rows[0]?.cells.length || 0;
    const rowCount = table.querySelectorAll("tbody tr").length || Math.max(0, table.rows.length - 1);

    const card = document.createElement("div");
    card.className = "data-table-card";

    const header = document.createElement("div");
    header.className = "data-table-header";

    const label = document.createElement("span");
    label.textContent = "table";

    const meta = document.createElement("span");
    meta.textContent = `${rowCount} rows × ${colCount} cols`;

    header.appendChild(label);
    header.appendChild(meta);

    const scroll = document.createElement("div");
    scroll.className = "data-table-scroll";

    table.classList.add("data-table");
    table.replaceWith(card);
    scroll.appendChild(table);
    card.appendChild(header);
    card.appendChild(scroll);
  }
}

export function TableEnhancer() {
  useEffect(() => {
    enhanceTables(document);
  }, []);

  return null;
}

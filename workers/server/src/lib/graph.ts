import type { VfsEntry } from "./fs";

export type EdgeKind = "tag" | "semantic" | "both";

export interface GraphNode {
  id: string;
  href: string;
  name: string;
  title: string;
  folder: string;
  tags: string[];
  degree: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
  tagScore: number;
  semanticScore: number;
  sharedTags: string[];
  kind: EdgeKind;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "your", "you", "are", "was", "were",
  "have", "has", "had", "not", "but", "can", "will", "just", "into", "more", "some", "than",
  "then", "them", "they", "their", "there", "here", "what", "when", "where", "which", "while",
  "about", "after", "before", "also", "like", "use", "used", "using", "one", "all", "any",
  "our", "out", "its", "it", "is", "in", "on", "of", "to", "as", "at", "by", "or", "an", "be",
  "no", "so", "if", "do", "up", "we", "me", "my", "code", "file", "notes", "note",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[`'"()[\]{}<>|\\/:;,.!?=+*&^%$#@~-]/g, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok));
}

function buildTfIdfVectors(docs: string[][]): Map<string, number>[] {
  const docCount = docs.length;
  const df = new Map<string, number>();

  for (const tokens of docs) {
    const seen = new Set(tokens);
    for (const term of seen) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  return docs.map((tokens) => {
    const tf = new Map<string, number>();
    for (const term of tokens) {
      tf.set(term, (tf.get(term) ?? 0) + 1);
    }

    const vec = new Map<string, number>();
    const total = tokens.length || 1;
    for (const [term, count] of tf.entries()) {
      const idf = Math.log((docCount + 1) / ((df.get(term) ?? 0) + 1)) + 1;
      vec.set(term, (count / total) * idf);
    }
    return vec;
  });
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const val of a.values()) normA += val * val;
  for (const val of b.values()) normB += val * val;
  if (normA === 0 || normB === 0) return 0;

  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const [term, val] of small.entries()) {
    const other = large.get(term);
    if (other !== undefined) dot += val * other;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function buildNoteGraph(entries: VfsEntry[], minWeight = 0.08): GraphData {
  const noteEntries = entries.filter((e) => e.path !== "~/README.md");

  const tokenLists = noteEntries.map((entry) => {
    const weightedTitle = `${entry.title} ${entry.title} ${entry.tags.join(" ")} ${entry.tags.join(" ")}`;
    return tokenize(`${weightedTitle} ${entry.summary} ${entry.searchText}`);
  });

  const vectors = buildTfIdfVectors(tokenLists);
  const degreeMap = new Map<string, number>();
  const edges: GraphEdge[] = [];

  for (let i = 0; i < noteEntries.length; i++) {
    for (let j = i + 1; j < noteEntries.length; j++) {
      const a = noteEntries[i];
      const b = noteEntries[j];

      const tagsA = new Set(a.tags.map((t) => t.toLowerCase()));
      const tagsB = new Set(b.tags.map((t) => t.toLowerCase()));
      const sharedTags = Array.from(tagsA).filter((t) => tagsB.has(t));
      const unionSize = new Set([...tagsA, ...tagsB]).size;
      const tagScore = unionSize > 0 ? sharedTags.length / unionSize : 0;

      const semanticScore = cosineSimilarity(vectors[i], vectors[j]);
      const weight = Number((0.6 * tagScore + 0.4 * semanticScore).toFixed(3));

      if (weight >= minWeight || sharedTags.length > 0) {
        const kind: EdgeKind =
          sharedTags.length > 0 && semanticScore >= 0.1
            ? "both"
            : sharedTags.length > 0
              ? "tag"
              : "semantic";

        edges.push({
          source: a.path,
          target: b.path,
          weight,
          tagScore: Number(tagScore.toFixed(3)),
          semanticScore: Number(semanticScore.toFixed(3)),
          sharedTags,
          kind,
        });

        degreeMap.set(a.path, (degreeMap.get(a.path) ?? 0) + 1);
        degreeMap.set(b.path, (degreeMap.get(b.path) ?? 0) + 1);
      }
    }
  }

  const nodes: GraphNode[] = noteEntries.map((entry) => ({
    id: entry.path,
    href: entry.href,
    name: entry.name,
    title: entry.title,
    folder: entry.dir.replace(/^~\/notes\/?/, "") || "root",
    tags: entry.tags,
    degree: degreeMap.get(entry.path) ?? 0,
  }));

  return { nodes, edges };
}

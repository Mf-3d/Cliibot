import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";

// eslint-disable-next-line no-undef
const rootDir = process.cwd();

const inputPath = path.join(rootDir, "dependency-graph.dot");
const outputPath = path.join(rootDir, "dependency-graph-colored.dot");
const svgPath = path.join(rootDir, "dependency-graph.svg");

const CLUSTER_COLORS = {
  events: "#DCEBFA",
  commands: "#E8E1F8",
  features: "#DDEFE1",
  infrastructure: "#F8E7D5",
  utils: "#E8E8E8",
};

const dotOutput = execFileSync("npx", ["depcruise", "src", "--include-only", "^src", "-T", "dot"], {
  encoding: "utf8",
});

await writeFile(inputPath, dotOutput, "utf8");

let dot = await readFile(inputPath, "utf8");

const clusterPattern = /subgraph "cluster_src\/([^/"]+)"\s*\{/g;

const insertions = [];

for (const match of dot.matchAll(clusterPattern)) {
  const color = CLUSTER_COLORS[match[1]];

  if (!color) continue;

  insertions.push({
    index: match.index + match[0].length,
    color,
  });
}

for (const { index, color } of insertions.reverse()) {
  dot = dot.slice(0, index) + ` style="rounded,filled" fillcolor="${color}" ` + dot.slice(index);
}

await writeFile(outputPath, dot, "utf8");

execFileSync("dot", ["-Tsvg", outputPath, "-o", svgPath]);

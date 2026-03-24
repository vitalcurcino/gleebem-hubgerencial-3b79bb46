import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const projectRoot = "C:/Users/Gleebem/gleebem-hubgerencial-3b79bb46";
const srcRoot = path.join(projectRoot, "src");

const walk = (dir) => {
  const entries = readdirSync(dir);
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      files.push(...walk(fullPath));
      continue;
    }

    if (fullPath.endsWith(".ts") || fullPath.endsWith(".tsx")) {
      files.push(fullPath);
    }
  }

  return files;
};

const normalizeRelative = (fromFile, aliasPath) => {
  const target = path.join(srcRoot, aliasPath);
  let relative = path.relative(path.dirname(fromFile), target).replace(/\\/g, "/");
  if (!relative.startsWith(".")) {
    relative = `./${relative}`;
  }
  return relative;
};

const files = walk(srcRoot);

for (const file of files) {
  const original = readFileSync(file, "utf8");
  const updated = original.replace(/from\s+["']@\/([^"']+)["']/g, (_match, aliasPath) => {
    return `from "${normalizeRelative(file, aliasPath)}"`;
  });

  if (updated !== original) {
    writeFileSync(file, updated, "utf8");
    console.log(file);
  }
}

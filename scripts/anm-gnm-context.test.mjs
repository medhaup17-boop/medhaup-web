import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);

function loadContext(subjects) {
  const empty = async () => [];
  const data = {
    getBatches: empty,
    getDailyCA: empty,
    getMonthlyCA: empty,
    getNorcetResources: empty,
    getPostBySlug: async () => null,
    getPosts: empty,
    getPYQs: empty,
    getResources: empty,
    getSubjects: async () => subjects,
    getSyllabusDownloads: empty,
  };
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    const compiled = { exports: {} };
    cache.set(filename, compiled);
    const source = ts.transpileModule(readFileSync(filename, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText;
    const localRequire = (name) => {
      if (name === "server-only") return {};
      if (name === "@/lib/data") return data;
      if (name.startsWith(".") || name.startsWith("@/")) {
        const base = name.startsWith("@/")
          ? resolve(name.slice(2))
          : resolve(dirname(filename), name);
        return load(existsSync(`${base}.ts`) ? `${base}.ts` : `${base}.tsx`);
      }
      return require(name);
    };
    new Function("require", "module", "exports", source)(localRequire, compiled, compiled.exports);
    return compiled.exports;
  }
  return load(resolve("lib/ai/context.ts"));
}

test("published approximate subject counts cannot replace official, year-labelled ANM/GNM facts", async () => {
  const { buildTrustedPageContext } = loadContext([
    { name: "Life Science", questions: 25, approxQuestions: 25, blurb: "Biology study material." },
    { name: "Logical Reasoning", questions: 12, approxQuestions: 12, blurb: "Reasoning practice." },
  ]);
  const context = await buildTrustedPageContext("/course", 6_500);

  assert.match(context.content, /2026 bulletin subject — Life Science: 40 questions, 50 marks/);
  assert.match(context.content, /2026 bulletin subject — Logical Reasoning: 5 questions, 5 marks/);
  assert.doesNotMatch(context.content, /Life Science: (?:approximately )?25 questions/);
  assert.doesNotMatch(context.content, /Logical Reasoning: (?:approximately )?12 questions/);
  assert.match(context.content, /Do not present the 2026 pattern as confirmed 2027 rules/);
  assert.ok(context.content.length <= 6_500);
});

test("admission answers retain distinct regular-plan and CHAMPION access terms", async () => {
  const { buildTrustedPageContext } = loadContext([]);
  const context = await buildTrustedPageContext("/admission", 6_500);

  assert.match(context.content, /regular full 12-month course fee is ₹1,800.*₹1,500/);
  assert.match(context.content, /separate batch priced at ₹2,000/);
  assert.doesNotMatch(context.content, /₹1,350|₹450 to join|₹900 remaining/);
  assert.match(context.content, /access lasts until the ANM\/GNM 2027 entrance examination/);
  assert.match(context.content, /do not describe it as the regular 12-month plan/);
});

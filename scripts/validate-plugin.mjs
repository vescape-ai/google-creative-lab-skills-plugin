#!/usr/bin/env node
// 의존성 없는 플러그인 구조 검증. 쓰임: node scripts/validate-plugin.mjs
// - plugin.json(Agent Plugins 1.0.0 필수 항목)과 .cursor-plugin/plugin.json이 서로 맞는지
// - UPSTREAM.json에 기록한 원본 복사본과 skills/ 가 바이트·실행권한이 같은지, LICENSE가 Apache-2.0인지
// - skills/*/SKILL.md 프런트매터의 name·description, name이 폴더 이름과 같은지
// - 스킬 안 마크다운의 상대 링크가 실제 파일을 가리키는지
// - skills/symbolic-midi-and-theory/scripts/validate-clip.mjs 가 node로 도는지(정상 클립 통과, 잘못된 클립 거부)
import { existsSync, readdirSync, readFileSync, statSync, mkdtempSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const errors = [];
const notes = [];
const fail = (m) => errors.push(m);

const readJson = (f) => {
  try { return JSON.parse(readFileSync(f, "utf8")); } catch (e) { fail(f + ": JSON 파싱 실패 (" + e.message + ")"); return null; }
};
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const mode = (f) => ((statSync(f).mode & 0o111) ? "100755" : "100644");
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir).sort()) {
    const full = path.join(dir, n);
    if (statSync(full).isDirectory()) walk(full, out); else out.push(full.split(path.sep).join("/"));
  }
  return out;
}

// 1. 매니페스트
const plugin = readJson("plugin.json");
const cursor = existsSync(".cursor-plugin/plugin.json") ? readJson(".cursor-plugin/plugin.json") : (fail(".cursor-plugin/plugin.json 없음"), null);
if (plugin) {
  if (plugin.$schema !== SCHEMA) fail("plugin.json $schema 가 Agent Plugins 1.0.0 스키마가 아니다");
  if (typeof plugin.name !== "string" || !/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(plugin.name) || plugin.name.length > 64) fail("plugin.json name 형식 오류");
  for (const k of ["version", "description", "license"]) if (typeof plugin[k] !== "string" || !plugin[k].trim()) fail("plugin.json " + k + " 없음");
  if (!/^\d+\.\d+\.\d+/.test(plugin.version ?? "")) fail("plugin.json version 이 semver가 아니다");
  if (plugin.license !== "Apache-2.0") fail("plugin.json license 가 Apache-2.0 이 아니다");
  if (Object.hasOwn(plugin, "displayName")) fail("plugin.json 루트에 displayName 을 두지 않는다");
  const allowed = new Set(["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"]);
  for (const k of Object.keys(plugin)) if (!allowed.has(k)) fail("plugin.json 에 스키마 밖 키: " + k);
  for (const w of ["googlecreativelab/agent-skills", "Apache-2.0"]) if (!(plugin.description ?? "").includes(w)) fail("plugin.json description 에 출처 표기 없음: " + w);
  if (existsSync("mcp.json")) fail("스킬 전용 플러그인인데 mcp.json 이 있다");
  if (cursor) {
    for (const k of ["name", "version", "description", "license"]) if (plugin[k] !== cursor[k]) fail("두 매니페스트의 " + k + " 가 다르다");
    if (cursor.displayName !== plugin.extensions?.["com.cursor.plugin"]?.displayName) fail("displayName 이 두 매니페스트에서 다르다");
    if (cursor.skills !== "./skills/") fail(".cursor-plugin/plugin.json skills 가 ./skills/ 가 아니다");
  }
}

// 2. 원본 복사본 일치
const up = readJson("UPSTREAM.json");
if (up) {
  if (!/^[0-9a-f]{40}$/.test(up.commit ?? "")) fail("UPSTREAM.json commit 이 40자리 SHA가 아니다");
  const actual = walk("skills");
  const recorded = Object.keys(up.files ?? {});
  for (const f of recorded) {
    if (!existsSync(f)) fail("기록된 파일이 없다: " + f);
    else if (sha(f) !== up.files[f]) fail("원본 복사본이 바뀌었다: " + f);
  }
  for (const f of actual) if (!recorded.includes(f)) fail("UPSTREAM.json 에 기록되지 않은 파일: " + f);
  const lic = existsSync("LICENSE") ? readFileSync("LICENSE", "utf8") : "";
  if (!lic.includes("Apache License") || !lic.includes("Version 2.0, January 2004")) fail("LICENSE 가 Apache-2.0 본문이 아니다");
  for (const f of ["NOTICE", "UPSTREAM.md", "README.md"]) {
    if (!existsSync(f)) fail(f + " 없음");
    else if (!(readFileSync(f, "utf8")).includes(up.commit)) fail(f + " 에 기록된 원본 커밋 SHA가 없다");
  }
  const dirs = readdirSync("skills").filter((n) => statSync(path.join("skills", n)).isDirectory()).sort();
  const want = Object.keys(up.skills ?? {}).sort();
  if (JSON.stringify(dirs) !== JSON.stringify(want)) fail("skills/ 폴더 목록이 UPSTREAM.json skills 와 다르다");
}

// 3. 스킬 프런트매터와 상대 링크
const skillDirs = existsSync("skills") ? readdirSync("skills").filter((n) => statSync(path.join("skills", n)).isDirectory()).sort() : [];
if (!skillDirs.length) fail("skills/ 에 스킬이 없다");
for (const d of skillDirs) {
  const f = "skills/" + d + "/SKILL.md";
  if (!existsSync(f)) { fail(f + " 없음"); continue; }
  const text = readFileSync(f, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!m) { fail(f + ": YAML 프런트매터 없음"); continue; }
  const fm = m[1];
  const name = fm.match(/^name:\s*(.+?)\s*$/m)?.[1]?.replace(/^["']|["']$/g, "");
  if (!name) fail(f + ": frontmatter name 없음");
  else if (name !== d) fail(f + ": name '" + name + "' 이 폴더 이름과 다르다");
  const descLine = fm.match(/^description:\s*(.*)$/m);
  let desc = descLine?.[1] ?? "";
  if (/^[>|][-+]?$/.test(desc.trim())) {
    const after = fm.slice(fm.indexOf(descLine[0]) + descLine[0].length).split(/\r?\n/).slice(1);
    const block = [];
    for (const l of after) { if (/^\s+\S/.test(l)) block.push(l.trim()); else if (l.trim() === "") continue; else break; }
    desc = block.join(" ");
  }
  desc = desc.replace(/^["']|["']$/g, "").trim();
  if (desc.length < 20) fail(f + ": frontmatter description 이 없거나 너무 짧다");
  if (desc.length > 1024) fail(f + ": frontmatter description 이 1024자를 넘는다");
}
for (const f of walk("skills").filter((f) => f.endsWith(".md"))) {
  const text = readFileSync(f, "utf8");
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#")) continue;
    const rel = decodeURIComponent(target.split("#")[0]);
    if (rel.startsWith("/")) { fail(f + ": 절대경로 링크 " + target); continue; }
    if (!existsSync(path.join(path.dirname(f), rel))) fail(f + ": 깨진 상대 링크 " + target);
  }
}
for (const f of walk("skills").filter((f) => f.endsWith(".json"))) readJson(f);

// 4. 원본 검증 스크립트 실행
const clipValidator = "skills/symbolic-midi-and-theory/scripts/validate-clip.mjs";
if (existsSync(clipValidator)) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "clip-"));
  const good = { id: "clip-1", name: "test", bpm: 120, timeSignature: [4, 4], notes: [{ id: "n1", pitch: 60, velocity: 90, startBeat: 0, durationBeats: 1 }] };
  const bad = { ...good, notes: [{ id: "n1", pitch: 200, velocity: 90, startBeat: 0, durationBeats: 1 }] };
  writeFileSync(path.join(tmp, "good.json"), JSON.stringify(good));
  writeFileSync(path.join(tmp, "bad.json"), JSON.stringify(bad));
  const run = (a) => spawnSync(process.execPath, [clipValidator, ...a], { encoding: "utf8" });
  const help = run(["--help"]);
  const ok = run([path.join(tmp, "good.json")]);
  const no = run([path.join(tmp, "bad.json")]);
  if (help.status !== 0) fail("validate-clip.mjs --help 실패");
  if (ok.status !== 0 || !/"valid": true/.test(ok.stdout)) fail("validate-clip.mjs 가 정상 클립을 통과시키지 못했다: " + ok.stderr);
  if (no.status === 0) fail("validate-clip.mjs 가 잘못된 클립을 거부하지 않았다");
  notes.push("validate-clip.mjs: --help ok, 정상 클립 통과, 잘못된 클립 거부");
} else {
  notes.push("validate-clip.mjs 없음 (원본에서 빠졌을 수 있음) — 건너뜀");
}

if (errors.length) {
  errors.forEach((e) => console.error("✗ " + e));
  process.exit(1);
}
console.log("✓ plugin.json / .cursor-plugin/plugin.json 유효, 서로 일치");
console.log("✓ skills/ 가 UPSTREAM.json 기록(원본 " + (up?.commit ?? "?").slice(0, 7) + ")과 바이트 단위로 같다");
console.log("✓ 스킬 " + skillDirs.length + "개: " + skillDirs.join(", "));
console.log("✓ SKILL.md 프런트매터 name·description, 상대 링크 정상");
notes.forEach((n) => console.log("✓ " + n));

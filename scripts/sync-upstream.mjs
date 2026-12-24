#!/usr/bin/env node
// 원본 googlecreativelab/agent-skills의 모든 <collection>/skills/<skill>/ 폴더를 skills/<skill>/로 그대로 복사한다.
// 컬렉션은 고정하지 않고 매번 찾는다(원본 루트의 하위 폴더 중 skills/ 가 있는 것). 스킬 이름이 컬렉션끼리 겹치면 멈춘다.
// 쓰임:
//   node scripts/sync-upstream.mjs <원본 체크아웃 경로> [--commit <sha>] [--date <iso>]
//   node scripts/sync-upstream.mjs --check <원본 체크아웃 경로>   (복사본이 원본과 같은지만 보고, 다르면 exit 1)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

const UPSTREAM_REPO = "https://github.com/googlecreativelab/agent-skills";
const args = process.argv.slice(2);
const check = args.includes("--check");
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const src = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--commit" && args[i - 1] !== "--date");
if (!src || !existsSync(src)) {
  console.error("원본 체크아웃 경로가 필요하다");
  process.exit(2);
}

const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const dirs = (p) => (isDir(p) ? readdirSync(p).filter((n) => !n.startsWith(".") && isDir(path.join(p, n))).sort() : []);

// 1. 컬렉션·스킬 찾기
const found = new Map(); // skill -> { collection, from }
const collections = {};
const problems = [];
for (const col of dirs(src)) {
  const skillsDir = path.join(src, col, "skills");
  if (!isDir(skillsDir)) continue;
  const names = dirs(skillsDir).filter((s) => existsSync(path.join(skillsDir, s, "SKILL.md")));
  if (!names.length) continue;
  collections[col] = names;
  for (const s of names) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(s)) problems.push(`스킬 폴더 이름이 kebab-case가 아니다: ${col}/skills/${s}`);
    if (found.has(s)) problems.push(`스킬 이름 충돌: '${s}' 가 ${found.get(s).collection} 와 ${col} 에 모두 있다`);
    else found.set(s, { collection: col, from: `${col}/skills/${s}` });
  }
}
if (!found.size) problems.push("원본에서 <collection>/skills/<skill>/SKILL.md 를 하나도 찾지 못했다");
if (problems.length) {
  problems.forEach((p) => console.error("::error::" + p));
  process.exit(1);
}

function walk(dir, base = dir, out = []) {
  for (const n of readdirSync(dir).sort()) {
    const full = path.join(dir, n);
    if (statSync(full).isDirectory()) walk(full, base, out);
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out;
}
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const mode = (f) => (statSync(f).mode & 0o111 ? "100755" : "100644");

// 2. 차이 계산
const want = new Map(); // local path -> { hash, mode, srcPath }
for (const [skill, info] of found) {
  const from = path.join(src, info.from);
  for (const rel of walk(from)) want.set(`skills/${skill}/${rel}`, { hash: sha(path.join(from, rel)), mode: mode(path.join(from, rel)), srcPath: path.join(from, rel) });
}
const have = existsSync("skills") ? walk("skills").map((r) => "skills/" + r) : [];
const diffs = [];
for (const [p, w] of want) {
  if (!existsSync(p)) diffs.push(`A ${p}`);
  else if (sha(p) !== w.hash || mode(p) !== w.mode) diffs.push(`M ${p}`);
}
for (const p of have) if (!want.has(p)) diffs.push(`D ${p}`);
const licenseChanged = existsSync(path.join(src, "LICENSE")) && (!existsSync("LICENSE") || sha("LICENSE") !== sha(path.join(src, "LICENSE")));
if (licenseChanged) diffs.push("M LICENSE");

const prev = existsSync("UPSTREAM.json") ? JSON.parse(readFileSync("UPSTREAM.json", "utf8")) : null;
const summary = { collections, skills: [...found.keys()].sort(), diffs, previousCommit: prev?.commit ?? null };
console.log(JSON.stringify(summary, null, 2));

if (check) process.exit(diffs.length ? 1 : 0);

// 3. 반영
if (diffs.length) {
  rmSync("skills", { recursive: true, force: true });
  for (const [skill, info] of found) {
    mkdirSync(path.join("skills", skill), { recursive: true });
    cpSync(path.join(src, info.from), path.join("skills", skill), { recursive: true, preserveTimestamps: true });
  }
  if (licenseChanged) cpSync(path.join(src, "LICENSE"), "LICENSE");
}

const commit = opt("--commit") ?? prev?.commit;
const commitDate = opt("--date") ?? prev?.commitDate;
const skillsMap = Object.fromEntries([...found.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([s, i]) => [s, i.from]));
const files = {};
for (const p of [...want.keys()].sort()) files[p] = want.get(p).hash;
const next = {
  repository: UPSTREAM_REPO,
  branch: "main",
  commit,
  commitDate,
  license: "Apache-2.0",
  copyright: "Copyright 2026 Google LLC",
  discovery: "원본 루트의 하위 폴더 중 skills/<skill>/SKILL.md 가 있는 폴더를 컬렉션으로 보고, 그 스킬 폴더를 skills/<skill>/ 로 한 글자도 고치지 않고 복사한다.",
  collections,
  skills: skillsMap,
  files,
};
// 기록 커밋이 바뀌면 NOTICE·README에 적힌 이전 SHA(전체·7자리)도 새 SHA로 바꾼다.
const prevCommit = prev?.commit;
if (prevCommit && commit && prevCommit !== commit) {
  for (const f of ["NOTICE", "README.md"]) {
    if (!existsSync(f)) continue;
    const t = readFileSync(f, "utf8");
    let u = t.split(prevCommit).join(commit).replace(new RegExp("(?<![0-9a-f])" + prevCommit.slice(0, 7) + "(?![0-9a-f])", "g"), commit.slice(0, 7));
    const prevDay = (prev?.commitDate ?? "").slice(0, 10);
    const newDay = (commitDate ?? "").slice(0, 10);
    if (prevDay && newDay && prevDay !== newDay) u = u.split("(" + prevDay).join("(" + newDay);
    if (u !== t) writeFileSync(f, u);
  }
}
writeFileSync("UPSTREAM.json", JSON.stringify(next, null, 2) + "\n");
writeUpstreamMd(next);
console.log(diffs.length ? `반영함: ${diffs.length}개 차이` : "복사본은 이미 원본과 같다 (기록만 갱신)");

function writeUpstreamMd(u) {
  const day = (u.commitDate ?? "").slice(0, 10);
  const short = (u.commit ?? "").slice(0, 7);
  const bt = "\u0060";
  const q = (x) => bt + x + bt;
  const rows = Object.entries(u.skills).map(([s, from]) => "| " + q("skills/" + s + "/") + " | " + q(from + "/") + " |").join("\n");
  const cols = Object.entries(u.collections).map(([c, names]) => "- " + q(c + "/") + ": 스킬 " + names.length + "개 (" + names.join(", ") + ")").join("\n");
  const lines = [
    "# Upstream",
    "",
    "이 저장소는 [googlecreativelab/agent-skills](" + u.repository + ") (Apache-2.0)의 스킬 폴더를 고치지 않고 " + q("skills/") + "로 옮긴 Cursor / Grok Bot용 스킬 전용 플러그인이다.",
    q("skills/") + " 안의 파일은 직접 고치지 않는다. 원본이 바뀌면 주간 " + q("upstream-sync") + "가 다시 복사한다.",
    "",
    "## 원본",
    "",
    "| 항목 | 값 |",
    "|---|---|",
    "| 저장소 | " + u.repository + " |",
    "| 브랜치 | " + q(u.branch) + " |",
    "| 커밋 | [" + q(u.commit) + "](" + u.repository + "/tree/" + u.commit + ") (" + q(short) + ") |",
    "| 커밋 시각 | " + u.commitDate + " (" + day + ") |",
    "| 라이선스 | Apache-2.0 (루트 " + q("LICENSE") + "는 원본 " + q("LICENSE") + "와 같다). 원본에는 " + q("NOTICE") + " 파일이 없다. |",
    "| 저작권 표시 | " + u.copyright + " (스킬 스크립트 머리말 기준) |",
    "",
    "고지 파일은 루트 " + q("NOTICE") + ". 가져온 파일별 sha256은 " + q("UPSTREAM.json") + "에 있고 테스트가 이를 확인한다.",
    "",
    "## 가져온 컬렉션",
    "",
    cols,
    "",
    "## 파일 대응",
    "",
    "| 이 저장소 경로 | 원본 경로 |",
    "|---|---|",
    "| " + q("LICENSE") + " | " + q("LICENSE") + " |",
    rows,
    "",
    "가져오지 않은 것: 원본 루트의 README·CONTRIBUTING 등 문서, 컬렉션의 " + q("README.md") + ", Antigravity용 " + q("<collection>/plugin.json") + ", " + q("THIRD_PARTY_NOTICES.md") + ", 예제 앱(" + q("<collection>/examples/") + ").",
    "예제 앱의 제3자 샘플·폰트는 원본 Apache-2.0과 다른 라이선스(CC BY, CC0, OFL 등)라서 옮기지 않았다.",
    "",
    "## 동기화 정책",
    "",
    "- 매주 월요일 09:47 KST(그리고 수동 실행)에 " + q(".github/workflows/upstream-sync.yml") + "이 원본 " + q("main") + " HEAD를 본다.",
    "- 컬렉션은 고정 목록이 아니라 매번 찾는다. 원본에 새 컬렉션(" + q("<새폴더>/skills/*") + ")이 생기면 자동으로 함께 복사된다.",
    "- 서로 다른 컬렉션에 같은 스킬 이름이 있으면 동기화를 멈추고 실패로 표시한다(덮어쓰지 않는다).",
    "- 원본에서 없어진 스킬·파일은 복사본에서도 지운다. 초안 PR 본문에 바뀐 파일 목록이 붙는다.",
    "- 원본 라이선스가 Apache-2.0이 아니게 되면 동기화를 멈춘다.",
    "- 결과가 바뀌면 " + q("upstream-sync/auto") + " 브랜치로 **초안 PR**을 연다. 자동 병합하지 않는다. tinkabot 주간 점검이 diff를 보고 병합한다.",
    "- 이 저장소가 더한 파일: " + ["plugin.json", ".cursor-plugin/plugin.json", "README.md", "NOTICE", "UPSTREAM.md", "UPSTREAM.json", "scripts/", "test/", ".github/workflows/"].map(q).join(", ") + ".",
    "",
  ];
  writeFileSync("UPSTREAM.md", lines.join("\n"));
}

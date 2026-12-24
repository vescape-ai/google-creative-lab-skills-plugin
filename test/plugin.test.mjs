import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import test from "node:test";

const upstream = JSON.parse(readFileSync("UPSTREAM.json", "utf8"));

test("validate-plugin passes", () => {
  const r = spawnSync(process.execPath, ["scripts/validate-plugin.mjs"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("the eight GemJam skills are present", () => {
  const expected = [
    "audio-harmonic-analysis", "interactive-piano-keyboard", "llm-symbolic-music-generation",
    "midi-capture-and-assessment", "piano-roll-visualization", "sheet-music-engraving",
    "symbolic-midi-and-theory", "web-audio-synth-transport",
  ];
  for (const s of expected) assert.ok(existsSync("skills/" + s + "/SKILL.md"), s);
  assert.equal(upstream.skills["symbolic-midi-and-theory"], "gemjam/skills/symbolic-midi-and-theory");
});

test("upstream validate-clip.mjs accepts a valid clip and rejects an invalid one", () => {
  const script = "skills/symbolic-midi-and-theory/scripts/validate-clip.mjs";
  const good = JSON.stringify({ id: "c", name: "n", bpm: 90, timeSignature: [3, 4], notes: [{ id: "a", pitch: 64, velocity: 80, startBeat: 0, durationBeats: 0.5 }] });
  const ok = spawnSync(process.execPath, [script, "-"], { input: good, encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  const bad = spawnSync(process.execPath, [script, "-"], { input: "{not json", encoding: "utf8" });
  assert.notEqual(bad.status, 0);
});

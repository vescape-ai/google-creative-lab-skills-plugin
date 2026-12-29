# Google Creative Lab 스킬 — GemJam 음악·오디오 (agent-skills wrap)

[googlecreativelab/agent-skills](https://github.com/googlecreativelab/agent-skills)(Apache-2.0, Copyright 2026 Google LLC)의 스킬을 그대로 옮긴 Grok Bot / Cursor용 **스킬 전용** Agent 플러그인입니다. 지금은 원본의 GemJam 컬렉션(`gemjam/skills/`)에 있는 음악·오디오 스킬 8개를 담고 있습니다.

> Wraps Google Creative Lab's agent-skills for Grok Bot / Cursor agents. Skill-only: no MCP server, no API key. Not affiliated with or endorsed by Google LLC.

## 설치 (팀 마켓플레이스)

1. Cursor 대시보드 → **Plugins** → 팀 마켓플레이스에서 GitHub URL로 가져오기
2. URL: `https://github.com/vescape-ai/google-creative-lab-skills-plugin`

아직 팀 마켓플레이스에는 등록하지 않았습니다.

### Claude Code

```text
/plugin marketplace add vescape-ai/google-creative-lab-skills-plugin
/plugin install google-creative-lab-skills@google-creative-lab-skills-plugin
```

```bash
claude plugin marketplace add vescape-ai/google-creative-lab-skills-plugin
claude plugin install google-creative-lab-skills@google-creative-lab-skills-plugin
```

### Codex CLI

```bash
codex plugin marketplace add vescape-ai/google-creative-lab-skills-plugin
codex plugin add google-creative-lab-skills@google-creative-lab-skills-plugin
```

Codex CLI 안에서 `/plugins`로 설치할 수도 있으며, 설치 후 새 세션을 시작합니다. 스킬 전용 플러그인이므로 추가 설정 없이 그대로 동작합니다.

## 스킬 8개 (GemJam)

| 스킬 | 쓰는 곳 |
|---|---|
| [`symbolic-midi-and-theory`](skills/symbolic-midi-and-theory/SKILL.md) | 박자 기반 음악 데이터(`MusicalClip`), 음이름 표기, 조성 판별, 클립 검증 스크립트 |
| [`sheet-music-engraving`](skills/sheet-music-engraving/SKILL.md) | VexFlow로 악보 조판: 리듬 분할, 붙임줄, 성부 분리 |
| [`piano-roll-visualization`](skills/piano-roll-visualization/SKILL.md) | 피아노 롤 격자, 재생 위치선, 스크럽, 녹음 미리보기 |
| [`web-audio-synth-transport`](skills/web-audio-synth-transport/SKILL.md) | Tone.js·Web Audio 신스, 오디오 클록 재생, 루프, 메트로놈 |
| [`interactive-piano-keyboard`](skills/interactive-piano-keyboard/SKILL.md) | 포인터·컴퓨터 키보드·Web MIDI 입력 건반 |
| [`midi-capture-and-assessment`](skills/midi-capture-and-assessment/SKILL.md) | MIDI 연주 녹음, 카운트인, 음정·박자 평가 |
| [`llm-symbolic-music-generation`](skills/llm-symbolic-music-generation/SKILL.md) | LLM으로 음악 생성·변형·화성 붙이기, 레슨·연습 문제 라우팅 |
| [`audio-harmonic-analysis`](skills/audio-harmonic-analysis/SKILL.md) | 녹음에서 조성·템포·다운비트·코드 진행 분석 |

스킬은 특정 모델 전용이 아닌 범용 지침입니다. 원본 Antigravity용 매니페스트(`gemjam/plugin.json`)는 이름만 담고 있어 가져오지 않았습니다. `GEMINI_API_KEY`는 원본 **예제 앱**을 실행할 때만 필요하고, 예제 앱은 이 플러그인에 넣지 않았으므로 플러그인을 쓰는 데 키가 필요 없습니다.

## English

This repository repackages the skills from [googlecreativelab/agent-skills](https://github.com/googlecreativelab/agent-skills) as a skill-only Cursor / Agent Plugin. It currently ships the eight GemJam music and audio skills listed above. Each `skills/<skill>/` folder is copied byte-for-byte from `gemjam/skills/<skill>/` at upstream commit [`837d059`](https://github.com/googlecreativelab/agent-skills/tree/837d0592e5c22efb611826f5cc3ddb150f5eae91). The skills are model-agnostic. The weekly upstream sync discovers every `<collection>/skills/*` folder in the upstream repository, so collections added later by Google Creative Lab are picked up automatically; if two collections contain a skill with the same name, the sync stops and fails instead of overwriting.

## 원본과의 관계

- `skills/<skill>/`는 원본 커밋 [`837d059`](https://github.com/googlecreativelab/agent-skills/tree/837d0592e5c22efb611826f5cc3ddb150f5eae91)(2026-12-14)의 `gemjam/skills/<skill>/`를 **한 글자도 고치지 않고** 복사했습니다. 파일별 sha256은 `UPSTREAM.json`, 자세한 대응표와 동기화 정책은 [`UPSTREAM.md`](UPSTREAM.md)에 있습니다.
- `LICENSE`는 원본 Apache-2.0 원문 그대로이고, 저작권 고지는 [`NOTICE`](NOTICE)에 있습니다.
- 이 저장소가 더한 것: `plugin.json`, `.cursor-plugin/plugin.json`, 검증 스크립트, 테스트, 워크플로, 이 README.
- 원본 예제 앱(`gemjam/examples/`)과 그 안의 제3자 샘플·폰트는 가져오지 않았습니다.

## 검증

```bash
npm ci
npm test          # node --test
npm run validate  # 매니페스트·복사본 해시·프런트매터·상대 링크·validate-clip.mjs 실행
```

원본을 직접 다시 맞추려면:

```bash
git clone https://github.com/googlecreativelab/agent-skills /tmp/gcl
node scripts/sync-upstream.mjs /tmp/gcl --commit "$(git -C /tmp/gcl rev-parse HEAD)" --date "$(git -C /tmp/gcl log -1 --format=%cI)"
```

## 주간 자동 갱신 (초안 PR)

매주 월요일 09:47 KST에 `.github/workflows/upstream-sync.yml`이 원본 `main`을 확인합니다. 바뀐 것이 있으면 검증을 돌린 뒤 `upstream-sync/auto` 브랜치로 초안 PR을 열거나 갱신합니다. 자동 병합하지 않습니다. GitHub 기본 토큰으로 연 PR의 CI는 승인 대기로 멈추므로, 이 워크플로가 그 실행을 직접 승인합니다(PAT 없음).

## 라이선스

Apache-2.0. 원본 저작권은 Google LLC에 있습니다. 원본 README의 안내대로 Apache-2.0은 제3자 음악 저작물(악곡, 악보, 녹음 등)에 대한 권리를 주지 않습니다.

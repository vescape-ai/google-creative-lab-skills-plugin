# Upstream

이 저장소는 [googlecreativelab/agent-skills](https://github.com/googlecreativelab/agent-skills) (Apache-2.0)의 스킬 폴더를 고치지 않고 `skills/`로 옮긴 Cursor / Grok Bot용 스킬 전용 플러그인이다.
`skills/` 안의 파일은 직접 고치지 않는다. 원본이 바뀌면 주간 `upstream-sync`가 다시 복사한다.

## 원본

| 항목 | 값 |
|---|---|
| 저장소 | https://github.com/googlecreativelab/agent-skills |
| 브랜치 | `main` |
| 커밋 | [`837d0592e5c22efb611826f5cc3ddb150f5eae91`](https://github.com/googlecreativelab/agent-skills/tree/837d0592e5c22efb611826f5cc3ddb150f5eae91) (`837d059`) |
| 커밋 시각 | 2026-12-14T19:55:37Z (2026-12-14) |
| 라이선스 | Apache-2.0 (루트 `LICENSE`는 원본 `LICENSE`와 같다). 원본에는 `NOTICE` 파일이 없다. |
| 저작권 표시 | Copyright 2026 Google LLC (스킬 스크립트 머리말 기준) |

고지 파일은 루트 `NOTICE`. 가져온 파일별 sha256은 `UPSTREAM.json`에 있고 테스트가 이를 확인한다.

## 가져온 컬렉션

- `gemjam/`: 스킬 8개 (audio-harmonic-analysis, interactive-piano-keyboard, llm-symbolic-music-generation, midi-capture-and-assessment, piano-roll-visualization, sheet-music-engraving, symbolic-midi-and-theory, web-audio-synth-transport)

## 파일 대응

| 이 저장소 경로 | 원본 경로 |
|---|---|
| `LICENSE` | `LICENSE` |
| `skills/audio-harmonic-analysis/` | `gemjam/skills/audio-harmonic-analysis/` |
| `skills/interactive-piano-keyboard/` | `gemjam/skills/interactive-piano-keyboard/` |
| `skills/llm-symbolic-music-generation/` | `gemjam/skills/llm-symbolic-music-generation/` |
| `skills/midi-capture-and-assessment/` | `gemjam/skills/midi-capture-and-assessment/` |
| `skills/piano-roll-visualization/` | `gemjam/skills/piano-roll-visualization/` |
| `skills/sheet-music-engraving/` | `gemjam/skills/sheet-music-engraving/` |
| `skills/symbolic-midi-and-theory/` | `gemjam/skills/symbolic-midi-and-theory/` |
| `skills/web-audio-synth-transport/` | `gemjam/skills/web-audio-synth-transport/` |

가져오지 않은 것: 원본 루트의 README·CONTRIBUTING 등 문서, 컬렉션의 `README.md`, Antigravity용 `<collection>/plugin.json`, `THIRD_PARTY_NOTICES.md`, 예제 앱(`<collection>/examples/`).
예제 앱의 제3자 샘플·폰트는 원본 Apache-2.0과 다른 라이선스(CC BY, CC0, OFL 등)라서 옮기지 않았다.

## 동기화 정책

- 매주 월요일 09:47 KST(그리고 수동 실행)에 `.github/workflows/upstream-sync.yml`이 원본 `main` HEAD를 본다.
- 컬렉션은 고정 목록이 아니라 매번 찾는다. 원본에 새 컬렉션(`<새폴더>/skills/*`)이 생기면 자동으로 함께 복사된다.
- 서로 다른 컬렉션에 같은 스킬 이름이 있으면 동기화를 멈추고 실패로 표시한다(덮어쓰지 않는다).
- 원본에서 없어진 스킬·파일은 복사본에서도 지운다. 초안 PR 본문에 바뀐 파일 목록이 붙는다.
- 원본 라이선스가 Apache-2.0이 아니게 되면 동기화를 멈춘다.
- 결과가 바뀌면 `upstream-sync/auto` 브랜치로 **초안 PR**을 연다. 자동 병합하지 않는다. tinkabot 주간 점검이 diff를 보고 병합한다.
- 이 저장소가 더한 파일: `plugin.json`, `.cursor-plugin/plugin.json`, `README.md`, `NOTICE`, `UPSTREAM.md`, `UPSTREAM.json`, `scripts/`, `test/`, `.github/workflows/`.

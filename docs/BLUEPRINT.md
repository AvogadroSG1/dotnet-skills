# `dotnet-skills` Architecture Blueprint

This document is the canonical engineering blueprint for **`dotnet-skills`** — a progressively disclosed C# / .NET engineering knowledge corpus built on **OKF v0.3** (Open Knowledge Format), integrated across **Claude Code**, **OpenAI Codex**, **Pi**, and **OMP**, and instrumented with a shared local **Usage Log** for evidence-based pruning.

---

## 1. System Overview & Ubiquitous Language

### Why Progressive Disclosure (3-Step Funnel)

Registering 15+ separate .NET skills at the harness top level bloats every session's system prompt with thousands of tokens of overlapping descriptions and triggers. `dotnet-skills` solves this by registering **one** lightweight **Router Skill** (`SKILL.md`) and routing agents through a deterministic 3-step funnel:

1. **Check precedence first** — Project-declared conventions > personal **Baseline Guide** (`dotnet.md`) > specialized **Topic Guide**. Load `dotnet.md` when editing C# / .NET source or project configuration in a repository without explicit style, architecture, or testing conventions.
2. **Pick 1–2 matching categories** from the **Router Skill** or **Root Index** (`index.md`) using inline `` `tags: ...` `` and descriptions; ignore unrelated domains.
3. **Open that Category Index** (`<category>/index.md`), then read **only** the specific **Topic Guide** (`<category>/<topic>/guide.md`) and, if needed, its deep references (`<category>/<topic>/references/*.md`).

### Ubiquitous Language

All docs, hooks, extensions, and scripts share the canonical vocabulary defined in [`GLOSSARY.md`](../GLOSSARY.md):

| Canonical Term | Definition | Avoid |
| --- | --- | --- |
| **Router Skill** | The single harness-registered entry skill (`SKILL.md`) that advertises the corpus to an agent and directs it into the index hierarchy. | Root skill, master skill, meta-skill |
| **Root Index** | The top-level table of contents (`index.md`) for the entire knowledge bundle, summarizing each domain category and the baseline precedence rule. | Root TOC, main index, manifest |
| **Category Index** | A mid-layer table of contents (`<category>/index.md`) for one .NET domain grouping, summarizing its Topic Guides and deep references. | Sub-TOC, group index, section index |
| **Topic Guide** | A focused C# / .NET subject guide (`<category>/<topic>/guide.md`) together with its supporting `references/`. | Topic Skill, sub-skill, leaf skill, module, concept doc |
| **Baseline Guide** | The personal default C# / .NET language, hexagonal architecture, testing, dependency, configuration, DI, ErrorOr, and audit/security conventions (`dotnet.md`) that apply whenever a project does not declare its own convention. | Style guide, personal rules, defaults file |
| **Trigger Hook** | An optional, deterministic harness hook or extension that detects .NET work and nudges the agent to consult the Root Index. | Auto-loader, interceptor, pre-hook |
| **Usage Log** | The user-level JSONL event stream (`~/.local/state/dotnet-skills/usage.jsonl`) recording when the Trigger Hook fires and which guides or references an agent reads. | Telemetry, metrics file, analytics log |

**Precedence Rule:** `project-declared conventions > Baseline Guide (dotnet.md) > Topic Guide`.

### Cross-Harness Architecture

```mermaid
flowchart TB
    subgraph Harnesses["Agent Harnesses"]
        CC["Claude Code<br/>(settings.json / APM)"]
        CX["OpenAI Codex<br/>(hooks.json / APM)"]
        OMP["OMP<br/>(omp plugin / package.json)"]
        PI["Pi<br/>(pi install / package.json)"]
    end

    subgraph Triggers["Deterministic Trigger & Telemetry Layer"]
        PY["hooks/dotnet_skills_hook.py<br/>SessionStart / PreToolUse / PostToolUse"]
        TS["extensions/dotnet-skills.ts<br/>before_agent_start / tool_call / tool_result"]
    end

    subgraph Funnel["OKF v0.3 Progressive-Disclosure Corpus"]
        RS["Router Skill<br/>SKILL.md"]
        RI["Root Index<br/>index.md"]
        BG["Baseline Guide<br/>dotnet.md"]
        CI["Category Index<br/>&lt;category&gt;/index.md"]
        TG["Topic Guide<br/>&lt;category&gt;/&lt;topic&gt;/guide.md"]
        REF["Deep References<br/>references/*.md"]

        RS --> RI
        RI --> BG
        RI --> CI
        CI --> TG
        TG --> REF
    end

    subgraph Analytics["Feedback Loop"]
        LOG["Usage Log<br/>~/.local/state/dotnet-skills/usage.jsonl"]
        REP["scripts/usage_report.py<br/>Funnel, Top Guides, 0-Read Audit"]
        LOG --> REP
    end

    CC --> PY
    CX --> PY
    OMP --> TS
    PI --> TS

    PY -- "nudge (additionalContext)" --> RI
    TS -- "nudge (message / additionalContext / steer)" --> RI
    PY -- "append JSONL (claude / codex)" --> LOG
    TS -- "append JSONL (omp / pi)" --> LOG
```

---

## 2. Repository Layout & Category Breakdown

```text
dotnet-skills/
├── SKILL.md                            # Single Router Skill (YAML frontmatter + 3-step funnel + 5 categories)
├── index.md                            # OKF v0.3 Root Index (Baseline + 5 Categories)
├── dotnet.md                           # Personal Baseline Guide (type: Baseline Guide)
├── GLOSSARY.md                         # Ubiquitous language & avoided synonyms
├── LICENSE                             # MIT license
├── apm.yml                             # APM package manifest (targets: [codex, claude])
├── package.json                        # OMP plugin & Pi package manifest (omp/pi fields)
├── docs/
│   └── BLUEPRINT.md                    # This architecture blueprint
├── hooks/
│   ├── README.md                       # Claude Code & Codex setup docs
│   ├── hooks.json                      # Unified hook manifest (discovered in an APM dependency install)
│   ├── dotnet_skills_hook.py           # Stdlib-only Python 3 trigger & Usage Log hook
│   └── examples/
│       ├── claude-settings.json        # Manual Claude Code settings.json snippet
│       └── codex-hooks.json            # Manual Codex hooks.json snippet
├── extensions/
│   ├── README.md                       # OMP & Pi install/setup docs
│   └── dotnet-skills.ts                # Zero-dependency TypeScript extension for OMP + Pi
├── scripts/
│   ├── validate_bundle.py              # OKF v0.3 conformance, parity & link integrity validator
│   └── usage_report.py                 # Funnel conversion, top guides & 0-read guide audit
├── tests/
│   └── dotnet-skills.extension.test.ts # Bun test suite for OMP & Pi extension helpers + lifecycle
└── <category>/                         # 5 domain categories (15 Topic Guides, 11 deep references)
    ├── index.md                        # Category Index (NO YAML frontmatter per OKF v0.3 §8)
    └── <topic>/
        ├── guide.md                    # Topic Guide (type: Topic Guide)
        └── references/*.md             # Optional deep reference documents
```

### Category & Topic Guide Breakdown (5 Categories, 15 Topic Guides, 11 Deep References)

| Category Directory | Category Index | Topic Guides | Deep Refs | Guides Included |
| --- | --- | ---: | ---: | --- |
| `core-language/` | [`core-language/index.md`](../core-language/index.md) | 4 | 2 | `csharp-async`, `csharp-docs`, `dotnet-design-pattern-review`, `dotnet-timezone` (`references/code-patterns.md`, `references/timezone-index.md`) |
| `testing-quality/` | [`testing-quality/index.md`](../testing-quality/index.md) | 2 | 0 | `csharp-nunit`, `dotnet-test-frameworks` |
| `apis-cli/` | [`apis-cli/index.md`](../apis-cli/index.md) | 3 | 0 | `aspnet-minimal-api-openapi`, `minimal-api-file-upload`, `system-commandline-cli` |
| `mcp-servers/` | [`mcp-servers/index.md`](../mcp-servers/index.md) | 4 | 9 | `mcp-csharp-create` (2 refs), `mcp-csharp-debug` (2 refs), `mcp-csharp-test` (2 refs), `mcp-csharp-publish` (3 refs) |
| `build-observability/` | [`build-observability/index.md`](../build-observability/index.md) | 2 | 0 | `msbuild-server`, `configuring-opentelemetry-dotnet` |

---

## 3. OKF v0.3 Format Specification & Validation (`scripts/validate_bundle.py`)

[`scripts/validate_bundle.py`](../scripts/validate_bundle.py) is a stdlib-only Python 3 script that enforces **6 checks** and exits non-zero on any violation:

1. **Single `SKILL.md` check**: Scans `ROOT.rglob("SKILL.md")` (excluding hidden paths and `apm_modules/`) and asserts strictly `["SKILL.md"]`.
2. **Root Index frontmatter**: Asserts `index.md` has `okf_version: "0.3"` plus non-empty `title` and `description`.
3. **Router Skill frontmatter & category parity**: Asserts `SKILL.md` has `name: dotnet-skills` and non-empty `description`, and that category index links in `SKILL.md` match `index.md` and `EXPECTED_CATEGORIES` (`core-language`, `testing-quality`, `apis-cli`, `mcp-servers`, `build-observability`) in identical order.
4. **Baseline Guide frontmatter**: Asserts `dotnet.md` has `type: Baseline Guide`.
5. **Category Indexes & Topic Guides**: Asserts every `<category>/index.md` has **no** YAML frontmatter (OKF v0.3 §8), links every `<topic>/guide.md` in its category, every `guide.md` has `type: Topic Guide` + non-empty `title`/`description`/`tags`/`status`, and total Topic Guide count equals `15`.
6. **Link integrity & zero leftover template strings**: Asserts every relative Markdown link across root and category Markdown resolves to an existing file, and zero leftover upstream or template strings remain in `SKILL.md`, `index.md`, `dotnet.md`, or any category tree.

---

## 4. Multi-Harness Integration & Trigger Detection

`dotnet-skills` ships two zero-external-dependency integrations sharing identical .NET workspace detection, polyglot fallback rules, bash read-command filters, and JSONL Usage Log schema:

- **Claude Code & OpenAI Codex**: [`hooks/dotnet_skills_hook.py`](../hooks/dotnet_skills_hook.py) + [`hooks/hooks.json`](../hooks/hooks.json) (discovered in an APM dependency install; see [`hooks/README.md`](../hooks/README.md) for install commands) + [`apm.yml`](../apm.yml).
- **OMP & Pi**: [`extensions/dotnet-skills.ts`](../extensions/dotnet-skills.ts) + [`package.json`](../package.json).

### Trigger Markers

- **Exact config basenames (case-insensitive)**: `global.json`, `directory.build.props`, `directory.build.targets`, `directory.packages.props`, `nuget.config`.
- **File suffixes (case-insensitive)**: `.cs`, `.csproj`, `.sln`, `.slnx`.
- **Workspace detection** (`is_dotnet_workspace` / `isDotnetWorkspace`): returns true if any exact config file exists in `cwd`, or any file ending in `.cs`, `.csproj`, `.sln`, or `.slnx` exists in `cwd` or one level down in a non-hidden child directory.
- **Polyglot command/patch/input regex**: `(?:\.(?:cs|csproj|slnx?)\b|\bdotnet\b|\bmsbuild\b|\bDirectory\.(?:Build|Packages)\.(?:props|targets)\b|\bglobal\.json\b|\bMSBUILDUSESERVER\b)`.
- **Bundle discovery & OMP URI**: `SKILL.md` header `^name:\s*['"]?dotnet-skills['"]?\s*$`, skill directories `.{agents,claude,omp,omp/agent,pi,pi/agent}/skills/dotnet-skills`, OMP URI `skill://dotnet-skills/...`, label `dotnet-skills`, custom message type `dotnet-skills-nudge`, temp nudge marker `dotnet-skills-nudged-<sha256(session_id)[:12]>`.

### Environment Overrides

- `DOTNET_SKILLS_ROOT`: Override the resolved bundle root path.
- `DOTNET_SKILLS_LOG_DIR`: Override where `usage.jsonl` is stored (default `~/.local/state/dotnet-skills`).

---

## 5. Usage Log & Analytics (`scripts/usage_report.py`)

Both hooks and extensions append silent JSONL records (`ts`, `harness`, `session_id`, `project`, `event`, `target`) to `~/.local/state/dotnet-skills/usage.jsonl` across 6 funnel stages: `hook_nudged`, `router_loaded`, `index_read`, `baseline_read` (`dotnet.md`), `guide_read`, and `reference_read`. Broad search commands (`rg`, `grep`, `find`, `ls`, etc.) are excluded so searching the bundle never inflates read counts.

---

## 6. Verification Commands

Run all four checks from the repository root:

```sh
# 1. OKF v0.3 bundle conformance, link integrity & parity
python3 scripts/validate_bundle.py

# 2. OMP & Pi extension unit + lifecycle tests
bun test tests/dotnet-skills.extension.test.ts

# 3. Python hook end-to-end smoke test
TMP_DIR=$(mktemp -d)
touch "$TMP_DIR/App.csproj"
printf '{"hook_event_name":"SessionStart","session_id":"smoke-1","cwd":"%s","source":"startup"}\n' "$TMP_DIR" \
  | DOTNET_SKILLS_LOG_DIR="$TMP_DIR" python3 hooks/dotnet_skills_hook.py --harness claude
printf '{"hook_event_name":"PostToolUse","session_id":"smoke-1","cwd":"%s","tool_name":"Read","tool_input":{"file_path":"%s/core-language/csharp-async/guide.md"}}\n' "$TMP_DIR" "$PWD" \
  | DOTNET_SKILLS_LOG_DIR="$TMP_DIR" python3 hooks/dotnet_skills_hook.py --harness claude
python3 scripts/usage_report.py --log "$TMP_DIR/usage.jsonl"
rm -rf "$TMP_DIR"

# 4. Default usage report sanity check
python3 scripts/usage_report.py
```

# ERVION Technologies — Agent Model Matrix

This document provides model recommendations for each agent based on verified capabilities in the current OpenCode environment.

**Status**: Recommendations based on model availability inspection. **Capabilities not yet verified through actual task execution.** All entries marked UNVERIFIED until tested.

---

## 1. Available Models in Current Environment

Inspected via `opencode models` command (OpenCode v2.5.1):

### Google (Gemini/Gemma)
| Model ID | Notes |
|----------|-------|
| `google/gemini-4-carbon` | Latest Gemini 4 series |
| `google/gemini-4-hydrogen` | Latest Gemini 4 series |
| `google/gemini-4-neon` | Latest Gemini 4 series |
| `google/gemini-3.8-flash` | Flash variant |
| `google/gemini-3.6-flash` | Flash variant |
| `google/gemini-3.5-flash-lite` | Lite variant |
| `google/gemini-3.1-pro-preview` | Pro preview |
| `google/gemini-3.1-pro-preview-customtools` | Pro with custom tools |
| `google/gemini-flash-latest` | Latest flash |
| `google/gemini-flash-lite-latest` | Latest flash lite |
| `google/gemini-pro-latest` | Latest pro |
| `google/gemma-4-26b-a4b-it` | Gemma 4 26B |
| `google/gemma-4-31b-it` | Gemma 4 31B |

### Groq
| Model ID | Notes |
|----------|-------|
| `groq/openai/gpt-oss-120b` | GPT-OSS 120B (open weight) |
| `groq/openai/gpt-oss-20b` | GPT-OSS 20B (open weight) |
| `groq/qwen/qwen3.8-27b` | Qwen 3.8 27B |
| `groq/allam-2-7b` | ALLAM 2 7B |
| `groq/meta-llama/llama-prompt-guard-2-22m` | Prompt guard (small) |
| `groq/meta-llama/llama-prompt-guard-2-86m` | Prompt guard (small) |
| `groq/openai/gpt-oss-safeguard-20b` | Safeguard model |

### NVIDIA
| Model ID | Notes |
|----------|-------|
| `nvidia/nvidia/nemotron-3-ultra-550b-a55b` | **Current session model** — Nemotron 3 Ultra |
| `nvidia/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` | Nemotron 3 Nano reasoning |
| `nvidia/nvidia/nemotron-3.5-lightning-30b-a3b` | Nemotron 3.5 Lightning |
| `nvidia/nvidia/nemotron-3.5-bolt-e4b` | Nemotron 3.5 Bolt |
| `nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b` | Nemotron 3.5 Super VL |
| `nvidia/nvidia/nemotron-3.5-content-safety` | Content safety |
| `nvidia/nvidia/llama-3.1-nemotron-safety-guard-8b-v3` | Safety guard |
| `nvidia/nvidia/ising-calibration-1.5-31b` | Specialized |
| `nvidia/qwen/qwen4-35b-a3b` | Qwen 4 via NVIDIA |
| `nvidia/moonshotai/kimi-k3.1-pro` | Kimi K3.1 Pro |
| `nvidia/minimaxai/minimax-m3.1-flash` | MiniMax flash |
| `nvidia/stepfun-ai/step-5-preview` | Step 5 preview |
| `nvidia/thinkingmachines/inkling-2-mini` | Inkling 2 mini |
| `nvidia/thinkingmachines/inkling-2-small` | Inkling 2 small |
| `nvidia/z-ai/glm-5.3-flash` | GLM 5.3 flash (current global default) |
| `nvidia/poolside/laguna-xs-2.1` | Poolside Laguna |
| `nvidia/riva-translate-4b-instruct-v2` | Translation |
| `nvidia/google/google-paligemma` | PaliGemma |

### Ollama (Local)
| Model ID | Notes |
|----------|-------|
| `ollama/qwen2.5-coder:7b` | Qwen 2.5 Coder 7B (coding-specialized) |
| `ollama/qwen3-vl:2b-instruct` | Qwen 3 VL 2B (vision-language) |
| `ollama/qwen3:4b` | Qwen 3 4B |

### OpenCode Built-in Free Models
| Model ID | Notes |
|----------|-------|
| `opencode/big-pickle` | Free model |
| `opencode/deepseek-v4.1-flash-free` | DeepSeek V4.1 flash free |
| `opencode/flint-v1.1-free` | Flint free |
| `opencode/hy4-flash-free` | HY4 flash free |
| `opencode/iceman-free` | Iceman free |
| `opencode/mimo-v2.6-flash-free` | Mimo free |
| `opencode/muse-ember-1.1-free` | Muse Ember free |
| `opencode/nemotron-3.5-lightning-free` | Nemotron 3.5 Lightning free |
| `opencode/nemotron-3.5-super-vl-free` | Nemotron 3.5 Super VL free |
| `opencode/subq-savant-1.4-free` | SubQ Savant free |
| `opencode/tidepool-alpha-free` | Tidepool free |

---

## 2. Model Recommendations by Agent

### Build Coordinator (Built-in `build` agent)
| Field | Value |
|-------|-------|
| **Recommended Model** | `nvidia/nvidia/nemotron-3-ultra-550b-a55b` (current) or `google/gemini-4-carbon` |
| **Provider** | NVIDIA or Google |
| **Reason** | Build needs strong reasoning, tool use, planning, and coordination. Nemotron 3 Ultra is the current session model with 550B params. Gemini 4 Carbon is latest flagship. Both support complex multi-step workflows. |
| **Verified Capabilities** | UNVERIFIED — Current session uses Nemotron 3 Ultra but hasn't been tested as Build coordinator with subagent delegation |
| **Known Limitations** | UNVERIFIED — Need to test subagent invocation, permission handling, long-context coordination |
| **Cost Tier** | Free (NVIDIA API) / Free quota (Google API) |

### Product Analyst (`product-analyst`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `google/gemini-4-carbon` or `google/gemini-3.1-pro-preview` |
| **Provider** | Google |
| **Reason** | Requirements analysis benefits from large context, structured reasoning, and clear written output. Gemini Pro models excel at analysis and documentation. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED — Free tier quota limits unknown |
| **Cost Tier** | Free quota (Google AI Studio) |

### Software Architect (`architect`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `nvidia/nvidia/nemotron-3-ultra-550b-a55b` or `google/gemini-4-carbon` |
| **Provider** | NVIDIA or Google |
| **Reason** | Architecture decisions require deep reasoning, trade-off analysis, and technical depth. Large models with strong reasoning preferred. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED |
| **Cost Tier** | Free (NVIDIA) / Free quota (Google) |

### Database Engineer (`database`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `ollama/qwen2.5-coder:7b` (local) or `google/gemini-4-carbon` |
| **Provider** | Ollama (local) or Google |
| **Reason** | Schema design, migrations, and SQL require coding proficiency. Qwen 2.5 Coder 7B is specialized for coding and runs locally (no quota). Gemini as cloud fallback. |
| **Verified Capabilities** | UNVERIFIED — Ollama local availability confirmed, coding ability not tested |
| **Known Limitations** | UNVERIFIED — 7B model may struggle with complex schema reasoning; local hardware dependent |
| **Cost Tier** | Free (local) / Free quota (Google) |

### Backend Engineer (`backend`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `ollama/qwen2.5-coder:7b` (local) or `nvidia/nvidia/nemotron-3-ultra-550b-a55b` |
| **Provider** | Ollama (local) or NVIDIA |
| **Reason** | Heavy coding workload (APIs, business logic, auth, workflows). Qwen 2.5 Coder 7B local for unlimited usage; Nemotron 3 Ultra for complex architecture tasks. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED — Local model context window may limit large file edits |
| **Cost Tier** | Free (local) / Free (NVIDIA) |

### Frontend Engineer (`frontend`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `ollama/qwen2.5-coder:7b` (local) or `google/gemini-4-carbon` |
| **Provider** | Ollama (local) or Google |
| **Reason** | Component development, TypeScript, React, CSS. Coding-specialized local model for volume; Gemini for complex UI architecture. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED |
| **Cost Tier** | Free (local) / Free quota (Google) |

### QA Engineer (`qa`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `google/gemini-flash-latest` or `nvidia/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` |
| **Provider** | Google or NVIDIA |
| **Reason** | Test planning and execution requires systematic thinking, attention to detail, and structured output. Flash models are fast and cost-effective for repetitive test tasks. Nemotron Nano has reasoning variant. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED — Flash models may miss subtle edge cases |
| **Cost Tier** | Free quota (Google) / Free (NVIDIA) |

### Security Reviewer (`security-reviewer`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `nvidia/nvidia/nemotron-3-ultra-550b-a55b` or `google/gemini-4-carbon` |
| **Provider** | NVIDIA or Google |
| **Reason** | Security review requires deep analysis, vulnerability knowledge, and careful reasoning. Largest available models preferred. Read-only mode enforced via permissions. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED — Must verify read-only permissions work correctly |
| **Cost Tier** | Free (NVIDIA) / Free quota (Google) |

### DevOps Engineer (`devops`)
| Field | Value |
|-------|-------|
| **Recommended Model** | `google/gemini-flash-latest` or `ollama/qwen2.5-coder:7b` (local) |
| **Provider** | Google or Ollama (local) |
| **Reason** | CI/CD config, infrastructure docs, runbooks — mix of coding (YAML, shell) and analysis. Flash model for volume; local coder for unlimited iteration. |
| **Verified Capabilities** | UNVERIFIED |
| **Known Limitations** | UNVERIFIED |
| **Cost Tier** | Free quota (Google) / Free (local) |

---

## 3. Model Assignment Policy

### Principles Applied
1. **No hardcoded model IDs** in agent definitions — left configurable
2. **Local models preferred** for high-volume coding (Backend, Frontend, Database)
3. **Large reasoning models** for coordination, architecture, security (Build, Architect, Security)
4. **Flash/efficient models** for repetitive tasks (QA, DevOps)
5. **All recommendations UNVERIFIED** — require actual testing

### Configuration Approach
- Agent definitions (`.opencode/agents/*.md`) do **not** specify `model` in frontmatter
- Models assigned per-session or via `opencode.jsonc` `agents.<id>.model` override
- Project Owner can assign models after reviewing this matrix
- Global default in `~/.config/opencode/opencode.jsonc` currently: `nvidia/z-ai/glm-5.3-flash`

### Verification Plan
Before production use, each model-agent pairing should be tested for:
- [ ] Tool calling reliability (edit, read, glob, grep, shell, subagent)
- [ ] Coding ability (TypeScript, SQL, YAML, React)
- [ ] Reasoning depth (architecture, security, trade-offs)
- [ ] Context window handling (large files, multi-file edits)
- [ ] Instruction following (permissions, boundaries, output format)
- [ ] Subagent delegation (for Build specifically)

---

## 4. Cost & Quota Summary

| Provider | Free Tier Details | Risk |
|----------|-------------------|------|
| **NVIDIA** | Nemotron models via API — appears free currently | Unknown long-term availability |
| **Google** | AI Studio free tier — generous but quota-limited | Rate limits, daily caps |
| **Groq** | Fast inference, free tier | Model selection limited (mostly open weights) |
| **Ollama** | Completely local, no limits | Hardware dependent, smaller models |
| **OpenCode built-in** | Free models via OpenCode | Unknown models, variable quality |

---

## 5. Recommendation for Project Owner

**Immediate Action**: Assign models for first session based on this matrix, then verify capabilities.

**Suggested First Assignment**:
| Agent | Model |
|-------|-------|
| Build | `nvidia/nvidia/nemotron-3-ultra-550b-a55b` (current) |
| Product Analyst | `google/gemini-4-carbon` |
| Architect | `nvidia/nvidia/nemotron-3-ultra-550b-a55b` |
| Database | `ollama/qwen2.5-coder:7b` |
| Backend | `ollama/qwen2.5-coder:7b` |
| Frontend | `ollama/qwen2.5-coder:7b` |
| QA | `google/gemini-flash-latest` |
| Security Reviewer | `google/gemini-4-carbon` |
| DevOps | `google/gemini-flash-latest` |

**Verification Session**: Run a small test task for each agent to confirm model capability before full development begins.

---

*All capabilities marked UNVERIFIED. This matrix will be updated after verification testing.*
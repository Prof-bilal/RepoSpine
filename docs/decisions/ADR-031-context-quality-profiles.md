# ADR-031: Context quality profiles

**Status:** Accepted
**Date:** 2026-11-03

## Context

RepoSpine already exposes `auto`, `auto-escalate`, `digest`, `full`, and `off`
context modes. Token reduction and helping smaller models solve more difficult
repository tasks are different goals, so one compactness setting cannot express
both tradeoffs clearly. Existing deterministic synthesis, WorkPackets, provider
briefings, usage tracking, and the critic provide reusable implementation seams.

## Decision

- Add `token-saver` and `small-model-quality` profiles while preserving all
  existing modes and their behavior.
- `token-saver` selects the existing compact digest assembly.
- `small-model-quality` uses broader task evidence plus deterministic synthesis,
  bounded by the caller's token budget. SDK-mediated launches may use the
  configured SDK provider for a bounded plan before launching the selected CLI.
- A controlled run may request an advisory AI review only after repository
  verification succeeds. Review failure does not change the run result, and
  RepoSpine does not automatically retry or revise the code.
- MCP accepts both profiles for read-only context assembly; it does not make
  provider calls or launch agents.

## Consequences

The profiles make cost/quality intent explicit without adding a second context
pipeline. Provider planning and review add latency and usage in quality mode;
usage remains recorded through the existing `UsagePort`. The profiles are
scaffolding choices, not a claim that small models match frontier models.

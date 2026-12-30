#!/usr/bin/env bash
# RancangLoka — Hosted Release Baseline Verification (F-08)
# Milestone: HERMES-STAFF-AUDIT-REMEDIATION-V1
#
# READ-ONLY. Run this ON THE HOSTED CONTAINER (SumoPod EU) as the runtime user.
# It performs NO mutation, NO secret printing, NO network writes.
# Owner runs it manually; Ocode does not execute remote commands.
#
# Purpose: resolve the discrepancy between historically reported hosted HEADs
# (7ba7c05 vs 1ac1ff3b05281d31a642573cc6ccec2a40bde73a). Classify hosted
# adoption as UNVERIFIED until this output is reviewed.
#
# Usage:
#   bash scripts/verify-hosted-baseline.sh
#
# Expected output: a factual snapshot to compare against the local HEAD.

set -uo pipefail

REPO_DIR="${RANCANGLOKA_REPO_DIR:-/opt/data/rancangloka-runner}"
WORK_DIR="${RANCANGLOKA_WORK_DIR:-/opt/data/rancangloka}"
SHARED_MEM="${RANCANGLOKA_SHARED_MEM:-/opt/data/rancangloka/shared-memory}"

echo "==================================================================="
echo "RANCANGLOKA HOSTED RELEASE BASELINE — READ-ONLY SNAPSHOT"
echo "Timestamp: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "Host: $(hostname 2>/dev/null || echo unknown)"
echo "==================================================================="

echo ""
echo "--- 1. Repository root & identity ---"
if [ -d "$REPO_DIR/.git" ]; then
  cd "$REPO_DIR" || exit 1
  echo "Repo root      : $(git rev-parse --show-toplevel 2>/dev/null)"
  echo "Branch         : $(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
  echo "HEAD (full)    : $(git rev-parse HEAD 2>/dev/null)"
  echo "HEAD (short)   : $(git rev-parse --short HEAD 2>/dev/null)"
  echo "HEAD subject   : $(git log -1 --format='%s' 2>/dev/null)"
  echo "HEAD date      : $(git log -1 --format='%cI' 2>/dev/null)"
  echo "Commits ahead of origin (count): $(git rev-list --count @{u}..HEAD 2>/dev/null || echo 'no-upstream')"
else
  echo "ERROR: $REPO_DIR is not a git repository."
fi

echo ""
echo "--- 2. Working tree status (name-status summary; no content dump) ---"
if [ -d "$REPO_DIR/.git" ]; then
  cd "$REPO_DIR" || exit 1
  echo "Modified files : $(git status --porcelain | grep -c '^ M' || true)"
  echo "Untracked files: $(git status --porcelain | grep -c '^??' || true)"
  echo "Total porcelain: $(git status --porcelain | wc -l)"
  echo "(full list withheld to keep output small; inspect manually if needed)"
fi

echo ""
echo "--- 3. Relevant runtime source versions (hashes only) ---"
for f in \
  "src/lib/editorial/autonomous-workflow.ts" \
  "src/lib/editorial/editorial-runtime.ts" \
  "src/lib/editorial/maya-seon-topic-gate.ts" \
  "src/lib/editorial/budi-media-pipeline.ts" \
  "src/lib/editorial/paid-execution-authorization.ts" \
  "scripts/hermes-eu-autonomous-runner.mjs"; do
  if [ -f "$REPO_DIR/$f" ]; then
    echo "$(sha256sum "$REPO_DIR/$f" | cut -c1-16)  $f"
  else
    echo "MISSING            $f"
  fi
done

echo ""
echo "--- 4. Shared-memory resolution ---"
if [ -d "$SHARED_MEM" ]; then
  echo "Shared-memory dir exists: yes"
  echo "File count                : $(find "$SHARED_MEM" -type f 2>/dev/null | wc -l)"
  echo "Newest mtime              : $(find "$SHARED_MEM" -type f -printf '%TY-%Tm-%TdT%TH:%TM:%TS\n' 2>/dev/null | sort | tail -1)"
  echo "Subdirectories (top-level):"
  find "$SHARED_MEM" -maxdepth 1 -mindepth 1 -type d -printf '  %f\n' 2>/dev/null | sort | head -20
else
  echo "Shared-memory dir MISSING: $SHARED_MEM"
fi

echo ""
echo "--- 5. Provider configuration metadata (NO secret values) ---"
# Print only presence/absence, never values.
for var in SUMOPOD_API_KEY OPENROUTER_API_KEY EDITORIAL_LLM_API_KEY \
           JEV_ENABLED JEV_MODE JEV_MODEL JEV_PROVIDER \
           EDITORIAL_PAID_AUTHORIZATION HERMES_HOST_ATTESTATION \
           RANCANGLOKA_EDITORIAL_AUTHORIZATION_PUBLIC_KEY \
           RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR; do
  if [ -n "${!var:-}" ]; then
    echo "  $var = [SET]"
  else
    echo "  $var = [unset]"
  fi
done

echo ""
echo "--- 6. Trust anchor & replay storage permissions (paths, not contents) ---"
PUB="${RANCANGLOKA_EDITORIAL_AUTHORIZATION_PUBLIC_KEY:-/opt/data/rancangloka/secrets/editorial-authorization-public.pem}"
REPLAY="${RANCANGLOKA_PAID_AUTHORIZATION_REPLAY_DIR:-/opt/data/rancangloka/secrets/paid-authorization-replay}"
if [ -e "$PUB" ]; then stat -c '%a %U:%G %n' "$PUB" 2>/dev/null || echo "  (stat unavailable) $PUB"; else echo "  MISSING public key: $PUB"; fi
if [ -e "$REPLAY" ]; then stat -c '%a %U:%G %n' "$REPLAY" 2>/dev/null || echo "  (stat unavailable) $REPLAY"; else echo "  MISSING replay dir: $REPLAY"; fi

echo ""
echo "--- 7. Node runtime & process supervisor ---"
echo "Node version: $(node --version 2>/dev/null || echo 'node not found')"
echo "s6 present  : $([ -d /etc/s6-overlay ] && echo yes || echo no)"

echo ""
echo "==================================================================="
echo "END SNAPSHOT. Compare HEAD against local db99207 / expected release."
echo "Classify hosted adoption as UNVERIFIED until Owner reviews this output."
echo "==================================================================="
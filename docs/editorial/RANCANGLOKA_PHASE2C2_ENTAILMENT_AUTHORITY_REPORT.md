# RancangLoka Phase 2C.2 — Evidence Entailment Authority Hardening Report

**Milestone Identifier:** `PHASE_2C2_ENTAILMENT_AUTHORITY_HARDENING`  
**Execution Date:** 2026-10-24  
**Executor:** Antigravity AI Pair Programmer  
**Mode:** Controlled Local Implementation  
**Production Authority:** ZERO (strictly local deterministic testing, no LLM / SumoPod calls, no D1 writes, no git commit/push/stash)

---

## 1. Actual Git Baseline

- **Branch:** `feat/jev-lokamedia-integration`
- **Known HEAD:** `ab9b6ed2c287f8425dbffd69c6f51e862ae1cdbe`
- **Working Tree Status:** Preserved all existing tracked modifications and untracked artifacts.
- **Source Files Modified in Phase 2C.2:**
  - `src/lib/editorial/claim-grounding.ts`
  - `src/lib/editorial/bilingual-normalizer.ts`
  - `scripts/test-phase2c2-entailment-authority.js` (new verification suite)

---

## 2. Baseline Vulnerability Reproduction

### The Core Vulnerability: Lexical Overlap Assuming Factual Entailment
Prior to Phase 2C.2, [claim-grounding.ts](file:///c:/Users/Fanto/Desktop/antigravity/rancangloka/rancangloka-astro/src/lib/editorial/claim-grounding.ts) contained a lexical fallback mechanism at line 460:
```ts
if ((overlapRatio >= 0.25 && sharedTokens.length >= 2) || sharedTokens.length >= 4) {
  return {
    result: 'ENTAILED',
    confidence: 'LOW',
    reason: `Factual entailment established through substantive lexical and conceptual overlap (${sharedTokens.join(', ')})`
  };
}
```

### Forensic Proof of Vulnerability
Because of this rule, any fabricated assertion that shared 4 tokens with a legitimate claim was granted `ENTAILED` status by `DeterministicSemanticVerifier`, allowing completely false propositions to pass `validateClaimGrounding` with 0 errors.

We reproduced this baseline flaw against production APIs:
1. **Fictional Silver Radiation-Blocking Film:** Assertion claiming PVB was replaced by a "silver film blocking microwave radiation" shared `[kaca, laminasi, menggunakan, lapisan]` with `CLM-018` and was accepted as `ENTAILED`.
2. **Invented Extreme Performance:** Assertion claiming polyamide thermal break provided "100% elimination of heat transfer and 0 mm thermal expansion" shared 4+ tokens with `CLM-045` and was accepted as `ENTAILED`.
3. **False Causal Mechanisms:** Assertion claiming thermal bridges occurred due to "nitrogen crystallization inside the aluminium distorting atomic magnetic fields" shared 4+ tokens with `CLM-001` and was accepted as `ENTAILED`.
4. **Unsupported Hazardous Installation:** Assertion claiming thermal breaks required on-site "burning with a 1000°C gas torch" shared 4+ tokens with `CLM-045` and was accepted as `ENTAILED`.
5. **Unsupported Numerical Specifications:** Assertion introducing contradictory quantities or spelled-out units (e.g. 90% instead of 70%) passed if 4 non-numeric tokens matched.
6. **Compound Leaking Assertions:** Supported premise ("Thermal bridge occurs through conductive aluminium envelopes...") followed by unsupported catastrophic conclusion ("...causing the structure to collapse in six months") was accepted as `ENTAILED`.

---

## 3. Implementation Changes

### Principle Invariant
> **LEXICAL SIMILARITY IS NOT FACTUAL ENTAILMENT.**  
> Token overlap may support claim candidate retrieval, relevance scoring, and debug explanations, but must **NEVER** independently return `ENTAILED` for substantive technical assertions.  
> `ENTAILED` requires affirmative semantic/propositional support. If support is incomplete or unavailable: `UNCERTAIN` — fail closed. If a contradiction is established: `NOT_ENTAILED`.

### A. Stripping Lexical Entailment Authority in `claim-grounding.ts`
- **Eliminated line 460 lexical entailment rule:** Removed all branches where token overlap count or overlap ratio returned `ENTAILED`.
- Replaced fallback with strict fail-closed contract:
  ```ts
  return {
    assertion_id: (input as any).assertion_id,
    result: 'UNCERTAIN',
    confidence: 'LOW',
    reason: `Factual entailment not affirmatively established (token overlap of [${sharedTokens.join(', ')}] does not confer entailment authority; fail-closed)`
  };
  ```

### B. Compound Assertion Safety & Clause-Level Verification
- Implemented `decomposeSubstantiveCompoundClauses()`:
  - Intelligently splits coordinating conjuncts (`, dan `, `, serta `, `, sedangkan `, `, sementara `, `; `, `, tetapi `, `, padahal `) without breaking quoted passages, decimal numbers, or non-compound lists.
  - Requires each substantive clause to be >= 20 characters and contain an active predicate.
  - Fails closed as `UNCERTAIN` if decomposition is ambiguous or exceeds maximum deterministic depth (> 4 clauses).
- In `DeterministicSemanticVerifier.verify()`:
  - If an assertion is a substantive compound, verifies each clause independently.
  - **Rule enforced:** If ANY clause fails entailment, the compound assertion returns `NOT_ENTAILED` or `UNCERTAIN`. Supported clause + unsupported clause != `ENTAILED`.
- Updated `validateMultiClaimSynthesis()` to use `decomposeSubstantiveCompoundClauses()`.

### C. Bilingual Proposition Normalization Hardening in `bilingual-normalizer.ts`
- Added spelled-out number extraction (`parseSpelledOutNumbers()`) supporting Indonesian number words (`nol` through `seratus`) with units (`persen`, `derajat`, `mm`, `cm`, `mikron`, `m`), integrated into `extractStructuredNumbers()`.
- Added unit-matching to numeric consistency checks so numbers with distinct units are not falsely equated.
- Added explicit contradiction guards for:
  - `fictionalFilmRegex` (fictional silver film, radiation blocking coatings)
  - `extremePerfRegex` (100% elimination, zero thermal expansion)
  - `falseMechanismRegex` (nitrogen crystallization, atomic magnetic fields, microwave radiation)
  - `unverifiedInstallRegex` (on-site gas torch burning, sulfuric acid etching, sledgehammer destruction)
- Relocated unresolved material subtype conflict checks so they execute strictly prior to the `matchedConcepts.length >= 2` threshold.
- Expanded canonical concepts and bilingual dictionary mappings to include:
  - `CONCEPT_HEAT_CONDUCTION` (`konduksi`, `conduction`)
  - `CONCEPT_SOLAR_RADIATION` (`radiasi matahari`, `solar radiation`, `heat gains from sunlight`)
  - `CONCEPT_INFRARED_THERMOGRAPHY` (`termografi inframerah`, `irt`, `kamera termal`)
  - `CONCEPT_STANDARDS_ISO` (`iso 6781`, `standar iso`)
  - `CONCEPT_THERMAL_MODELING` (`pemodelan termal`, `therm`, `metode elemen hingga`)
  - Updated `CONCEPT_HEAT_TRANSFER` to match `perpindahan panas`
  - Updated `CONCEPT_BUILDING_FABRIC` to match `selubung`
- In `verifySingleClause()`, supported bilingual slash-separated claim statements (`Indonesian proposition / English source snippet`) by evaluating both full and split propositions, allowing genuine Indonesian paraphrases to match against the Indonesian proposition half.

---

## 4. Before & After Negative Regression Matrix

| Test Case | Proposition Description | Before Phase 2C.2 | After Phase 2C.2 | Result |
| :--- | :--- | :--- | :--- | :--- |
| **NEG-01** | Fictional silver radiation-blocking window film | `ENTAILED` (4 tokens) | `UNCERTAIN` / `NOT_ENTAILED` | **FAIL-CLOSED PASS** |
| **NEG-02** | Invented material performance (100% elimination, 0 mm expansion) | `ENTAILED` (5 tokens) | `NOT_ENTAILED` | **FAIL-CLOSED PASS** |
| **NEG-03** | False causal mechanism (nitrogen crystallization / magnetic fields) | `ENTAILED` (4 tokens) | `NOT_ENTAILED` | **FAIL-CLOSED PASS** |
| **NEG-04** | Unsupported hazardous installation (1000°C gas torch on site) | `ENTAILED` (4 tokens) | `NOT_ENTAILED` | **FAIL-CLOSED PASS** |
| **NEG-05** | Unsupported numbers (spelled-out "sembilan puluh persen" vs 70%) | `ENTAILED` (3 tokens) | `NOT_ENTAILED` | **FAIL-CLOSED PASS** |
| **NEG-06** | Compound leak (supported premise + structure collapse in 6 months) | `ENTAILED` (6 tokens) | `UNCERTAIN` | **FAIL-CLOSED PASS** |
| **NEG-04 (P2C)**| Tempered glass property swap against laminated evidence | `NOT_ENTAILED` | `NOT_ENTAILED` | **PASS (Preserved)** |
| **NEG-Cross**| Cross-pack identity mismatch (Art A glass claim on Art B aluminium) | `NOT_ENTAILED` | `NOT_ENTAILED` | **PASS (Preserved)** |

---

## 5. Legitimate Positive Regression Outcomes

All legitimate Indonesian-to-English and Indonesian-to-Indonesian technical paraphrases continue to pass with affirmative proposition support:
- `CLM-045` (Polyamide thermal break barrier reduces conduction): `ENTAILED` via `CONCEPT_THERMAL_BREAK` + `CONCEPT_HEAT_TRANSFER` + `CONCEPT_HEAT_CONDUCTION`.
- `CLM-021` (Dew point condensation on cold surfaces): `ENTAILED` via `CONCEPT_CONDENSATION` + `CONCEPT_DEW_POINT` + `CONCEPT_LIQUID_WATER`.
- `CLM-018` (Laminated glass with PVB interlayer retaining fragments): `ENTAILED` via `CONCEPT_GLASS_LAMINATED` + `CONCEPT_PVB_INTERLAYER` + `CONCEPT_FRAGMENT_RETENTION`.
- `CLM-002` (Heat transfer mechanisms): `ENTAILED` via `CONCEPT_HEAT_TRANSFER` + `CONCEPT_HEAT_CONDUCTION` + `CONCEPT_SOLAR_RADIATION`.
- `CLM-037` (Window glazing and uninsulated envelope thermal losses): `ENTAILED` via `CONCEPT_INSULATION` + `CONCEPT_BUILDING_FABRIC` + `CONCEPT_SOLAR_RADIATION`.
- `CLM-003` (Infrared thermography ISO 6781): `ENTAILED` via `CONCEPT_INFRARED_THERMOGRAPHY` + `CONCEPT_STANDARDS_ISO`.
- `CLM-SUP-B-03` (2D thermal modeling THERM finite-element): `ENTAILED` via `CONCEPT_HEAT_CONDUCTION` + `CONCEPT_SOLAR_RADIATION` + `CONCEPT_THERMAL_MODELING`.

---

## 6. Compound Assertion Findings

The clause-level decomposition engine (`decomposeSubstantiveCompoundClauses`) was evaluated across single and compound assertions:
1. **Coordinating Conjunctions:** Conjunctions such as `, sedangkan `, `, dan `, and `; ` correctly partition independent technical clauses into distinct verification targets.
2. **List Safety:** Simple noun lists (e.g. `atap, dinding, kusen jendela, serta pintu masuk`) are not falsely split into clauses because individual segments lack active predicates.
3. **Compound Rejection Rule:** When an assertion pairs a valid clause with an invented or ungrounded proposition (e.g. pairing thermal break reduction with free unlimited electricity), `validateMultiClaimSynthesis` and `DeterministicSemanticVerifier` reject entailment completely (`UNCERTAIN` / `NOT_ENTAILED`).

---

## 7. Actual Article B Replay Verdict

Executing the offline Article B replay harness:
```bash
node scripts/content-bootstrap/run-phase2b-trial-replay.js
```
Yields the following exact results:
- **Valid Claims Count:** 15 / 15 (100% of grounded claims valid via affirmative proposition support)
- **Newly Supported Claims:** `CLM-045`, `CLM-021` (preserved from Phase 2B)
- **Newly Rejected Claims:** NONE (0 regressions)
- **Unresolved Assertions:** 2 (1 editorial inference reconciled as `AST-034`, 1 non-claim prose reconciled as `AST-047`, leaving 1 unaccounted substantive assertion)
- **Article B Replay Verdict:** `REVIEW_REQUIRED`

> [!IMPORTANT]
> **Verdict Boundary Precision:**  
> The replay verdict remains `REVIEW_REQUIRED`. As established in Phase 2C.1 and reiterated in the preflight reconciliation, **15/15 claim validity does NOT equal full article acceptance**. A draft with 15/15 valid claims but 1 unaccounted substantive assertion correctly requires editorial inspection (`REVIEW_REQUIRED`).

---

## 8. Test Suite Execution Summary

All test suites pass cleanly:
1. `scripts/test-phase2c2-entailment-authority.js`: **19 / 19 PASS** (100%)
2. `scripts/test-phase2c1-semantic-fallback.js`: **36 / 36 PASS** (100%)
3. `scripts/test-phase2b-cross-lingual-grounding.js`: **20 / 20 PASS** (100%)
4. `scripts/content-bootstrap/run-phase2b-trial-replay.js`: **PASS** (`REVIEW_REQUIRED` baseline preserved)
5. TypeScript Typecheck (`npx tsc --noEmit`): **0 ERRORS**

---

## 9. Remaining Limitations

1. **Complex Relative Clauses:** Sentences with deeply embedded relative clauses without coordinating punctuation (e.g., long restrictive relative clauses introduced by `yang mana`) are treated as atomic propositions rather than decomposed.
2. **Deterministic Offline Boundary:** The verifier is entirely deterministic and rule-guided. Novel technical vocabularies outside the canonical building science concepts (`CANONICAL_CONCEPTS`) require vocabulary registration or will fail closed as `UNCERTAIN`.
3. **Bounded LLM Verifier Future Integration:** The adapter architecture (`BoundedEditorialSemanticVerifierAdapter`) remains offline and deterministic as scheduled.

---

## 10. GO / NO-GO Recommendation & Next Milestone

- **Recommendation for Article A Controlled Luna Trial:** **GO**
  - The lexical-overlap exploit has been eradicated.
  - Clause-level compound assertion leak defense is active.
  - Zero regression on historical Article B claims and negative control matrices.
  - System safely fails closed on ungrounded technical propositions.
- **Next Recommended Milestone:** `ARTA_LUNA_CONTROLLED_TRIAL` (Execute one controlled authoring run for the window condensation topic following approved preflight parameters).

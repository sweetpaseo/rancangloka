# 🔍 RancangLoka — Article B Source Adjudication & Evidence Verification

**Document:** `article-b-source-adjudication.md`  
**Milestone:** `EDITORIAL_ACCEPTANCE_1_1_ARTICLE_B_REVISION`  
**Target Article:** *Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya*  
**Evidence Pack:** `scripts/content-bootstrap/restore-1/artB/evidence-pack.json` (`pack_restore1_artB`)  
**Status:** `OWNER_REVIEW_REQUIRED`  
**Author:** Antigravity (Pair Programming Assistant on behalf of Chief Editor)  
**Production Authority:** ZERO

---

## 1. Verification of Technical Findings & Evidence Citations (Task 1)

In the initial editorial review (`RANCANGLOKA_EDITORIAL_ACCEPTANCE_1_ARTICLE_B_REVIEW.md`), several evidence claims were referenced in the narrative. In this task, we cross-examined every technical finding directly against the exact passage text in `pack_restore1_artB`.

### A. CLM-021 vs. CLM-020 (Trapped Moisture in Insulation)
* **Earlier Narrative Citation:** Described in some earlier test labels as *"dew point tropical perimeter condensation"*.
* **Actual Passage Text (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_21`):**
  > *"Changing humidity from 0% to 90-95% increased thermal conductivity (ƛ) by 2% (rockwool) to 45% (lightweight cellular concretes). With PUR, ƛ increases ~ 5% from 1→100% humidity. When water is trapped in the insulation, the latent heats of evaporation and condensation influence the thermal performance..."*
* **Verification Finding:** `CLM-021` is **strictly an empirical finding on insulative material performance penalty under elevated humidity and trapped liquid water**. It is not a claim about window glass condensation.
* **Corroborating Claim (`CLM-020` / `psg_SRC_OPEN_WIKI_BUILDING_INSULATION_20`):**
  > *"In some situations, it is not feasible to install thermal insulation in a dry environment. In many building configurations, water vapour is encourage to freely permeate the insulation to prevent condensation within the building frame... In many cellars and enclosed crawl spaces, water enters because of the higher water level in the earth in the rainy season. An adequate damp proof layer on the bare floor prevents damp from rising..."*
* **Corrected Interpretation:** The article's warnings about wet insulation conducting heat more easily are solidly backed by `CLM-021` and `CLM-044` (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_44`: *"Some forms of insulation transfer heat more readily when wet, and can therefore also form a thermal bridge in this state"*). Any reference to `CLM-021` as a glass condensation proof in previous reports is formally corrected to **trapped moisture conductivity increase**.

---

### B. CLM-011 (Window Condensation & Thermal Discomfort) vs. Rainwater Infiltration
* **Earlier Narrative Citation:** Discussed alongside rainwater vs. condensation differentiation.
* **Actual Passage Text (`psg_SRC_OPEN_WIKI_THERMAL_BRIDGE_11`):**
  > *"Thermal bridging can result in increased energy required to heat or cool a conditioned space due to winter heat loss and summer heat gain. At interior locations near thermal bridges, occupants may experience thermal discomfort due to temperature differences. Moreover, thermal bridges on window assemblies may cause condensation..."*
* **Verification Finding:** `CLM-011` proves:
  1. Increased cooling/heating energy demand due to thermal bridging.
  2. Thermal discomfort of occupants near thermal bridges.
  3. Condensation occurrence on window assemblies due to surface temperature drop.
* **Non-Evidence Boundary:** `CLM-011` **does NOT mention rainwater penetration, sealant failure, or joint leaks**.
* **Corrected Interpretation:** Distinguishing between rainwater leakage and condensation is an operational diagnostic differentiation (*editorial inference / practical guidance*), not an empirical claim supported by `CLM-011`. The revised text must never cite `CLM-011` as proof of rainwater leakage mechanics.

---

### C. CLM-038 (Solar Radiation Heat Load) vs. Shading Interventions
* **Earlier Narrative Citation:** Cited as supporting solar shading recommendations.
* **Actual Passage Text (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_38`):**
  > *"In hot conditions, the greatest source of heat energy is solar radiation. This can enter buildings directly through windows or it can heat the building shell to a higher temperature than the ambient, increasing the heat transfer through the building envelope. The Solar Heat Gain Co-efficient (SHGC)..."*
* **Inventory Statement:**
  > *"Pada bukaan yang terpapar langsung, radiasi matahari dapat menjadi salah satu beban panas terbesar yang masuk melalui kaca atau memanaskan elemen selubung bangunan; jika ruangan tetap terasa panas sementara profil kusen relatif sejuk, evaluasi perolehan panas melalui bidang kaca dan paparan matahari sebelum menyimpulkan kusen sebagai penyebab utama. / In hot conditions solar radiation kept out by solar shading."*
* **Verification Finding:** The actual source passage (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_38`) describes the **physical problem**: solar radiation entering directly through windows or heating the building shell.
* **Critical Invariant Enforced:**  
  > **DO NOT INFER A SOURCE-BACKED INTERVENTION FROM A SOURCE THAT ONLY DESCRIBES THE UNDERLYING PHYSICAL PROBLEM.**  
  `CLM-038` proves that solar radiation through windows is the dominant heat load in hot conditions. It does **not** provide empirical specifications for architectural shading devices (such as overhangs, louvers, or awnings).

---

## 2. Adjudication of AST-031 (Window Shading Recommendation) (Task 2)

* **Original Draft Sentence (Line 37 / Paragraph 13):**
  > *"Peneduh dapat berupa elemen yang mengurangi paparan langsung pada kaca, dengan bentuk dan posisi yang disesuaikan terhadap bukaan."*
* **The Grounding Dilemma:**
  This sentence offers a standalone declarative definition of architectural shading devices. However, `pack_restore1_artB` was compiled from 4 technical sources on thermal bridging, insulation, and computational simulation. None of these sources contains an empirical definition or test of architectural shading elements.

### Evaluation of Adjudication Options:
1. **Option A — Rewrite using genuinely available source-backed evidence (RECOMMENDED & ADOPTED):**
   - Shift the prose from an ungrounded technical definition of shading devices to the **genuinely supported physical distinction**: differentiating conductive heat transfer through the aluminium profile (`CLM-001`, `CLM-002`, `CLM-010`) from radiative heat gain entering through the glass (`CLM-002`, `CLM-038`).
   - If solar radiation entering through the glass is the primary heat source, replacing the aluminium frame will not solve the room's high temperature.
2. **Option B — Complete removal of shading references:**
   - Deleting the paragraph entirely leaves a gap in practical guidance, as homeowners frequently conflate frame heat with solar glass gain.
3. **Option C — Mark NEEDS_NEW_SOURCE for future research:**
   - Detailed architectural shading design parameters (optimal overhang angles, louver spacing, solar screen coefficients) are officially marked as **`NEEDS_NEW_SOURCE`** for a dedicated tropical shading research pack.
4. **Safety Invariant Enforced:**
   - We strictly **refuse** to invent fake source passages.
   - We strictly **refuse** to disguise an unsupported technical intervention as `OPTIONAL_DESIGN_EXAMPLE` merely to manipulate verifier reconciliation.

* **Adopted Revision in `article-b-revised.md`:**
  > *"Jika panas ruangan terutama bersumber dari radiasi matahari yang menembus bidang kaca, penggantian kusen aluminium tidak akan menghentikan masuknya energi panas tersebut. Radiasi matahari yang menembus kaca dan konduksi panas yang merambat melalui profil kusen merupakan dua jalur perpindahan panas yang berbeda, sehingga evaluasi terhadap bidang kaca dan arah paparan matahari perlu dilakukan sebelum menyimpulkan bahwa kusen adalah penyebab utamanya."*
  *(Directly supported by CLM-002 on heat transfer modes and CLM-038 on solar heat load through windows).*

---

## 3. Adjudication of AST-054 (Rainy-Season Troubleshooting) (Task 3)

* **Original Draft Sentence (Line 61 / Paragraph 23):**
  > *"Pada musim hujan, periksa kembali apakah air muncul setelah hujan atau hanya ketika ruangan didinginkan."*
* **The Grounding Dilemma:**
  Flagged as `UNRESOLVED` because the introductory phrase *"Pada musim hujan,"* caused the verifier to treat it as a declarative empirical claim rather than a procedural inspection step.

### Detailed Engineering & Editorial Adjudication:
1. **Timing Alone Is Not a Definitive Diagnosis:**
   - Differentiating water based solely on timing is an initial diagnostic clue, not an infallible engineering conclusion. For instance:
     - Rainwater can infiltrate a wall cavity and drip into the window frame hours after rain stops.
     - Heavy rain can chill the exterior glass surface, triggering indoor condensation even if no liquid rainwater penetrates the joint.
     - Air-conditioning running during humid monsoon days creates extreme temperature differentials, accelerating condensation.
2. **Classification Category:**
   - The sentence is **Practical Observation Guidance** (`PRACTICAL_GUIDANCE` / `NON_CLAIM_PROSE`). It instructs the homeowner on what observation to record for technical inspection. It asserts no physical constants, laboratory measurements, or performance guarantees.
3. **Safety Invariant Enforced:**
   - No automatic hardcoded exemption was added to the deterministic code base.
   - The revised formulation reframes the sentence to explicitly present the observation as preliminary diagnostic data, while explicitly warning the reader that timing alone does not constitute a final technical conclusion.

* **Adopted Revision in `article-b-revised.md`:**
  > *"Catat apakah air muncul setelah hujan atau saat pendingin ruangan sedang bekerja; catatan waktu ini berguna sebagai data awal saat berkonsultasi dengan teknisi, meski waktu kemunculan saja belum tentu menjadi kesimpulan mutlak mengenai sumber air."*
  *(Classified as PRACTICAL_GUIDANCE; avoids definitive diagnosis from timing alone).*

---

## 4. Summary Matrix of Adjudicated Spans

| Span ID | Original Draft Text | Source Grounding Status | Adjudication Action | Revised Formulation Status |
| :--- | :--- | :---: | :---: | :--- |
| **AST-031** | *"Peneduh dapat berupa elemen yang mengurangi paparan langsung pada kaca, dengan bentuk dan posisi yang disesuaikan terhadap bukaan."* | `UNSUPPORTED_PROPOSITION` (No shading device definition in pack) | **Option A (Rewritten to physical distinction)** + **Option C (NEEDS_NEW_SOURCE for future shading pack)** | **ENTAILED** via CLM-002 + CLM-038 (Distinguishing radiation through glass vs. conduction through frame) |
| **AST-054** | *"Pada musim hujan, periksa kembali apakah air muncul setelah hujan atau hanya ketika ruangan didinginkan."* | `PROCEDURAL_OBSERVATION` (Flagged due to syntactic structure) | **Practical Observation Guidance** (Warns against diagnosis from timing alone) | **RECONCILED** as `PRACTICAL_GUIDANCE` / `NON_CLAIM_PROSE` |

---

*Sign-off Status: Ready for Chief Editor & Project Owner Review.*

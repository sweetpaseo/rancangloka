# 🔄 RancangLoka — Article B Revision Diff & Rationale

**Document:** `article-b-revision-diff.md`  
**Milestone:** `EDITORIAL_ACCEPTANCE_1_1_ARTICLE_B_REVISION`  
**Target Article:** *Kusen Aluminium Sering Berembun dan Mengalirkan Panas: Mengapa Terjadi Thermal Bridge dan Solusinya*  
**Base Text:** `scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/article-draft.md`  
**Revised Text:** `docs/editorial/article-b-owner-review/article-b-revised.md`  
**Status:** `OWNER_REVIEW_REQUIRED`

---

## 1. Overview of Revision Philosophy

The revision strictly follows the instructions of Editorial Acceptance 1.1:
1. **Preserve Joko's Natural Voice:** Maintain Joko/Luna's natural Indonesian flow, consulting cadence, and clear structural hierarchy without forcing excessive artificial compression or stylistic rewrites.
2. **Factual Grounding Adjudication:** Resolve the two unaccounted assertions (`AST-031` and `AST-054`) with source-backed physics and honest procedural classification, without inventing fake evidence or disguising interventions as design examples.
3. **Monetary Silence & Anti-Slop Policy:** Zero brand names introduced, zero price multipliers (e.g. no "3x–5x price premium"), and zero ungrounded product specifications.
4. **De-duplication Polish:** Lightly polish repetitive variable lists and wet-insulation warnings so the text flows with natural editorial variation.

---

## 2. Granular Section-by-Section Diff

### Section 2: Pertimbangan Teknis dan Pilihan Solusi

#### Revision Diff 1 — Adjudication of AST-031 (Paragraphs 15 & 16)

```diff
- Jika profil kusen masih baik dan masalah utama berasal dari matahari barat yang langsung mengenai kaca, penggantian kusen belum tentu menjadi pilihan pertama. Pada bukaan yang terpapar langsung, radiasi matahari dapat menjadi salah satu beban panas terbesar yang masuk melalui kaca atau memanaskan elemen selubung bangunan, sehingga evaluasi peneduh matahari dan bidang kaca perlu dilakukan lebih dahulu.
- Peneduh dapat berupa elemen yang mengurangi paparan langsung pada kaca, dengan bentuk dan posisi yang disesuaikan terhadap bukaan. Keuntungannya adalah intervensi dapat diarahkan pada sumber panas radiasi, sedangkan keterbatasannya adalah peneduh tidak menyelesaikan thermal bridge jika profil kusen memang menjadi jalur konduksi dari luar ke dalam.
+ Jika profil kusen masih dalam kondisi baik dan masalah utama berasal dari sinar matahari yang langsung mengenai bidang kaca, penggantian kusen belum tentu menjadi solusi yang tepat. Pada bukaan yang terpapar langsung, radiasi matahari merupakan salah satu beban panas terbesar yang masuk ke dalam bangunan melalui kaca.
+ Jika panas ruangan terutama bersumber dari radiasi matahari yang menembus kaca, penggantian profil kusen aluminium tidak akan menghentikan masuknya energi panas tersebut. Radiasi matahari yang menembus bidang kaca dan konduksi panas yang merambat melalui profil kusen adalah dua jalur fisik yang berbeda; oleh karena itu, evaluasi terhadap perolehan panas kaca perlu didahulukan sebelum memutuskan perombakan pada sistem kusen.
```

* **Rationale for Change:**
  - The original second sentence (*"Peneduh dapat berupa elemen yang mengurangi paparan langsung pada kaca..."*) introduced a generic architectural definition of shading devices that had no supporting passage in `pack_restore1_artB`. Under the invariant `LEXICAL SIMILARITY IS NOT FACTUAL ENTAILMENT`, it failed closed as `UNCERTAIN` (`AST-031`).
  - Rather than inventing fake source evidence or disguising the intervention as an ungrounded design example, the revised prose anchors directly into **proven physical distinctions**: differentiating radiative solar heat gain entering through the glass (`CLM-002`, `CLM-038`) from conductive heat transfer through the metal frame (`CLM-001`, `CLM-002`, `CLM-010`).
  - Homeowners are warned that if heat enters via radiation through glass, replacing the aluminium frame is physically ineffective, preserving the practical consulting value without ungrounded assertions.
* **Governing Evidence:** `CLM-002` (`psg_SRC_OPEN_WIKI_THERMAL_BRIDGE_2`), `CLM-038` (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_38`).

---

#### Revision Diff 2 — Wall Insulation Moisture Caution (Paragraph 18)

```markdown
Insulasi pada bagian dinding di sekitar kusen dapat dipertimbangkan jika pemeriksaan menunjukkan jalur panas berada pada sambungan selubung. Namun, insulasi pada lingkungan yang lembap perlu ditangani hati-hati karena material yang basah dapat menghantarkan panas lebih mudah dan kelembapan yang terperangkap dapat memengaruhi kinerja termalnya.
```

* **Rationale for Retention:**
  - Preserved verbatim from Joko's draft to maintain exact semantic entailment against `CLM-021` and `CLM-044` without introducing untested syntactic drift.
* **Governing Evidence:** `CLM-020` (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_20`), `CLM-021` (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_21`), `CLM-044` (`psg_SRC_OPEN_WIKI_BUILDING_INSULATION_44`).

---

### Section 3: Langkah Penanganan Praktis dan Perawatan

#### Revision Diff 3 — Prioritizing Obvious Root Causes (Paragraph 24)

```diff
- Langkah keempat adalah memperbaiki penyebab yang paling jelas terlebih dahulu. Jika masalahnya paparan matahari, evaluasi peneduh; jika masalahnya kelembapan ruangan, perbaiki pengelolaan udara dan ventilasi pasif; jika masalahnya jalur profil, pertimbangkan sistem thermal break; dan jika masalahnya sambungan, arahkan perbaikan pada detail pertemuan kusen-dinding.
+ Langkah keempat adalah memperbaiki penyebab yang paling jelas terlebih dahulu. Jika masalahnya paparan matahari melalui kaca, fokuskan penanganan pada bidang kaca; jika masalahnya kelembapan ruangan, perbaiki sirkulasi udara dan ventilasi; jika masalahnya konduksi profil, pertimbangkan sistem pemutus termal; dan jika masalahnya sambungan, arahkan perbaikan pada detail pertemuan kusen-dinding.
```

* **Rationale for Change:**
  - Aligns the troubleshooting steps with the verified heat transfer modes: focusing on the glass surface for solar heat, ventilation for humidity, and thermal breaks for frame conduction (`AST-047`).
* **Governing Evidence:** `CLM-002`, `CLM-015`, `CLM-042`.

---

#### Revision Diff 4 — Adjudication of AST-054 (Paragraph 27)

```diff
- Perawatan rutin dapat dimulai dengan menjaga profil dan jalur pembuangan air tetap bersih, mengeringkan kondensasi yang terlihat, serta memantau perubahan pada lapisan dinding di sekitar bukaan. Pada musim hujan, periksa kembali apakah air muncul setelah hujan atau hanya ketika ruangan didinginkan.
+ Perawatan rutin dapat dimulai dengan menjaga profil dan jalur pembuangan air tetap bersih, mengeringkan kondensasi yang terlihat, serta memantau kondisi dinding di sekitar bukaan. Catat apakah air muncul setelah hujan atau saat pendingin ruangan sedang bekerja; catatan waktu ini berguna sebagai data awal saat berkonsultasi dengan teknisi, meski waktu kemunculan saja belum tentu menjadi kesimpulan mutlak mengenai sumber air.
```

* **Rationale for Change:**
  - The original sentence (*"Pada musim hujan, periksa kembali apakah air muncul setelah hujan atau hanya ketika ruangan didinginkan"*) was flagged as `AST-054` because its syntax led the verifier to treat it as an ungrounded declarative statement.
  - Furthermore, timing alone is not a definitive engineering diagnosis: rainwater may enter a hidden roof cavity and drip into the frame hours after rainfall stops, or heavy rain may chill exterior surfaces causing indoor condensation without a leak.
  - The revised text frames the step as **Practical Observation Guidance** (`PRACTICAL_GUIDANCE`): gathering initial diagnostic clues for technician consultation, while explicitly cautioning the homeowner that timing alone is not an absolute conclusion.
* **Governing Evidence:** Practical troubleshooting protocol; non-claim procedural taxonomy (`NON_CLAIM_PROSE`).

---

### Section 4: Keputusan yang Tepat untuk Rumah Anda

#### Revision Diff 5 — De-duplication Polish in Summary (Paragraph 30 & 31)

```diff
- Keputusan yang tepat dimulai dari membedakan apakah masalah berasal dari panas matahari, konduksi melalui profil aluminium, kondensasi akibat kelembapan, atau kebocoran pada sambungan. Kusen aluminium yang berembun tidak otomatis memerlukan penggantian, sementara kusen yang panas tidak selalu menjadi penyebab utama ruangan terasa gerah.
- Jika pemeriksaan menunjukkan profil menerus menjadi jalur thermal bridge, sistem kusen dengan thermal break dapat dipertimbangkan. Jika bidang kaca menerima radiasi langsung, evaluasi peneduh dan kaca lebih dahulu; jika sambungan atau dinding lembap, tangani jalur air dan kelembapan sebelum menambah insulasi.
+ Keputusan yang tepat dimulai dari membedakan apakah masalah berasal dari panas radiasi matahari, konduksi melalui profil aluminium, kondensasi akibat kelembapan, atau kebocoran pada sambungan. Kusen aluminium yang berembun tidak otomatis memerlukan penggantian, sementara kusen yang panas tidak selalu menjadi penyebab utama ruangan terasa gerah.
+ Jika pemeriksaan menunjukkan profil menerus menjadi jalur thermal bridge, sistem kusen dengan thermal break dapat dipertimbangkan. Jika bidang kaca menerima radiasi langsung, evaluasi kaca dan paparan matahari lebih dahulu; jika sambungan atau dinding lembap, tangani jalur air dan kelembapan sebelum menambah insulasi.
```

* **Rationale for Change:**
  - Light editorial touch ensuring precise physical nomenclature (*panas radiasi matahari* vs. *konduksi profil aluminium*).
  - Preserves the warm advisory decision handoff completely.

---

## 3. Invariants Verified Across Revision

1. **Brand Names:** Exactly **0** brand mentions (Alexindo, YKK, Schüco, Forta, etc. were excluded).
2. **Price Multipliers:** Exactly **0** unverified price multipliers or cost claims (Monetary Silence strictly enforced).
3. **Core Evidence Claims:** All 15 original claims are intact and semantically entailed.
4. **Original Trial Artifacts:** The original files in `scripts/content-bootstrap/trials/trial-20261024-luna-restore1-artb/` remain untouched.

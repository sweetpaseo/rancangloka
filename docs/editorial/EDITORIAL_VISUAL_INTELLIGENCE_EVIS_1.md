# 🎨 RancangLoka — Editorial Visual Intelligence v1 (EVIS-1)

> **Code:** `EVIS-1`  
> **Status:** Proposed Editorial Standard  
> **Scope:** Cover images, inline images, material comparisons, problem-solving visuals, and product illustrations.  
> **Non-Negotiable Principle:** *"Editorial meaning determines visual composition. Visual variety must never come at the expense of factual accuracy."*

---

## A. Article-Aware Visual Planning

Before generating any image, the editorial team must analyze:

1. **Article title and primary search intent.**
2. **Reader problem and expected answer.**
3. **Article category and technical subject.**
4. **Main editorial angle.**
5. **Relevant heading and paragraph where the image will appear.**
6. **Specific visual information that will help readers.**
7. **Existing images used in related RancangLoka articles.**

> [!IMPORTANT]
> Image prompts must be derived from actual article content, not merely from the article title or keyword.

---

## B. Editorial Visual Identity

Every article must have a distinct **Visual Identity Profile** containing:

- `article_id`: Canonical numeric article identifier.
- `article_slug`: Authoritative slug path.
- `editorial_angle`: Specific thematic lens or problem-solving perspective.
- `reader_question`: The exact doubt or comparison question the reader needs answered.
- `primary_subject`: The focal architectural component, material assembly, or spatial challenge.
- `visual_story`: Narrative explanation of what the visual demonstrates.
- `environment_context`: Realistic Indonesian residential environment (e.g., humid tropics, afternoon west sun, multi-story urban housing, coastal humidity).
- `required_visual_evidence`: Essential technical details that must be visible (e.g., overlap seams, fastening profiles, weep holes, thermal insulation layers).
- `excluded_visual_elements`: Prohibited or misleading elements (e.g., invented geometry, impossible floating structures, decorative clutter).
- `visual_distinctiveness_notes`: Explicit composition differences compared to prior related articles in the catalog.

Every image slot must also have its own purpose:
- **Cover images:** Establish the main subject and architectural context.
- **Inline images:** Explain a specific concept, example, comparison, or problem.

---

## C. Anti-Repetition Policy

Images across articles must not reuse substantially identical visual compositions without editorial justification.

Before generation, review relevant previously approved images, especially those in the same category or covering a similar subject.

Compare across 6 core dimensions:
1. **Main object and physical characteristics.**
2. **Camera angle and framing.**
3. **Setting and architectural environment.**
4. **Arrangement of materials or components.**
5. **Lighting and visual treatment.**
6. **Editorial meaning and informational purpose.**

> [!CAUTION]
> Changing only the wall color, material color, location name, or decorative objects does not count as meaningful visual differentiation. Visual variation must arise primarily from differences in article content.

---

## D. Visual Accuracy First

All essential material and construction details must be grounded in credible product or technical references when accuracy matters.

- **Prohibition on Invention:** Do not invent installation systems, hardware geometry, material properties, dimensions, or construction assemblies.
- **Honesty in Representation:** AI-generated imagery must not be presented as verified project photography or direct product testing. (Invariant: `EDITORIAL_CONCEPT_VISUAL` truth label enforced).

---

## E. Provider-Neutral Prompt Generation

Budi prepares **one canonical editorial prompt** based on the approved Visual Brief.

- That prompt may be dispatched through **ChatGPT** or **Gemini** without changing its editorial requirements.
- Provider-specific adjustments are permitted only when necessary for technical compatibility or to correct a documented visual failure.

---

## F. Visual Quality Assurance

An image can be approved only when all six criteria are satisfied:
1. It represents the intended article subject accurately.
2. It addresses the specific visual purpose of its assigned slot.
3. It contains no critical material or construction errors.
4. It is sufficiently distinct from related editorial images.
5. It meets the required composition and dimensions.
6. It contains no unintended labels, logos, watermark, or misleading visual elements.

> [!WARNING]
> Critical factual or construction errors are automatic revision or rejection triggers regardless of aesthetic quality.

---

## G. Similarity Management

Similarity management employs two distinct checks:

1. **Perceptual Similarity:** Identifies nearly identical, cropped, recolored, or slightly transformed images.
2. **Semantic and Editorial Similarity:** Identifies images that depict substantially the same subject, composition, and informational message even when their pixels are different.

* **Prioritization:** Similarity detection should prioritize approved RancangLoka assets and related article categories.
* **Calibrated Signals:** Automated similarity scores are review signals, not absolute proof of duplication. Thresholds must be calibrated against real editorial examples before automatic rejection is introduced.

---

## H. Editorial Responsibility Matrix

| Staff Member | Role | EVIS-1 Responsibility |
| :--- | :--- | :--- |
| **Irwan** | Research Specialist | Technical research and reference validation. |
| **Joko** | Senior Writer | Image purpose and article-section context. |
| **Budi** | Visual Producer | Visual Brief, canonical prompt, production, and image candidate metadata. |
| **Nadia** | Audience & Language Editor | Reader comprehension and visual clarity. |
| **Rina** | Truth & Consistency Editor | Factual accuracy, repetition checks, editorial QA, and revision decisions. |
| **Chief Editor** | Final Authority | Final editorial approval under existing publication controls. |

---

## I. Required Image Provenance

The system must retain the complete provenance chain for every visual asset:
- Article and image-slot identity.
- Visual Brief version.
- Canonical prompt.
- Generation provider.
- Image candidate reference.
- QA decision and revision reason.
- Final approved asset reference.

These records support consistency, traceability, and future prompt improvements.

---

## J. Non-Negotiable Principle

> **"Editorial meaning determines visual composition. Visual variety must never come at the expense of factual accuracy."**

EVIS-1 may improve editorial planning and review, but must not bypass existing human approval, upload, or publication controls (`AUTO_PUBLISH = OFF`, `BUDI_PUBLISHING_AUTHORITY = 0`).

---

## K. SOP — Editorial Visual Production Order

> [!NOTE]
> **Operational Status:** This standard operating procedure is documented and formally recognized as editorial policy, but is **not yet automated** in runtime pipeline dispatch. Execution currently follows operator-controlled workflows.

### 1. Manuscript Analysis
Joko completes the manuscript. Irwan supports technical research and factual accuracy. Identify sections that genuinely need visual explanation.

### 2. Visual Manifest
Budi prepares a complete visual inventory using existing EVIS semantic analysis:
- Featured cover
- ESSENTIAL inline visuals
- RECOMMENDED inline visuals
- OPTIONAL visuals only when justified
- NOT_NEEDED sections receive no image

*Rule:* Never impose a fixed image-per-word quota.

### 3. Featured Cover First
After manifest approval, prioritize the featured cover as the first production job, unless the Chief Editor explicitly authorizes a different pilot sequence.

### 4. Inline Visual Production
Produce ESSENTIAL inline visuals first, then RECOMMENDED ones, following manuscript section order within each priority group.

Avoid repetitive compositions or visuals that merely decorate the article.

### 5. Watermark & Quality Assurance
- Use the existing watermark derivative pipeline when enabled.
- Preserve source identity and derivative provenance.
- Human operator reviews actual generated images and watermarked previews.
- Rina verifies editorial relevance, alt text, caption, and placement.
- No automatic approval or publication.

### 6. Editorial Readiness
An article cannot pass final media readiness if a mandatory featured cover is missing, required visuals are incomplete, or image approval/attachment checks fail.

### Special Case: Article 4
Article 4 is an authorized technical pilot in which the first inline visual (`mjob_art4_inline_material_comparison`) was completed before the cover. This historical exception is preserved and must not be invalidated or reversed.


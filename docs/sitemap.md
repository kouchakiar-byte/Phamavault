# PharmaVault — Sitemap

The structure follows the approved design (claude.ai artifact "Pharmavault").
Every page exists in both locales: `/fa/...` (default, RTL) and `/en/...` (LTR); every title is shown in both languages.

| Page | Path | Content | Data source |
| --- | --- | --- | --- |
| Home | `/` | Hero with referenced standards, supplier bank spotlight, who-it-is-for overview (R&D, QC, QA, production, regulatory, supply, students, pharmacies), nine specialised sections plus Enterprise, with live counts, databases, calculations, three-step access, plans (`#plans`, `#enterprise`) with comparison table, separate orders, FAQ, contact (`#contact`); plan buttons open a pre-filled request email | `src/content/site.ts`, `src/content/sections.ts` |
| Handbooks · هندبوک‌ها | `/handbooks` | 8 planned handbooks with chapters (in preparation) | `src/data/handbooks.json` |
| **Supplier & Manufacturer Bank** · بانک تأمین‌کنندگان و تولیدکنندگان مواد اولیه دارویی، مکمل و آرایشی‌بهداشتی (featured) | `/suppliers` (`?q=`, `?cat=`, `?type=`) | 139 Iranian manufacturers and importers, 2,164 materials: synonym-aware search (B1 = thiamine = تیامین, B1 ≠ B12), filters, credibility sort, copyable phones. Featured on the home page (search band, stats, category links), in the header and as the hero's main button | `src/data/suppliers.json`, `src/lib/supplier-search.ts` |
| Excipient Database · بانک اکسیپیان | `/excipients` | 272 excipients: search (EN/FA/trade name/CAS), filter by function and dosage form | `src/data/excipients.json` |
| Raw Material Database · بانک مواد اولیه | `/materials` | 32 APIs, vitamins and minerals; search and group filter | `src/data/raw-materials.json` |
| Pharmaceutical Calculators · ماشین‌حساب‌های دارویی | `/tools` | 28 live calculators in three groups (grouped tabs on desktop, a drop-down on mobile; potency opens first). Formulation and manufacturing: potency, batch scale-up, HLB, powder flow (Carr, Hausner, angle of repose), capsule size, tablet tensile strength and solid fraction, film coating, suppository displacement. Solutions, physical pharmacy and stability: isotonicity (E value and freezing point), osmolarity, buffer design and capacity, dilution, concentration units, mg/mmol/mEq, vitamin units, stability kinetics (t90, Arrhenius). Analysis and QC: HPLC/UV assay by external standard, related substances (RRF), UV by A(1%, 1 cm), titrimetric assay, Karl Fischer and LOD, system suitability (USP <621>), linearity with LOD/LOQ, dissolution % released, f2/f1, content uniformity AV | `src/components/calculators.tsx` |
| Formulation Tools · ابزار فرمولاسیون | `/formulation` | Starting-formula builder for 8 dosage forms | `src/data/formulation.json` |
| Regulatory Resources · منابع رگولاتوری | `/regulatory` | Eight-pillar hub: ICH foundations and status table, CTD tree, official sources | `src/content/regulatory.ts`, `src/data/regulatory.json` |
| Regulatory pillars | `/regulatory/ctd`, `/api`, `/development`, `/stability`, `/impurities`, `/methods`, `/lifecycle` | CTD Module 3 and eCTD, API qualification, Q8/Q6/Q13, ICH Q1 (2026) stability, nitrosamines and Q3E, Q2/Q14 and BE guidelines, Q12 and biologics | `src/content/regulatory.ts` |
| Bioequivalence | `/regulatory/bioequivalence` | M13A/M13B/M9/M10, acceptance limits, sample-size calculators | `src/content/bioequivalence.ts` |
| Quality Control (QC) · کنترل کیفیت | `/qc` | Six-category hub: specifications and dissolution, analytical methods, impurities, stability, microbiology and sterile products, laboratory operations, plus QC tools and SOP overview | `src/content/qc-hub.ts`, `src/content/quality.ts` |
| QC categories | `/qc/specifications-physicochemical`, `/analytical-methods`, `/impurities`, `/stability`, `/microbiology-sterile`, `/lab-operations` | Pharmacopoeial tests and ICH Q6A, Q2(R2)/Q14 lifecycle, Q3A–Q3D/M7/nitrosamines, ICH Q1 stability, USP microbiology and Annex 1, OOS/OOT and data integrity | `src/content/quality.ts`, `src/content/quality-more.ts` |
| Quality Assurance · تضمین کیفیت | `/qa` | PQS elements (ICH Q10), QRM tools (ICH Q9(R1)), key GMP references, 145 SOPs by department (search, filter), standard SOP template | `src/content/quality.ts`, `src/data/sops.json` |
| SOP full text | `/qa/<code>` | Full Persian text of each SOP with copy button (e.g. `/fa/qa/qa-001`) | `src/data/sops.json` |
| Enterprise Solutions · راهکار سازمانی | `/#enterprise` | Enterprise plan on the home page | `src/content/site.ts` |

## Next steps

1. Write the handbooks (currently titles and chapters only).
2. Accounts and subscriptions (plans are shown, sign-up is by email for now).
3. Deployment and analytics.

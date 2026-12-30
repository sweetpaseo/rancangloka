/**
 * RancangLoka — Article B Blocker Resolution & Derived Pack Generator
 * Milestone: ARTICLE_B_FINAL_INTEGRITY_CLOSE
 *
 * Deterministic reproduction procedure for docs/editorial/article-b-owner-review/evidence-pack-corrected.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import {
  auditEvidencePackProvenance
} from '../src/lib/article/human-quality.ts';

export function generateDerivedCorrectedEvidencePack() {
  const origPackPath = path.resolve('scripts/content-bootstrap/restore-1/artB/evidence-pack.json');
  const derivedPackPath = path.resolve('docs/editorial/article-b-owner-review/evidence-pack-corrected.json');

  const origRaw = fs.readFileSync(origPackPath);
  const origHash = crypto.createHash('sha256').update(origRaw).digest('hex');

  const pack = JSON.parse(origRaw.toString('utf8'));

  // Deep clone
  const derivedPack = JSON.parse(JSON.stringify(pack));
  derivedPack.evidence_pack_id = 'pack_restore1_artB_corrected';
  derivedPack.lineage = {
    original_evidence_pack_id: pack.evidence_pack_id,
    original_evidence_pack_sha256: origHash,
    derivation_purpose: 'Taxonomy and scope correction for 7 misclassified jurisdiction and standard specific claims (CLM-025, CLM-026, CLM-028, CLM-029, CLM-030, CLM-031, CLM-032) from UNIVERSAL_PHYSICS to their verified specific scope, correcting ASHRAE 90.1 scope exclusion (excluding low-rise residential) and flagging New Zealand standard NZS 4128:2009 vs NZS 4218:2009 typographical discrepancy as SOURCE_VERIFICATION_REQUIRED without fabricating primary passages.',
    derived_at: new Date().toISOString(),
    reproducible_by: 'scripts/run-article-b-blocker-resolution.js'
  };

  const corrections = {
    'CLM-025': {
      applicability: 'STANDARD_SPECIFIC',
      claim_class: 'technical_standard',
      standard_id: 'ASHRAE 90.1',
      standards: ['ASHRAE 90.1'],
      jurisdictions: ['United States'],
      evidence_scope: {
        applicability_kind: 'STANDARD_SPECIFIC',
        standards: ['ASHRAE 90.1'],
        jurisdictions: ['United States'],
        scope_basis: 'US building energy standard ASHRAE 90.1 (applies to commercial and high-rise/mid-rise residential >3 stories; explicitly excludes low-rise residential buildings, which are governed by ASHRAE 90.2)',
        building_type_applicability: 'COMMERCIAL_AND_HIGH_RISE_RESIDENTIAL_ONLY',
        exclusions: ['Low-rise residential buildings (single family, multifamily <= 3 stories) governed by ASHRAE 90.2']
      }
    },
    'CLM-026': {
      applicability: 'JURISDICTION_SPECIFIC',
      jurisdiction: 'Russia',
      jurisdictions: ['Russia'],
      evidence_scope: {
        applicability_kind: 'JURISDICTION_SPECIFIC',
        standards: [],
        jurisdictions: ['Russia'],
        scope_basis: 'Russian Center for Energy Efficiency heating and energy consumption report'
      }
    },
    'CLM-028': {
      applicability: 'JURISDICTION_SPECIFIC',
      jurisdiction: 'China',
      jurisdictions: ['China'],
      evidence_scope: {
        applicability_kind: 'JURISDICTION_SPECIFIC',
        standards: [],
        jurisdictions: ['China'],
        scope_basis: 'National geographic building climate zones in China'
      }
    },
    'CLM-029': {
      applicability: 'JURISDICTION_SPECIFIC',
      claim_class: 'regulatory_reference',
      jurisdiction: 'Germany',
      jurisdictions: ['Germany'],
      standards: ['EnEV'],
      evidence_scope: {
        applicability_kind: 'JURISDICTION_SPECIFIC',
        standards: ['EnEV'],
        jurisdictions: ['Germany'],
        scope_basis: 'German Energy Saving Ordinance (Energieeinsparverordnung / EnEV)'
      }
    },
    'CLM-030': {
      applicability: 'JURISDICTION_SPECIFIC',
      claim_class: 'regulatory_reference',
      jurisdiction: 'Netherlands',
      jurisdictions: ['Netherlands'],
      standards: ['Bouwbesluit'],
      evidence_scope: {
        applicability_kind: 'JURISDICTION_SPECIFIC',
        standards: ['Bouwbesluit'],
        jurisdictions: ['Netherlands'],
        scope_basis: 'Netherlands National Building Decree (Bouwbesluit)'
      }
    },
    'CLM-031': {
      applicability: 'STANDARD_SPECIFIC',
      claim_class: 'technical_standard',
      evidence_status: 'SOURCE_VERIFICATION_REQUIRED',
      action: 'QUALIFY',
      verification_note: 'Apparent typographical error in secondary Wikipedia source text citing NZS 4128:2009 instead of official New Zealand standard NZS 4218:2009 (Thermal insulation - Housing and small buildings). Primary standard document not locally present in snapshot database; recorded as SOURCE_VERIFICATION_REQUIRED. Not used in Article B.',
      standard_id: 'NZS 4128:2009',
      standards: ['NZS 4218:2009 (cited as NZS 4128:2009 in secondary source)'],
      jurisdictions: ['New Zealand'],
      evidence_scope: {
        applicability_kind: 'STANDARD_SPECIFIC',
        standards: ['NZS 4218:2009 (cited as NZS 4128:2009 in secondary source)'],
        jurisdictions: ['New Zealand'],
        scope_basis: 'New Zealand Building Code Clause H1 and standard NZS 4218:2009 (apparent typo NZS 4128:2009 in Wikipedia secondary excerpt; SOURCE_VERIFICATION_REQUIRED)'
      }
    },
    'CLM-032': {
      applicability: 'JURISDICTION_SPECIFIC',
      claim_class: 'regulatory_reference',
      jurisdiction: 'United Kingdom',
      jurisdictions: ['United Kingdom', 'England and Wales'],
      standards: ['Approved Document L'],
      evidence_scope: {
        applicability_kind: 'JURISDICTION_SPECIFIC',
        standards: ['Approved Document L'],
        jurisdictions: ['United Kingdom', 'England and Wales'],
        scope_basis: 'UK Building Regulations Approved Document L (England and Wales)'
      }
    }
  };

  for (const c of derivedPack.claim_inventory) {
    if (corrections[c.claim_id]) {
      Object.assign(c, corrections[c.claim_id]);
      if (c.sources && c.sources.length) {
        c.sources.forEach(s => {
          s.applicability = c.applicability;
          if (s.quality_profile) {
            s.quality_profile.geographic_applicability = c.applicability;
          }
        });
      }
    }
  }

  const derivedJson = JSON.stringify(derivedPack, null, 2);
  fs.writeFileSync(derivedPackPath, derivedJson, 'utf8');

  const derivedHash = crypto.createHash('sha256').update(fs.readFileSync(derivedPackPath)).digest('hex');

  // Verify provenance audit immediately
  const auditRes = auditEvidencePackProvenance(derivedPack);
  if (auditRes.requires_provenance_failure) {
    throw new Error('Provenance audit failed on generated derived pack!');
  }

  return {
    origPackHash: origHash,
    derivedPackHash: derivedHash,
    derivedPackPath,
    auditRes
  };
}

if (process.argv[1] && process.argv[1].endsWith('run-article-b-blocker-resolution.js')) {
  const res = generateDerivedCorrectedEvidencePack();
  console.log('Original pack SHA-256:', res.origPackHash);
  console.log('Derived pack SHA-256 :', res.derivedPackHash);
  console.log('Provenance failure   :', res.auditRes.requires_provenance_failure);
}

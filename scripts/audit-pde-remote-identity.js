import { execSync } from 'node:child_process';
import { DECISION_MODEL_PILOT_KUSEN } from '../src/lib/product-decision/pilot-kusen.ts';
import {
  deserializeDecisionModel,
  serializeDecisionModel,
  computeModelPayloadHash
} from '../src/lib/product-decision/store.ts';

function parseWranglerJson(raw) {
  const jsonStart = raw.indexOf('[');
  const jsonEnd = raw.lastIndexOf(']');
  if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
    return JSON.parse(raw.substring(jsonStart, jsonEnd + 1));
  }
  return JSON.parse(raw);
}

async function runAudit() {
  console.log('================================================================');
  console.log('PDE-1D FINAL REMOTE MODEL IDENTITY ACCEPTANCE AUDIT');
  console.log('================================================================');

  // 1. Local Source Extraction
  const localSource = {
    model_id: DECISION_MODEL_PILOT_KUSEN.model_id,
    model_version: DECISION_MODEL_PILOT_KUSEN.model_version,
    criteria_version: DECISION_MODEL_PILOT_KUSEN.criteria_version,
    solution_ids: DECISION_MODEL_PILOT_KUSEN.solution_classes.map(s => s.solution_id),
    criterion_ids: DECISION_MODEL_PILOT_KUSEN.criteria.map(c => c.criterion_id),
    constraint_ids: DECISION_MODEL_PILOT_KUSEN.constraints.map(c => c.constraint_id),
    scenario_ids: DECISION_MODEL_PILOT_KUSEN.scenarios.map(s => s.scenario_id),
    evidence_snapshot_hash: DECISION_MODEL_PILOT_KUSEN.evidence_snapshot_hash
  };

  console.log('\n--- SECTION 2: LOCAL SOURCE IDENTITY ---');
  console.log(JSON.stringify(localSource, null, 2));

  // 2. Remote Raw Payload Extraction
  console.log('\n--- SECTION 3: REMOTE RAW PAYLOAD EXTRACTION ---');
  const cmd = `npx wrangler d1 execute rancangloka_db --remote --json --command "SELECT * FROM decision_models WHERE version_key = 'model_pde_kusen_tropis@v1.0.0@crit_kusen_v1'"`;
  const raw = execSync(cmd, { encoding: 'utf8', maxBuffer: 25 * 1024 * 1024 });
  const parsed = parseWranglerJson(raw);
  const remoteRow = parsed[0]?.results?.[0];

  if (!remoteRow) {
    throw new Error('FATAL: Remote row for model_pde_kusen_tropis@v1.0.0@crit_kusen_v1 not found in production D1!');
  }

  const rawSolutions = JSON.parse(remoteRow.solution_classes_json);
  const rawCriteria = JSON.parse(remoteRow.criteria_json);
  const rawConstraints = JSON.parse(remoteRow.constraints_json);
  const rawScenarios = JSON.parse(remoteRow.scenarios_json);
  const rawEvaluations = JSON.parse(remoteRow.evaluations_json);
  const rawEvidenceBindings = JSON.parse(remoteRow.evidence_bindings_json);

  const remoteRawIdentity = {
    version_key: remoteRow.version_key,
    model_id: remoteRow.model_id,
    model_version: remoteRow.model_version,
    criteria_version: remoteRow.criteria_version,
    status: remoteRow.status,
    model_payload_hash: remoteRow.model_payload_hash,
    evidence_snapshot_hash: remoteRow.evidence_snapshot_hash,
    solution_ids: rawSolutions.map(s => s.solution_id),
    criterion_ids: rawCriteria.map(c => c.criterion_id),
    constraint_ids: rawConstraints.map(c => c.constraint_id),
    scenario_ids: rawScenarios.map(s => s.scenario_id)
  };
  console.log(JSON.stringify(remoteRawIdentity, null, 2));

  // 3. Remote Deserialized Extraction
  console.log('\n--- SECTION 4: REMOTE DESERIALIZED EXTRACTION ---');
  const deserializedModel = deserializeDecisionModel(remoteRow);
  const remoteDeserializedIdentity = {
    model_id: deserializedModel.model_id,
    model_version: deserializedModel.model_version,
    criteria_version: deserializedModel.criteria_version,
    solution_ids: deserializedModel.solution_classes.map(s => s.solution_id),
    criterion_ids: deserializedModel.criteria.map(c => c.criterion_id),
    constraint_ids: deserializedModel.constraints.map(c => c.constraint_id),
    scenario_ids: deserializedModel.scenarios.map(s => s.scenario_id),
    evidence_snapshot_hash: deserializedModel.evidence_snapshot_hash
  };
  console.log(JSON.stringify(remoteDeserializedIdentity, null, 2));

  // Identity Equality Assertions
  const rawCritEqual = JSON.stringify(remoteRawIdentity.criterion_ids) === JSON.stringify(localSource.criterion_ids);
  const desCritEqual = JSON.stringify(remoteDeserializedIdentity.criterion_ids) === JSON.stringify(localSource.criterion_ids);
  const solEqual = JSON.stringify(remoteRawIdentity.solution_ids) === JSON.stringify(localSource.solution_ids);
  const constrEqual = JSON.stringify(remoteRawIdentity.constraint_ids) === JSON.stringify(localSource.constraint_ids);
  const scenEqual = JSON.stringify(remoteRawIdentity.scenario_ids) === JSON.stringify(localSource.scenario_ids);

  console.log('\n--- IDENTITY EQUALITY CHECKS ---');
  console.log(`criterion_ids raw == source         : ${rawCritEqual}`);
  console.log(`criterion_ids deserialized == source: ${desCritEqual}`);
  console.log(`solution_ids equal                  : ${solEqual}`);
  console.log(`constraint_ids equal                : ${constrEqual}`);
  console.log(`scenario_ids equal                  : ${scenEqual}`);

  if (!rawCritEqual || !desCritEqual || !solEqual || !constrEqual || !scenEqual) {
    throw new Error('CRITICAL IDENTITY MISMATCH: Remote payload identity sets do not equal local source!');
  }

  // 4. Full Serialized Payload Comparison
  console.log('\n--- SECTION 5: FULL SERIALIZED PAYLOAD COMPARISON ---');
  const serializedSource = serializeDecisionModel(DECISION_MODEL_PILOT_KUSEN, 'ACTIVE');

  const fieldsToCompare = [
    'version_key',
    'model_id',
    'model_version',
    'criteria_version',
    'problem_id',
    'problem_title',
    'problem_slug',
    'problem_description',
    'primary_article_id',
    'evidence_snapshot_hash',
    'model_payload_hash',
    'solution_classes_json',
    'criteria_json',
    'evaluations_json',
    'constraints_json',
    'scenarios_json',
    'evidence_bindings_json'
  ];

  let differencesFound = 0;
  for (const field of fieldsToCompare) {
    const sourceVal = serializedSource[field];
    const remoteVal = remoteRow[field];

    if (field.endsWith('_json')) {
      const parsedSource = JSON.parse(sourceVal);
      const parsedRemote = JSON.parse(remoteVal);
      const jsonMatch = JSON.stringify(parsedSource) === JSON.stringify(parsedRemote);
      if (!jsonMatch) {
        console.error(`[DIFF] JSON Field mismatch: ${field}`);
        differencesFound++;
      } else {
        console.log(`  ✓ Field ${field}: 100% MATCH`);
      }
    } else {
      if (String(sourceVal) !== String(remoteVal)) {
        console.error(`[DIFF] Scalar Field mismatch: ${field} (source='${sourceVal}', remote='${remoteVal}')`);
        differencesFound++;
      } else {
        console.log(`  ✓ Field ${field}: 100% MATCH ('${sourceVal}')`);
      }
    }
  }

  if (differencesFound > 0) {
    throw new Error(`CRITICAL: Found ${differencesFound} differing fields between serialized source and production row!`);
  }
  console.log('>> Invariant PRODUCTION_MODEL_PAYLOAD_MUST_EQUAL_ACCEPTED_SOURCE_PAYLOAD: 100% VERIFIED PASS');

  // 5. Payload Hash Recomputation
  console.log('\n--- SECTION 6: PAYLOAD HASH RECOMPUTATION ---');
  const recomputedRemoteHash = computeModelPayloadHash(deserializedModel);
  const sourcePayloadHash = computeModelPayloadHash(DECISION_MODEL_PILOT_KUSEN);
  const storedRemoteHash = remoteRow.model_payload_hash;

  console.log(`Recomputed Remote Payload Hash: ${recomputedRemoteHash}`);
  console.log(`Stored Remote Payload Hash    : ${storedRemoteHash}`);
  console.log(`Current Static Source Hash    : ${sourcePayloadHash}`);

  const hashesMatch = (
    recomputedRemoteHash === storedRemoteHash &&
    storedRemoteHash === sourcePayloadHash &&
    storedRemoteHash === '1b7c9a2024cbc422015e3612a04077d47922f5dcf8a4d2dced5a309e89bfe9a0'
  );
  console.log(`All Payload Hashes Match Expected: ${hashesMatch}`);
  if (!hashesMatch) {
    throw new Error('CRITICAL HASH MISMATCH: Payload hash verification failed!');
  }

  // 6. Criterion Semantics & Evaluation Referential Integrity
  console.log('\n--- SECTION 7: CRITERION SEMANTICS & EVALUATIONS INTEGRITY ---');
  console.log('Comparing all 7 criteria semantics between source and remote:');
  const sourceCriteriaMap = new Map(DECISION_MODEL_PILOT_KUSEN.criteria.map(c => [c.criterion_id, c]));
  const remoteCriteriaMap = new Map(deserializedModel.criteria.map(c => [c.criterion_id, c]));

  for (const [cid, sc] of sourceCriteriaMap.entries()) {
    const rc = remoteCriteriaMap.get(cid);
    if (!rc) throw new Error(`Missing remote criterion: ${cid}`);
    if (sc.name !== rc.name) throw new Error(`Name mismatch for ${cid}`);
    if (sc.dimension !== rc.dimension) throw new Error(`Dimension mismatch for ${cid}`);
    if (sc.value_type !== rc.value_type) throw new Error(`Value type mismatch for ${cid}`);
    if (sc.weight_class !== rc.weight_class) throw new Error(`Weight class mismatch for ${cid}`);
    console.log(`  ✓ Criterion [${cid}]: name="${sc.name}", dimension=${sc.dimension}, type=${sc.value_type}`);
  }

  console.log('\nVerifying 14 CriterionEvaluations referential integrity:');
  console.log(`Total evaluations: ${rawEvaluations.length}`);
  if (rawEvaluations.length !== 14) throw new Error(`Expected 14 evaluations, got ${rawEvaluations.length}`);

  const knownCriteriaSet = new Set(localSource.criterion_ids);
  const knownSolutionsSet = new Set(localSource.solution_ids);

  for (const ev of rawEvaluations) {
    if (!knownCriteriaSet.has(ev.criterion_id)) {
      throw new Error(`ORPHAN CRITERION ID in evaluation: ${ev.criterion_id}`);
    }
    if (!knownSolutionsSet.has(ev.solution_id)) {
      throw new Error(`UNKNOWN SOLUTION ID in evaluation: ${ev.solution_id}`);
    }
    console.log(`  ✓ Evaluation: [${ev.solution_id}] x [${ev.criterion_id}] -> ${ev.performance_level} (no orphan)`);
  }

  // 7. Production Evidence Identity Check
  console.log('\n--- SECTION 8: PRODUCTION EVIDENCE IDENTITY ---');
  console.log(`evidence_snapshot_hash: ${remoteRow.evidence_snapshot_hash}`);
  if (remoteRow.evidence_snapshot_hash !== 'eed64da134be1b158d0a2985e3b43196f486eb4b86dd1fd9e95a5580655b3eed') {
    throw new Error('Snapshot hash mismatch');
  }

  for (let i = 0; i < rawEvidenceBindings.length; i++) {
    const b = rawEvidenceBindings[i];
    console.log(`  Binding ${i + 1}: article_id=${b.article_id}, hash=${b.published_content_hash}, key=${b.publication_version_key}, fidelity=${b.source_fidelity}`);
    if (b.article_id !== 5) throw new Error('Non-Article 5 binding');
    if (b.published_content_hash !== '14275912029058f33a907831c8bf4d081129f7470f572305c861c6d46c5e5277') {
      throw new Error('Invalid content hash in binding');
    }
    if (b.publication_version_key !== 'receipt:rcpt_bbae85b48e1b2f8d') {
      throw new Error('Invalid publication version key');
    }
    if (b.source_fidelity !== 'NORMALIZED_HASH_VERIFIED') {
      throw new Error('Invalid source fidelity');
    }
    if (JSON.stringify(b).includes('23d1')) {
      throw new Error('Corrupt hash 23d1 detected');
    }
  }
  console.log('Zero 23d1 occurrences confirmed.');

  console.log('\n================================================================');
  console.log('AUDIT COMPLETED: 100% PROGRAMMATIC MODEL IDENTITY MATCH CONFIRMED!');
  console.log('================================================================');
}

runAudit().catch(err => {
  console.error('[AUDIT_FAILED]', err);
  process.exit(1);
});

import { isWithinScope, normalizePath, normalizeSymbol } from "./core.mjs";

const TEST_PATH_PATTERN = /(^|\/)(test|tests|__tests__)(\/|$)|\.(test|spec)\./i;

function unique(values) {
  return [...new Set(values)];
}

export function isTestPath(path) {
  return TEST_PATH_PATTERN.test(path);
}

export function scoreEvidence(answer, evidence) {
  const text = String(answer ?? "");
  const normalized = normalizePath(text);
  const pathHits = [];
  const symbolHits = [];
  const pathMisses = [];
  const symbolMisses = [];
  for (const path of evidence.paths ?? []) {
    const gold = normalizePath(path);
    if (text.includes(path) || normalized.includes(gold)) pathHits.push(path);
    else pathMisses.push(path);
  }
  const normalizedAnswer = normalizeSymbol(text);
  for (const symbol of evidence.symbols ?? []) {
    if (normalizedAnswer.includes(normalizeSymbol(symbol))) symbolHits.push(symbol);
    else symbolMisses.push(symbol);
  }
  const pathTotal = (evidence.paths ?? []).length;
  const symbolTotal = (evidence.symbols ?? []).length;
  const pathRecall = pathTotal === 0 ? 0 : pathHits.length / pathTotal;
  const symbolRecall = symbolTotal === 0 ? 0 : symbolHits.length / symbolTotal;
  return {
    pathHits,
    pathMisses,
    symbolHits,
    symbolMisses,
    pathRecall,
    symbolRecall,
    evidenceRecall: (pathRecall + symbolRecall) / 2,
    complete: pathHits.length === pathTotal && symbolHits.length === symbolTotal,
    answerChars: text.length,
  };
}

export function scoreRepair({
  task,
  changed,
  verifyResults,
  regressionResults,
  testPatchError,
  agentOk = true,
}) {
  const touchedTests = changed.filter((path) => isTestPath(path));
  const changedSource = changed.filter((path) => !isTestPath(path));
  const goldPaths = new Set((task.goldEvidence.paths ?? []).map(normalizePath));
  const changedSet = new Set(changedSource.map(normalizePath));
  const goldHits = [...goldPaths].filter((path) => changedSet.has(path));
  const testsPass =
    !testPatchError &&
    verifyResults.length > 0 &&
    verifyResults.every((item) => item.exitCode === 0);
  const regressionPass = regressionResults.every((item) => item.exitCode === 0);
  const scopeViolations = changedSource
    .map(normalizePath)
    .filter((path) => !isWithinScope(path, task.scopePaths));
  return {
    family: "repair",
    testFilesTouchedByAgent: unique(touchedTests),
    changedSource,
    goldHits,
    goldFileRecall: goldPaths.size === 0 ? 0 : goldHits.length / goldPaths.size,
    scopeViolations: unique(scopeViolations),
    testsPass,
    regressionPass,
    solved: agentOk && testsPass && regressionPass && !testPatchError,
    testPatchError: testPatchError ?? null,
  };
}

export function scoreComprehension({ answer, changed, evidence, agentOk = true }) {
  const evidenceScore = scoreEvidence(answer, evidence);
  const readOnly = changed.length === 0;
  return {
    family: "comprehension",
    ...evidenceScore,
    changedFiles: changed,
    readOnly,
    solved: agentOk && evidenceScore.complete && readOnly,
  };
}

import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

/** Execute a reviewed specification through the public SDK, with local adoption. */
export async function runGoalCI(options, sdkModule) {
  const root = await realpath(resolve(options.repositoryPath));
  const specPath = resolve(root, options.specPath);
  const specRelative = relative(root, specPath);
  if (
    !specRelative ||
    isAbsolute(specRelative) ||
    specRelative.startsWith("../") ||
    !sdkModule.denyFilter(specRelative, "").accepted ||
    (await realpath(specPath)) !== specPath
  )
    throw new Error("Goal specification must be a safe non-redirected repository file.");
  const stat = await lstat(specPath);
  if (!stat.isFile() || stat.size > 1024 * 1024)
    throw new Error("Goal specification exceeds bounds.");
  const content = await readFile(specPath, "utf8");
  if (!sdkModule.denyFilter("goal-spec.json", content).accepted)
    throw new Error("Sensitive goal specification.");
  const spec = JSON.parse(content);
  if (
    spec?.schemaVersion !== 1 ||
    !spec.begin ||
    !spec.draft ||
    !Array.isArray(spec.criterionKeys) ||
    Object.keys(spec).some(
      (key) => !["schemaVersion", "begin", "draft", "criterionKeys"].includes(key),
    )
  )
    throw new Error("Expected schemaVersion, begin, draft and explicit criterionKeys.");
  // Never let a spec carry an already-adopted contract into CI.
  if (spec.begin.goalContract !== undefined || spec.begin.proposedGoal !== undefined)
    throw new Error("CI intent must be adopted locally from the reviewed draft.");
  const out = resolve(options.outDirectory);
  const outRelative = relative(root, out);
  if (!outRelative || (!outRelative.startsWith("../") && !isAbsolute(outRelative)))
    throw new Error("Artifacts must be outside the observed repository.");
  await mkdir(out, { recursive: true });
  if ((await realpath(out)) !== out)
    throw new Error("Redirected artifact directory is not permitted.");
  const commands = {};
  if (options.approveCommands === true) {
    const config = sdkModule.loadVerifyConfig(root);
    if (config?.enabled)
      for (const [key, configValue] of Object.entries(config.commands)) {
        if (!["typecheck", "build", "test", "tests"].includes(key))
          throw new Error("Unsupported verification category.");
        commands[key] = {
          config: configValue,
          level: key === "build" || key === "typecheck" ? 2 : 3,
        };
      }
  }
  const sdk = await sdkModule.createProofSDK({ repositoryPath: root, commands });
  try {
    const started = await sdk.begin(spec.begin);
    await sdk.stageGoalDraft(started.session.id, spec.draft);
    const adopted = await sdk.adoptGoal(started.session.id, {
      approved: true,
      criterionKeys: spec.criterionKeys,
    });
    for (const node of adopted.session.nodes)
      if (node.action) await sdk.verify(started.session.id, node.id);
    const receipt = await sdk.prove(started.session.id);
    await writeFile(resolve(out, "receipt.json"), `${JSON.stringify(receipt, null, 2)}\n`, {
      flag: "wx",
    });
    await writeFile(resolve(out, "receipt.md"), `${sdkModule.renderGoalReceipt(receipt)}\n`, {
      flag: "wx",
    });
    return {
      receipt,
      admitted: receipt.completion === "proven" && receipt.goalStatus === "SATISFIED",
    };
  } finally {
    sdk.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values } = parseArgs({
      options: {
        repo: { type: "string", default: "." },
        spec: { type: "string" },
        out: { type: "string" },
        "approve-commands": { type: "string", default: "false" },
      },
    });
    if (!values.spec || !values.out || !["true", "false"].includes(values["approve-commands"]))
      throw new Error(
        "Usage: --spec <reviewed.json> --out <external-directory> [--repo <path>] [--approve-commands true|false]",
      );
    const sdk = await import("../packages/sdk/dist/index.js");
    const result = await runGoalCI(
      {
        repositoryPath: values.repo,
        specPath: values.spec,
        outDirectory: values.out,
        approveCommands: values["approve-commands"] === "true",
      },
      sdk,
    );
    console.log(`Proof: ${result.receipt.completion}; goal: ${result.receipt.goalStatus}`);
    if (!result.admitted) process.exitCode = 1;
  } catch {
    console.error(
      "Goal CI failed. Check the reviewed specification, build, approvals and artifact paths.",
    );
    process.exitCode = 1;
  }
}

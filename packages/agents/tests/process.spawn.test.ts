import { describe, expect, it } from "vitest";
import { nodeSpawnFn } from "../src/process";

const SCRIPT = [
  "process.stdin.resume();",
  "process.stdin.on('end', () => process.exit(0));",
  "setTimeout(() => process.exit(2), 2000);",
].join("\n");

describe("nodeSpawnFn", () => {
  it("gives captured children an ignored stdin so non-interactive CLIs do not wait for EOF", async () => {
    const child = nodeSpawnFn(process.execPath, ["-e", SCRIPT], {
      cwd: process.cwd(),
      shell: false,
      stdio: "pipe",
    });

    const exitCode = await new Promise<number | null>((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        reject(new Error("captured child waited for stdin instead of exiting"));
      }, 1500);
      child.on("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve(code);
      });
    });

    expect(exitCode).toBe(0);
  });
});

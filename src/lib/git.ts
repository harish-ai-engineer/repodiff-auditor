import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execFileAsync = promisify(execFile);

async function git(cwd: string, args: string[], maxBuffer = 20 * 1024 * 1024) {
  const { stdout } = await execFileAsync("git", ["-c", "core.quotepath=false", ...args], {
    cwd,
    windowsHide: true,
    maxBuffer,
    encoding: "utf8",
  });
  return stdout;
}

export async function isGitRepository(cwd: string): Promise<boolean> {
  try {
    return (await git(cwd, ["rev-parse", "--is-inside-work-tree"])).trim() === "true";
  } catch {
    return false;
  }
}

export async function resolveRef(cwd: string, ref?: string): Promise<string> {
  if (!ref || ref === "WORKTREE") return "WORKTREE";
  if (!/^[\w./@{}~^:+-]+$/.test(ref)) throw new Error("Invalid Git ref.");
  return (await git(cwd, ["rev-parse", "--verify", `${ref}^{commit}`])).trim();
}

export async function listTrackedFiles(cwd: string, ref: string): Promise<string[]> {
  const output =
    ref === "WORKTREE"
      ? await git(cwd, ["ls-files", "-co", "--exclude-standard", "-z"])
      : await git(cwd, ["ls-tree", "-r", "--name-only", "-z", ref]);
  return output.split("\0").filter(Boolean).map((file) => file.replaceAll("\\", "/"));
}

export async function readGitFile(cwd: string, ref: string, relative: string): Promise<Buffer> {
  if (ref === "WORKTREE") {
    const { readFile } = await import("node:fs/promises");
    return readFile(path.join(cwd, relative));
  }
  const { stdout } = await execFileAsync("git", ["show", `${ref}:${relative}`], {
    cwd,
    windowsHide: true,
    maxBuffer: 20 * 1024 * 1024,
    encoding: "buffer",
  });
  return stdout as unknown as Buffer;
}

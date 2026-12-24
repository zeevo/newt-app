import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import {
  checkRequiredTools,
  normalizeProjectName,
  projectTarget,
  sortPackageJsons,
  updatePackageJson,
  updateScripts,
  validateDeploymentCombo,
  validateExampleCombo,
  validateExtrasCombo,
  validateFlagValue,
  validateFrontendCombo,
  validateNodeVersion,
  validateProjectName,
  validateTestingCombo,
} from "./utils";
import type { TemplateData } from "./types";
import { versions } from "./templates/versions";

const templateData: TemplateData = {
  projectName: "my-app",
  nest: "on",
  frontend: "next",
  testing: "jest",
  database: "sqlite",
  deployment: "none",
  linter: "eslint",
  antiSlop: false,
  shadcn: false,
  todoExample: false,
  authSecret: "secret",
  versions,
};

let destDir: string;

beforeEach(async () => {
  destDir = await mkdtemp(path.join(tmpdir(), "newt-utils-"));
});

afterEach(async () => {
  await rm(destDir, { recursive: true, force: true });
});

type PackageJson = {
  name?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

async function writePkg(rel: string, contents: PackageJson) {
  const file = path.join(destDir, rel, "package.json");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(contents, null, 2));
}

async function readPkg(rel: string) {
  return JSON.parse(await readFile(path.join(destDir, rel, "package.json"), "utf8"));
}

describe("normalizeProjectName", () => {
  it("bends a name into something npm accepts as a package scope", () => {
    expect(
      ["my app", "MyApp", "_foo", ".hidden", "My Cool App!"].map((name) =>
        normalizeProjectName(name),
      ),
    ).toEqual(["my-app", "myapp", "foo", "hidden", "my-cool-app"]);
  });

  it("leaves an already valid name untouched", () => {
    expect(normalizeProjectName("some-fresh-app-xyz")).toBe("some-fresh-app-xyz");
  });

  it("transliterates accented letters instead of dropping them", () => {
    expect(["émoji-app", "café", "Crème Brûlée"].map((name) => normalizeProjectName(name))).toEqual(
      ["emoji-app", "cafe", "creme-brulee"],
    );
  });

  it("truncates to npm's 214 character limit", () => {
    expect(normalizeProjectName("a".repeat(215))).toBe("a".repeat(214));
  });

  it("has nothing left for a name that is all punctuation", () => {
    expect(["...", "___"].map((name) => normalizeProjectName(name))).toEqual(["", ""]);
  });
});

describe("validateProjectName", () => {
  it("rejects an empty name", () => {
    expect(validateProjectName("").valid).toBe(false);
  });

  it("rejects a name that normalizes to nothing", () => {
    expect(["...", "___"].map((name) => validateProjectName(name).valid)).toEqual([false, false]);
  });

  it("accepts anything it can normalize", () => {
    expect(
      ["my app", "MyApp", "_foo", ".hidden", "some-fresh-app-xyz"].map(
        (name) => validateProjectName(name).valid,
      ),
    ).toEqual([true, true, true, true, true]);
  });
});

describe("scaffolding into the current directory", () => {
  let cwd: string;

  beforeEach(async () => {
    cwd = await mkdtemp(path.join(tmpdir(), "Crème App-"));
    vi.spyOn(process, "cwd").mockReturnValue(cwd);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(cwd, { recursive: true, force: true });
  });

  it("names the project after the directory and writes into it", () => {
    expect([".", "./"].map((name) => projectTarget(name))).toEqual([
      { name: normalizeProjectName(path.basename(cwd)), dir: "." },
      { name: normalizeProjectName(path.basename(cwd)), dir: "." },
    ]);
    expect(projectTarget(".").name).toMatch(/^creme-app-/);
  });

  it("accepts an empty directory", () => {
    expect(validateProjectName(".").valid).toBe(true);
  });

  it("refuses a directory that has anything in it", async () => {
    await writeFile(path.join(cwd, ".gitignore"), "");
    expect(validateProjectName(".")).toEqual({
      valid: false,
      error: "The current directory is not empty",
    });
  });
});

describe("validateFrontendCombo", () => {
  it("accepts vite only as a tailwind spa served by nest", () => {
    expect(validateFrontendCombo("vite", "spa", "on", false).valid).toBe(true);
    expect(validateFrontendCombo("vite", "spa", "off", false).error).toContain("--nest off");
    expect(validateFrontendCombo("vite", "spa", "di-only", false).error).toContain("di-only");
    expect(validateFrontendCombo("vite", "standalone", "on", false).error).toContain("standalone");
    expect(validateFrontendCombo("vite", "none", "on", false).error).toContain("none");
    expect(validateFrontendCombo("vite", "spa", "on", true).error).toContain("--stylex");
  });

  it("leaves next to the other validators", () => {
    expect(validateFrontendCombo("next", "standalone", "off", true).valid).toBe(true);
  });
});

describe("validateDeploymentCombo", () => {
  it("rejects spa for the nest modes with no HTTP server to serve it", () => {
    expect(
      ["di-only", "off"].map((nest) => {
        const result = validateDeploymentCombo("spa", nest);
        return [result.valid, result.error?.includes(`--nest ${nest}`)];
      }),
    ).toEqual([
      [false, true],
      [false, true],
    ]);
  });

  it("accepts spa with nest on", () => {
    expect(validateDeploymentCombo("spa", "on").valid).toBe(true);
  });

  it("accepts every nest mode with the deployments that support it", () => {
    expect(
      ["none", "standalone"].flatMap((deployment) =>
        ["on", "off", "di-only"].map((nest) => validateDeploymentCombo(deployment, nest).valid),
      ),
    ).toEqual([true, true, true, true, true, true]);
  });
});

describe("validateExampleCombo", () => {
  it("rejects the todo example with nest off", () => {
    const result = validateExampleCombo(true, "off");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("--include-example cannot be combined with --nest off.");
  });

  it("accepts the todo example with the nest modes that can run it", () => {
    expect(["on", "di-only"].map((nest) => validateExampleCombo(true, nest).valid)).toEqual([
      true,
      true,
    ]);
  });

  it("accepts nest off without the example", () => {
    expect(validateExampleCombo(false, "off").valid).toBe(true);
  });
});

describe("validateTestingCombo", () => {
  it("rejects an explicit --testing with nest off", () => {
    const result = validateTestingCombo(true, "off");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("--testing cannot be combined with --nest off.");
  });

  it("accepts an explicit --testing with the nest modes that scaffold apps/api", () => {
    expect(["on", "di-only"].map((nest) => validateTestingCombo(true, nest).valid)).toEqual([
      true,
      true,
    ]);
  });

  it("accepts nest off when --testing was not passed", () => {
    expect(validateTestingCombo(false, "off").valid).toBe(true);
  });
});

describe("checkRequiredTools", () => {
  const absent = async () => false;
  const present = async () => true;

  it("passes when every tool the run needs is present", async () => {
    const result = await checkRequiredTools({ install: true, git: true }, present);
    expect(result.valid).toBe(true);
  });

  it("rejects a missing pnpm when installing, and says how to get it", async () => {
    const result = await checkRequiredTools({ install: true, git: false }, absent);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("pnpm was not found on PATH");
    expect(result.error).toContain("corepack enable");
  });

  it("does not require pnpm when install is skipped", async () => {
    const result = await checkRequiredTools({ install: false, git: false }, absent);
    expect(result.valid).toBe(true);
  });

  it("does not require git when git is skipped", async () => {
    const asked: string[] = [];
    const result = await checkRequiredTools({ install: true, git: false }, async (command) => {
      asked.push(command);
      return true;
    });
    expect(asked).toEqual(["pnpm"]);
    expect(result.valid).toBe(true);
  });

  it("reports every missing tool at once", async () => {
    const result = await checkRequiredTools({ install: true, git: true }, absent);
    expect(result.error).toContain("pnpm was not found on PATH");
    expect(result.error).toContain("git was not found on PATH");
  });
});

describe("validateNodeVersion", () => {
  it("accepts a version above the requirement", () => {
    expect(validateNodeVersion("v24.14.1", ">=20.9.0").valid).toBe(true);
  });

  it("accepts the exact minimum", () => {
    expect(validateNodeVersion("v20.9.0", ">=20.9.0").valid).toBe(true);
  });

  it("compares each version part, not just the major", () => {
    expect(
      ["v18.20.0", "v20.8.9", "v20.9.1", "v21.0.0"].map(
        (version) => validateNodeVersion(version, ">=20.9.0").valid,
      ),
    ).toEqual([false, false, true, true]);
  });

  it("names both the requirement and what is running", () => {
    const result = validateNodeVersion("v18.20.0", ">=20.9.0");
    expect(result.error).toContain(">=20.9.0");
    expect(result.error).toContain("v18.20.0");
  });
});

describe("validateFlagValue", () => {
  it("accepts every allowed value", () => {
    expect(
      ["jest", "vitest"].every(
        (value) => validateFlagValue("--testing", value, ["jest", "vitest"]).valid,
      ),
    ).toBe(true);
  });

  it("rejects an unrecognised value and names the valid choices", () => {
    const result = validateFlagValue("--deployment", "spaa", ["none", "standalone", "spa"]);
    expect(result.valid).toBe(false);
    expect(result.error).toBe(
      'Invalid value "spaa" for --deployment. Valid choices: none, standalone, spa.',
    );
  });

  it("rejects a value that only differs by case", () => {
    expect(validateFlagValue("--linter", "ESLint", ["eslint", "oxc"]).valid).toBe(false);
  });

  it("rejects an empty value", () => {
    expect(validateFlagValue("--database", "", ["sqlite", "postgres"]).valid).toBe(false);
  });
});

describe("updatePackageJson", () => {
  it("adds a runtime dependency with its rendered name", async () => {
    await writePkg("apps/web", { name: "web" });

    await updatePackageJson(
      destDir,
      [
        {
          module: "apps/web",
          package: "<%= projectName %>-ui",
          version: "1.0.0",
        },
      ],
      templateData,
    );

    const pkg = await readPkg("apps/web");
    expect(pkg.dependencies["my-app-ui"]).toBe("1.0.0");
  });

  it("adds dev dependencies under devDependencies", async () => {
    await writePkg("apps/web", { name: "web" });

    await updatePackageJson(
      destDir,
      [{ module: "apps/web", package: "vitest", version: "^4.0.0", dev: true }],
      templateData,
    );

    const pkg = await readPkg("apps/web");
    expect(pkg.devDependencies.vitest).toBe("^4.0.0");
    expect(pkg.dependencies).toBeUndefined();
  });

  it("skips modules with no package.json instead of throwing", async () => {
    await expect(
      updatePackageJson(
        destDir,
        [{ module: "apps/missing", package: "x", version: "1.0.0" }],
        templateData,
      ),
    ).resolves.not.toThrow();
  });
});

describe("updateScripts", () => {
  it("adds a script and preserves existing ones", async () => {
    await writePkg("apps/api", { name: "api", scripts: { build: "tsc" } });

    await updateScripts(
      destDir,
      [{ module: "apps/api", name: "test", script: "vitest run" }],
      templateData,
    );

    const pkg = await readPkg("apps/api");
    expect(pkg.scripts).toMatchObject({ build: "tsc", test: "vitest run" });
  });

  it("skips modules with no package.json instead of throwing", async () => {
    await expect(
      updateScripts(
        destDir,
        [{ module: "apps/missing", name: "test", script: "vitest run" }],
        templateData,
      ),
    ).resolves.not.toThrow();
  });
});

describe("sortPackageJsons", () => {
  it("alphabetizes scripts and dependency fields across root and workspaces", async () => {
    await writePkg(".", {
      name: "root",
      scripts: { dev: "x", build: "y" },
      dependencies: { zebra: "1", apple: "2" },
    });
    await writePkg("apps/web", {
      name: "web",
      devDependencies: { vitest: "1", eslint: "2" },
    });

    await sortPackageJsons(destDir);

    const root = await readPkg(".");
    expect(Object.keys(root.scripts)).toEqual(["build", "dev"]);
    expect(Object.keys(root.dependencies)).toEqual(["apple", "zebra"]);

    const web = await readPkg("apps/web");
    expect(Object.keys(web.devDependencies)).toEqual(["eslint", "vitest"]);
  });
});

describe("validateExtrasCombo", () => {
  it("rejects anti-slop under eslint", () => {
    const result = validateExtrasCombo(["anti-slop"], "eslint");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("--extras anti-slop needs --linter oxc.");
  });

  it("accepts anti-slop under oxc", () => {
    expect(validateExtrasCombo(["anti-slop"], "oxc").valid).toBe(true);
  });

  it("accepts no extras under either linter", () => {
    expect(validateExtrasCombo([], "eslint").valid).toBe(true);
    expect(validateExtrasCombo([], "oxc").valid).toBe(true);
  });
});

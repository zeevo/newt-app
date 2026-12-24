import ejs from "ejs";
import { existsSync, promises, readdirSync } from "fs";
import path from "path";
import type { Module, Package, Script, Selection, TemplateData } from "./types.js";
import { getStaticFilePath } from "./templates";

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

function isMissingFile(cause: unknown): boolean {
  return cause instanceof Error && "code" in cause && cause.code === "ENOENT";
}

export async function updatePackageJson(
  destDir: string,
  packages: Package[],
  templateData: TemplateData,
) {
  for (const pkg of packages) {
    const renderedPackage = ejs.render(pkg.package, templateData);
    const packageJsonPath = path.join(destDir, pkg.module, "package.json");
    let packageJsonContent: string;

    try {
      packageJsonContent = await promises.readFile(packageJsonPath, "utf8");
    } catch (err: unknown) {
      if (isMissingFile(err)) {
        continue;
      }
      throw err;
    }

    const packageJson = JSON.parse(packageJsonContent);

    const dependencyKey = pkg.dev ? "devDependencies" : "dependencies";

    if (!packageJson[dependencyKey]) {
      packageJson[dependencyKey] = {};
    }

    packageJson[dependencyKey][renderedPackage] = pkg.version;

    await promises.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2));
  }
}

export async function updateScripts(
  destDir: string,
  scripts: Script[],
  templateData: TemplateData,
) {
  for (const script of scripts) {
    const renderedScript = ejs.render(script.script, templateData);

    const packageJsonPath = path.join(destDir, script.module, "package.json");

    let packageJsonContent: string;

    try {
      packageJsonContent = await promises.readFile(packageJsonPath, "utf8");
    } catch (err: unknown) {
      if (isMissingFile(err)) {
        continue;
      }
      throw err;
    }

    const packageJson = JSON.parse(packageJsonContent);

    if (!packageJson.scripts) {
      packageJson.scripts = {};
    }

    packageJson.scripts[script.name] = renderedScript;

    await promises.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2));
  }
}

export async function renderTemplatesToDisk(
  basePackages: Module[],
  destDir: string,
  templateData: TemplateData,
  selection: Selection,
) {
  await promises.mkdir(destDir, { recursive: true });

  await basePackages.reduce(async (prev, pkg) => {
    await prev;

    // `when` decides which template owns a file for these options; templates
    // that don't apply are skipped rather than overwritten by a later one.
    const applicable = pkg.templates.filter((template) => template.when?.(selection) ?? true);

    await applicable.reduce(async (prev, template) => {
      await prev;

      const destPath = path.join(destDir, template.filename);
      await promises.mkdir(path.dirname(destPath), { recursive: true });

      const output = await ejs.render(template.template, templateData);

      await promises.writeFile(destPath, output, "utf8");
    }, Promise.resolve());

    if (pkg.staticFiles) {
      await pkg.staticFiles.reduce(async (prev, staticFile) => {
        await prev;

        const destPath = path.join(destDir, staticFile.filename);
        const destDirPath = path.dirname(destPath);

        await promises.mkdir(destDirPath, { recursive: true });

        await promises.copyFile(getStaticFilePath(staticFile.src), destPath);
      }, Promise.resolve());
    }
  }, Promise.resolve());
}

const DEP_FIELDS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];

function sortByKey<T>(obj: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.keys(obj)
      .sort()
      .map((key) => [key, obj[key]]),
  );
}

// Alphabetize scripts and dependency fields in every scaffolded package.json.
// Module injection appends deps/scripts to the end, so without this they land
// out of order.
export async function sortPackageJsons(destDir: string) {
  const nested = await Promise.all(
    ["apps", "packages"].map(async (base) => {
      const dir = path.join(destDir, base);
      try {
        const entries = await promises.readdir(dir, { withFileTypes: true });
        return entries
          .filter((entry) => entry.isDirectory())
          .map((entry) => path.join(dir, entry.name, "package.json"));
      } catch {
        return [];
      }
    }),
  );
  const files = [path.join(destDir, "package.json")].concat(...nested);

  await Promise.all(
    files.map(async (file) => {
      if (!existsSync(file)) return;
      const pkg = JSON.parse(await promises.readFile(file, "utf8"));
      if (pkg.scripts) pkg.scripts = sortByKey(pkg.scripts);
      DEP_FIELDS.forEach((field) => {
        if (pkg[field]) pkg[field] = sortByKey(pkg[field]);
      });
      await promises.writeFile(file, JSON.stringify(pkg, null, 2) + "\n");
    }),
  );
}

export function validateFlagValue(
  flag: string,
  value: string,
  allowed: readonly string[],
): ValidationResult {
  if (allowed.includes(value)) {
    return { valid: true };
  }

  return {
    valid: false,
    error: `Invalid value "${value}" for ${flag}. Valid choices: ${allowed.join(", ")}.`,
  };
}

export function validateExtrasCombo(extras: readonly string[], linter: string): ValidationResult {
  if (extras.includes("anti-slop") && linter !== "oxc") {
    return {
      valid: false,
      error:
        "--extras anti-slop needs --linter oxc.\n" +
        "anti-slop is a set of oxlint rules, and the eslint option installs neither oxlint\n" +
        "nor a config to register them in. Add --linter oxc, or drop the extra.",
    };
  }

  return { valid: true };
}

export function validateStylingCombo(shadcn: boolean, stylex: boolean): ValidationResult {
  if (shadcn && stylex) {
    return {
      valid: false,
      error:
        "--shadcn cannot be combined with --stylex.\n" +
        "shadcn/ui components are written in Tailwind utility classes, which StyleX does\n" +
        "not compile. Pick one styling system: drop --stylex for shadcn/ui, or drop\n" +
        "--shadcn for StyleX.",
    };
  }

  return { valid: true };
}

export function validateDeploymentCombo(deployment: string, nest: string): ValidationResult {
  if (deployment === "spa" && nest === "di-only") {
    return {
      valid: false,
      error:
        "--deployment spa cannot be combined with --nest di-only.\n" +
        "SPA mode statically exports Next.js (output: 'export'), which cannot include the\n" +
        "API route handlers that di-only mode depends on. Pick one: --nest on to get SPA\n" +
        "mode with NestJS controllers, or drop --deployment spa.",
    };
  }

  if (deployment === "spa" && nest === "off") {
    return {
      valid: false,
      error:
        "--deployment spa cannot be combined with --nest off.\n" +
        "SPA mode statically exports Next.js and hands the output to NestJS to serve, so\n" +
        "there is nothing left to serve it. Pick one: --nest on, or drop --deployment spa.",
    };
  }

  return { valid: true };
}

export function validateFrontendCombo(
  frontend: string,
  deployment: string,
  nest: string,
  stylex: boolean,
): ValidationResult {
  if (frontend !== "vite") {
    return { valid: true };
  }

  if (nest !== "on") {
    return {
      valid: false,
      error:
        `--frontend vite cannot be combined with --nest ${nest}.\n` +
        "Vite builds a client-only app, so NestJS has to serve it and the API.\n" +
        "Pick one: --nest on, or --frontend next.",
    };
  }

  if (deployment !== "spa") {
    return {
      valid: false,
      error:
        `--frontend vite cannot be combined with --deployment ${deployment}.\n` +
        "Vite builds a client-only app that NestJS serves, which is --deployment spa.\n" +
        "Pick one: drop --deployment, or --frontend next.",
    };
  }

  if (stylex) {
    return {
      valid: false,
      error:
        "--frontend vite cannot be combined with --stylex.\n" +
        "The StyleX build is only wired up for Next.js. Pick one: drop --stylex for\n" +
        "Tailwind, or --frontend next.",
    };
  }

  return { valid: true };
}

export function validateExampleCombo(todoExample: boolean, nest: string): ValidationResult {
  if (todoExample && nest === "off") {
    return {
      valid: false,
      error:
        "--include-example cannot be combined with --nest off.\n" +
        "The todo example is a Nest module: an @Injectable service plus either a controller\n" +
        "or a Next.js route handler that resolves it. Pick one: --nest on or --nest di-only,\n" +
        "or drop --include-example.",
    };
  }

  return { valid: true };
}

// Only an explicitly passed --testing is rejected: the interactive path skips
// the prompt when nest is off, and the flag default would otherwise condemn
// every plain --nest off run.
export function validateTestingCombo(testingExplicit: boolean, nest: string): ValidationResult {
  if (testingExplicit && nest === "off") {
    return {
      valid: false,
      error:
        "--testing cannot be combined with --nest off.\n" +
        "Every testing config, script and dev dependency lands in apps/api, which --nest off\n" +
        "never scaffolds, so the choice would be silently ignored. Drop --testing, or pick\n" +
        "--nest on or --nest di-only to get a test setup.",
    };
  }

  return { valid: true };
}

const TOOL_HINTS = {
  pnpm: "Install it with `npm install -g pnpm`, or run `corepack enable`.",
  git: "Install it from https://git-scm.com/downloads, or pass --no-git.",
} satisfies Record<string, string>;

// Only the tools this run will actually shell out to: --no-install never
// invokes pnpm and --no-git never invokes git, so requiring them there would
// reject a scaffold that was going to succeed.
export async function checkRequiredTools(
  needs: { install: boolean; git: boolean },
  hasCommand: (command: string) => Promise<boolean>,
): Promise<ValidationResult> {
  const required = [
    ...(needs.install ? (["pnpm"] as const) : []),
    ...(needs.git ? (["git"] as const) : []),
  ];

  const missing = (
    await Promise.all(required.map(async (tool) => ((await hasCommand(tool)) ? null : tool)))
  ).filter((tool) => tool !== null);

  if (missing.length === 0) return { valid: true };

  return {
    valid: false,
    error: missing.map((tool) => `${tool} was not found on PATH. ${TOOL_HINTS[tool]}`).join("\n"),
  };
}

export function validateNodeVersion(current: string, requirement: string): ValidationResult {
  const parse = (value: string) => (value.match(/\d+/g) ?? []).slice(0, 3).map(Number);
  const [major = 0, minor = 0, patch = 0] = parse(current);
  const [minMajor = 0, minMinor = 0, minPatch = 0] = parse(requirement);

  const satisfied =
    major !== minMajor
      ? major > minMajor
      : minor !== minMinor
        ? minor > minMinor
        : patch >= minPatch;

  if (satisfied) return { valid: true };

  return {
    valid: false,
    error: `Node ${requirement} is required, but this is ${current}.\nUpgrade Node, or switch versions with a manager such as nvm or fnm.`,
  };
}

// The project name becomes the npm scope for every workspace package
// (@name/db, @name/auth, @name/ui), so anything npm rejects breaks pnpm install.
// Whatever is typed gets bent into that shape rather than refused.
// Accented letters are transliterated (é -> e) instead of dropped.
export function normalizeProjectName(projectName: string): string {
  return projectName
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\-._~]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-._]+/, "")
    .replace(/-+$/, "")
    .slice(0, 214);
}

// "." scaffolds into the current directory, which then names the project.
export function projectTarget(projectName: string) {
  if ([".", "./"].includes(projectName.trim())) {
    return { name: normalizeProjectName(path.basename(process.cwd())), dir: "." };
  }
  const name = normalizeProjectName(projectName);
  return { name, dir: name };
}

export function validateProjectName(projectName: string): ValidationResult {
  if (!projectName) {
    return { valid: false, error: "Project name is required" };
  }

  const { name, dir } = projectTarget(projectName);

  if (!name) {
    return {
      valid: false,
      error: `"${projectName}" has nothing left after normalizing. Include a letter or a digit.`,
    };
  }

  if (dir === ".") {
    return readdirSync(process.cwd()).length === 0
      ? { valid: true }
      : { valid: false, error: "The current directory is not empty" };
  }

  if (existsSync(path.resolve(process.cwd(), dir))) {
    return { valid: false, error: `Directory "${dir}" already exists` };
  }

  return { valid: true };
}

#!/usr/bin/env node
import { intro } from "@clack/prompts";
import chalk from "chalk";
import pkg from "../package.json" with { type: "json" };
import { Command } from "commander";
import * as p from "@clack/prompts";
import {
  selectModules,
  type Extra,
  type Frontend,
  type ModuleSelection,
  type Nest,
} from "./templates";
import { hasCommand, initGit, pnpmFormat, pnpmInstall, scaffold } from "./tasks.js";
import { reportRun } from "./telemetry.js";
import {
  checkRequiredTools,
  projectTarget,
  validateDeploymentCombo,
  validateExampleCombo,
  validateExtrasCombo,
  validateFrontendCombo,
  validateStylingCombo,
  validateTestingCombo,
  validateFlagValue,
  validateNodeVersion,
  validateProjectName,
} from "./utils.js";

const TESTING_CHOICES = ["jest", "vitest"] as const;
const DATABASE_CHOICES = ["sqlite", "postgres"] as const;
const LINTER_CHOICES = ["eslint", "oxc"] as const;
const DEPLOYMENT_CHOICES = ["none", "standalone", "spa"] as const;
const NEST_CHOICES = ["on", "off", "di-only"] as const satisfies readonly Nest[];
const EXTRAS_CHOICES = ["anti-slop"] as const satisfies readonly Extra[];
const FRONTEND_CHOICES = ["next", "vite"] as const satisfies readonly Frontend[];

type Testing = (typeof TESTING_CHOICES)[number];
type Database = (typeof DATABASE_CHOICES)[number];
type Linter = (typeof LINTER_CHOICES)[number];
type Deployment = (typeof DEPLOYMENT_CHOICES)[number];

type Answers = {
  name?: string;
  shadcn?: boolean;
  stylex?: boolean;
  testing?: Testing;
  database?: Database;
  linter?: Linter;
  deployment?: Deployment;
  nest?: Nest;
  frontend?: Frontend;
  todoExample?: boolean;
  extras?: Extra[];
};

type Options = {
  name?: string;
  install: boolean;
  git: boolean;
  nonInteractive: boolean;
  shadcn: boolean;
  stylex: boolean;
  testing: Testing;
  database: Database;
  linter: Linter;
  deployment: Deployment;
  nest: Nest;
  frontend: Frontend;
  includeExample: boolean;
  extras: readonly Extra[];
  explicitFlags: readonly string[];
};

class TaskBuilder {
  tasks: p.Task[] = [];

  add(task: p.Task) {
    this.tasks.push(task);
  }
}

export async function doInit(options: Options) {
  const groupOpts = {
    ...(!options.name && {
      name: () =>
        p.text({
          message: "What is your project name?",
          placeholder: "my-newt-app",
          validate: (value) => validateProjectName(value).error,
        }),
    }),
    ...(!options.nonInteractive && {
      nest: () =>
        p.select<Nest>({
          message: "NestJS?",
          options: [
            { value: "on", label: "On", hint: "apps/api on port 3001" },
            {
              value: "di-only",
              label: "DI only",
              hint: "no HTTP server; Next.js route handlers inject its services",
            },
            { value: "off", label: "Off", hint: "no apps/api; Next.js owns the backend" },
          ],
          initialValue: "on",
        }),
      // Vite has no server of its own, so it needs a Nest that can serve it.
      frontend: ({ results }) =>
        results.nest === "on"
          ? p.select<Frontend>({
              message: "Frontend?",
              options: [
                { value: "next", label: "Next.js" },
                { value: "vite", label: "Vite", hint: "single-page app served by NestJS" },
              ],
              initialValue: "next",
            })
          : undefined,
      shadcn: () =>
        p.confirm({
          message: "Use shadcn/ui?",
          initialValue: true,
        }),
      stylex: ({ results }) =>
        results.shadcn || results.frontend === "vite"
          ? undefined
          : p.confirm({
              message: "Use StyleX instead of Tailwind?",
              initialValue: false,
            }),
      // Every testing config, script and dev dependency lands in apps/api,
      // which `off` never scaffolds.
      testing: ({ results }) =>
        results.nest === "off"
          ? undefined
          : p.select<Testing>({
              message: "Testing framework?",
              options: [
                { value: "jest", label: "Jest" },
                { value: "vitest", label: "Vitest" },
              ],
              initialValue: "jest",
            }),
      database: () =>
        p.select<Database>({
          message: "Database?",
          options: [
            { value: "sqlite", label: "SQLite" },
            { value: "postgres", label: "Postgres" },
          ],
          initialValue: "sqlite",
        }),
      linter: () =>
        p.select<Linter>({
          message: "Linter and formatter?",
          options: [
            { value: "oxc", label: "oxlint + oxfmt" },
            { value: "eslint", label: "ESLint + Prettier" },
          ],
          initialValue: "oxc",
        }),
      extras: ({ results }) =>
        results.linter === "oxc"
          ? p.multiselect<Extra>({
              message: "Extras?",
              options: [
                {
                  value: "anti-slop",
                  label: "anti-slop",
                  hint: "oxlint rules that reject low-evidence TypeScript",
                },
              ],
              required: false,
            })
          : undefined,
      // The example is a Nest module either way: a service behind a controller,
      // or behind a route handler that injects it.
      todoExample: ({ results }) =>
        results.nest === "off"
          ? undefined
          : p.confirm({
              message: "Include the todo example?",
              initialValue: true,
            }),
      deployment: ({ results }) =>
        results.frontend === "vite"
          ? undefined
          : p.select<Deployment>({
              message: "Deployment?",
              options: [
                { value: "none", label: "None", hint: "skip" },
                {
                  value: "standalone",
                  label: "Standalone + Dockerfile",
                  hint: "Dockerfiles + docker-compose.yml",
                },
                // SPA hands a static export to NestJS to serve, so it needs a Nest
                // with its own HTTP server: di-only has none, and off has no Nest
                ...(results.nest === "on"
                  ? [
                      {
                        value: "spa" as const,
                        label: "SPA Mode",
                        hint: "static export served by NestJS",
                      },
                    ]
                  : []),
              ],
              initialValue: "none",
            }),
    }),
  };

  try {
    // Before the prompts, and before anything is written: a missing tool used
    // to surface as a spawn error partway through, leaving a half-scaffolded
    // directory that the next run then refuses to overwrite.
    const preflight = [
      validateNodeVersion(process.version, pkg.engines.node),
      ...(options.name ? [validateProjectName(options.name)] : []),
      await checkRequiredTools({ install: options.install, git: options.git }, hasCommand),
    ].find((result) => !result.valid);

    if (preflight) {
      throw new Error(preflight.error);
    }

    // A piped stdin cannot answer the prompts: clack would read EOF and
    // cancel with exit 0, leaving no scaffold and no explanation. Fail with
    // the ways to skip the prompts instead.
    if (!options.nonInteractive && !process.stdin.isTTY) {
      throw new Error(
        "stdin is not a TTY, so the prompts cannot be answered.\n" +
          "Pass --yes to accept the defaults, or any config flag\n" +
          "(--testing, --database, --linter, --deployment, --nest, ...) to skip them.",
      );
    }

    const answers: Answers = await p.group(groupOpts, {
      onCancel: () => {
        console.log("Exiting.");
        process.exit(0);
      },
    });

    const useShadcn = options.nonInteractive ? options.shadcn : (answers.shadcn ?? true);
    const useStylex = options.nonInteractive ? options.stylex : (answers.stylex ?? false);
    const testing: Testing = options.nonInteractive ? options.testing : (answers.testing ?? "jest");
    const database: Database = options.nonInteractive
      ? options.database
      : (answers.database ?? "sqlite");
    const linter: Linter = options.nonInteractive ? options.linter : (answers.linter ?? "oxc");
    const frontend: Frontend = options.nonInteractive
      ? options.frontend
      : (answers.frontend ?? "next");
    // spa is the only way to deploy Vite, so it is implied unless overridden.
    const impliesSpa = frontend === "vite" && !options.explicitFlags.includes("--deployment");
    const deployment: Deployment = impliesSpa
      ? "spa"
      : options.nonInteractive
        ? options.deployment
        : (answers.deployment ?? "none");
    const nest: Nest = options.nonInteractive ? options.nest : (answers.nest ?? "on");
    const todoExample = options.nonInteractive
      ? options.includeExample
      : nest !== "off" && (answers.todoExample ?? true);
    const extras: readonly Extra[] = options.nonInteractive
      ? options.extras
      : (answers.extras ?? []);

    const stylingCombo = validateStylingCombo(useShadcn, useStylex);
    if (!stylingCombo.valid) {
      throw new Error(stylingCombo.error);
    }

    const frontendCombo = validateFrontendCombo(frontend, deployment, nest, useStylex);
    if (!frontendCombo.valid) {
      throw new Error(frontendCombo.error);
    }

    const deploymentCombo = validateDeploymentCombo(deployment, nest);
    if (!deploymentCombo.valid) {
      throw new Error(deploymentCombo.error);
    }

    const exampleCombo = validateExampleCombo(todoExample, nest);
    if (!exampleCombo.valid) {
      throw new Error(exampleCombo.error);
    }

    const testingCombo = validateTestingCombo(options.explicitFlags.includes("--testing"), nest);
    if (!testingCombo.valid) {
      throw new Error(testingCombo.error);
    }

    const extrasCombo = validateExtrasCombo(extras, linter);
    if (!extrasCombo.valid) {
      throw new Error(extrasCombo.error);
    }

    const selection: ModuleSelection = {
      frontend,
      deployment,
      nest,
      todoExample,
      shadcn: useShadcn,
      stylex: useStylex,
      database,
      linter,
      testing,
      extras,
    };

    const allModules = selectModules(selection);

    const rawName = answers.name ?? options.name ?? "";

    const nameCheck = validateProjectName(rawName);
    if (!nameCheck.valid) {
      throw new Error(nameCheck.error);
    }

    // Normalized here, not inside scaffold, so the directory, the package scope
    // and the "cd" line below can never disagree.
    const { name, dir } = projectTarget(rawName);

    const taskBuilder = new TaskBuilder();

    taskBuilder.add({
      title: "Scaffolding project",
      task: async () => {
        await scaffold(allModules, {
          name,
          dir,
          testing,
          database,
          deployment,
          linter,
          antiSlop: extras.includes("anti-slop"),
          selection,
        });
        return "Scaffolded.";
      },
    });

    if (options.install) {
      taskBuilder.add({
        title: "Installing with pnpm",
        task: async () => {
          await pnpmInstall(dir);
          return "Installed.";
        },
      });

      taskBuilder.add({
        title: "Formatting",
        task: async () => {
          await pnpmFormat(dir);
          return "Formatted.";
        },
      });
    }

    let committed = true;

    if (options.git) {
      taskBuilder.add({
        title: "Initializing git",
        task: async () => {
          committed = await initGit(dir);
          return committed ? "Initialized git." : "Initialized git, but could not commit.";
        },
      });
    }

    await p.tasks(taskBuilder.tasks);

    p.outro(`Done!`);

    if (dir !== "." && dir !== rawName) {
      console.log(`Note: the project directory is "${dir}", not "${rawName}".`);
      console.log();
    }

    console.log("Next steps:");
    console.log();
    if (dir !== ".") {
      console.log(chalk.blue(`  cd ${dir}`));
    }
    if (!options.install) {
      console.log(chalk.blue(`  pnpm install`));
      console.log(chalk.blue(`  pnpm format`));
    }
    if (!committed) {
      console.log(chalk.blue(`  git commit -m "Initial commit"`));
    }
    console.log(chalk.blue(`  pnpm dev`));
    console.log();

    await reportRun({
      mode: options.nonInteractive ? "flags" : "interactive",
      explicitFlags: options.explicitFlags,
      selection,
    });

    // A DNS lookup that never answers sits on the libuv threadpool, where
    // unref cannot reach it, so an unreachable endpoint would otherwise hold
    // the process open after the user already has their project.
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    process.exit(1);
  }
}

const program = new Command();

program
  .name("create-newt-app")
  .version(pkg.version)
  .description("Create a new newt-app monorepo")
  .argument("[name]")
  .option("-ni, --no-install", "Skip pnpm install", true)
  .option("-ng, --no-git", "Skip git initialization", true)
  .option("-y, --yes", "Skip prompts and use the defaults", false)
  .option("--shadcn", "Include shadcn/ui", false)
  .option("--stylex", "Use StyleX instead of Tailwind", false)
  .option("--testing <framework>", "Testing framework: vitest or jest", "jest")
  .option("--database <database>", "Database: sqlite or postgres", "sqlite")
  .option("--linter <linter>", "Linter: oxc or eslint", "oxc")
  .option("--deployment <strategy>", "Deployment: none, standalone, or spa", "none")
  .option("--nest <mode>", "NestJS: on, off, or di-only", "on")
  .option("--frontend <framework>", "Frontend: next, or vite (implies --deployment spa)", "next")
  .option("--include-example", "Include the todo example", false)
  .option("--extras <list>", "Extras, comma-separated: anti-slop", "")
  .action(
    async (
      name: string,
      options: {
        install: boolean;
        git: boolean;
        yes: boolean;
        shadcn: boolean;
        stylex: boolean;
        testing: string;
        database: string;
        linter: string;
        deployment: string;
        nest: string;
        frontend: string;
        includeExample: boolean;
        extras: string;
      },
      command: Command,
    ) => {
      intro(`Create a ${chalk.blue("newt")} app.`);

      // Any explicitly passed config flag skips the prompts.
      const CONFIG_FLAGS = {
        shadcn: "--shadcn",
        stylex: "--stylex",
        testing: "--testing",
        database: "--database",
        linter: "--linter",
        deployment: "--deployment",
        nest: "--nest",
        frontend: "--frontend",
        includeExample: "--include-example",
        extras: "--extras",
      } as const;

      const explicitFlags = Object.entries(CONFIG_FLAGS)
        .filter(([option]) => command.getOptionValueSource(option) === "cli")
        .map(([, flag]) => flag);

      const nonInteractive = options.yes || explicitFlags.length > 0;

      const extras = options.extras
        .split(",")
        .map((extra) => extra.trim())
        .filter(Boolean);

      // Reject typos instead of silently falling back to a default.
      const choices = [
        { flag: "--testing", value: options.testing, allowed: TESTING_CHOICES },
        {
          flag: "--database",
          value: options.database,
          allowed: DATABASE_CHOICES,
        },
        { flag: "--linter", value: options.linter, allowed: LINTER_CHOICES },
        {
          flag: "--deployment",
          value: options.deployment,
          allowed: DEPLOYMENT_CHOICES,
        },
        { flag: "--nest", value: options.nest, allowed: NEST_CHOICES },
        { flag: "--frontend", value: options.frontend, allowed: FRONTEND_CHOICES },
        ...extras.map((extra) => ({
          flag: "--extras",
          value: extra,
          allowed: EXTRAS_CHOICES,
        })),
      ];

      const invalid = choices
        .map(({ flag, value, allowed }) => validateFlagValue(flag, value, allowed))
        .find((result) => !result.valid);

      if (invalid) {
        console.error(`Error: ${invalid.error}`);
        process.exit(1);
      }

      // SAFETY: validateFlagValue above rejected any value outside these choice
      // lists and exited, so each string is a member of its union.
      await doInit({
        name,
        install: options.install,
        git: options.git,
        nonInteractive,
        shadcn: options.shadcn,
        stylex: options.stylex,
        testing: options.testing as Testing,
        database: options.database as Database,
        linter: options.linter as Linter,
        deployment: options.deployment as Deployment,
        nest: options.nest as Nest,
        frontend: options.frontend as Frontend,
        includeExample: options.includeExample,
        extras: extras as Extra[],
        explicitFlags,
      });
    },
  );

program.parse();

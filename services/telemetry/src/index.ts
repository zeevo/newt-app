// The endpoint cannot be authenticated: the CLI is public, so any shared secret
// is one `npm pack` away. Defence is cheap validation, a size cap, bounded
// cardinality per column, and a rate limiting rule in front of the Worker.

type Env = {
  DB: D1Database;
  RATE_LIMITER: { limit(o: { key: string }): Promise<{ success: boolean }> };
};

const MAX_BODY_BYTES = 4 * 1024;

// Closed sets: an open column that gets GROUP BY'd is unbounded storage for
// anyone who wants it. Cardinality is the abuse risk here, not volume.
const ENUMS = {
  platform: [
    "aix",
    "android",
    "cygwin",
    "darwin",
    "freebsd",
    "haiku",
    "linux",
    "netbsd",
    "openbsd",
    "sunos",
    "win32",
  ],
  mode: ["interactive", "flags"],
  testing: ["jest", "vitest"],
  database: ["sqlite", "postgres"],
  linter: ["eslint", "oxc"],
  deployment: ["none", "standalone", "spa"],
  nest: ["on", "off", "di-only"],
  ci: [
    "none",
    "unknown",
    "github-actions",
    "gitlab-ci",
    "circleci",
    "travis",
    "buildkite",
    "jenkins",
    "teamcity",
    "codebuild",
    "vercel",
    "netlify",
  ],
} as const;

const KNOWN_FLAGS = [
  "--shadcn",
  "--stylex",
  "--testing",
  "--database",
  "--linter",
  "--deployment",
  "--nest",
  "--include-example",
  "--extras",
  "--auth-plugins",
];

// The only two free-form fields; "other" keeps an unknown version countable.
function normalizeCliVersion(value: unknown): string {
  const text = String(value);
  return /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(text) ? text : "other";
}

function normalizeNodeMajor(value: unknown): string {
  const match = /^v(\d{1,3})$/.exec(String(value));
  if (!match) return "other";
  const major = Number(match[1]);
  return major >= 18 && major <= 40 ? `v${major}` : "other";
}

function normalizeExplicitFlags(value: unknown): string | null {
  if (value === "") return "";
  if (!KNOWN_FLAGS.includes(String(value).split(",")[0] ?? "")) return null;
  const parts = String(value).split(",");
  if (parts.length > KNOWN_FLAGS.length) return null;
  if (!parts.every((part) => KNOWN_FLAGS.includes(part))) return null;
  return [...new Set(parts)].sort().join(",");
}

function enumValue<K extends keyof typeof ENUMS>(key: K, value: unknown): string | null {
  const allowed: readonly string[] = ENUMS[key];
  return allowed.find((candidate) => candidate === value) ?? null;
}

// Not coerced: a wrong type must fail the row, not silently become false.
function bool(value: unknown): number | null {
  return value === true ? 1 : value === false ? 0 : null;
}

type Row = {
  ts: number;
  cli_version: string;
  node_major: string;
  platform: string;
  mode: string;
  ci: string;
  explicit_flags: string;
  shadcn: number;
  stylex: number;
  testing: string;
  database: string;
  linter: string;
  deployment: string;
  nest: string;
  todo_example: number;
  anti_slop: number;
  auth_organization: number;
  auth_admin: number;
};

function parse(body: unknown, now: number): Row | null {
  if (typeof body !== "object" || body === null) return null;
  // SAFETY: the check above rules out null and every primitive.
  const b = body as Record<string, unknown>;

  const row = {
    ts: now,
    cli_version: normalizeCliVersion(b.cliVersion),
    node_major: normalizeNodeMajor(b.nodeMajor),
    platform: enumValue("platform", b.platform),
    mode: enumValue("mode", b.mode),
    ci: enumValue("ci", b.ci),
    explicit_flags: normalizeExplicitFlags(b.explicitFlags),
    shadcn: bool(b.shadcn),
    // Absent from every CLI that predates --stylex, and each of those runs is
    // a non-StyleX one, so missing is a real false rather than a coerced one.
    stylex: b.stylex === undefined ? 0 : bool(b.stylex),
    testing: enumValue("testing", b.testing),
    database: enumValue("database", b.database),
    linter: enumValue("linter", b.linter),
    deployment: enumValue("deployment", b.deployment),
    nest: enumValue("nest", b.nest),
    todo_example: bool(b.todoExample),
    anti_slop: bool(b.antiSlop),
    // Absent from every CLI that predates --auth-plugins, like stylex above.
    auth_organization: b.authOrganization === undefined ? 0 : bool(b.authOrganization),
    auth_admin: b.authAdmin === undefined ? 0 : bool(b.authAdmin),
  };

  // SAFETY: every field is `T | null` and this returns null unless all are set.
  return Object.values(row).every((value) => value !== null) ? (row as Row) : null;
}

const INSERT = `INSERT INTO runs (
  ts, cli_version, node_major, platform, mode, ci, explicit_flags,
  shadcn, stylex, testing, database, linter, deployment, nest, todo_example, anti_slop,
  auth_organization, auth_admin
) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const { success } = await env.RATE_LIMITER.limit({ key: ip });
    if (!success) return new Response("Too Many Requests", { status: 429 });

    // Attacker controlled, so this is a cheap early reject, not the real check.
    const declared = Number(request.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      return new Response("Payload Too Large", { status: 413 });
    }

    let body: unknown;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
        return new Response("Payload Too Large", { status: 413 });
      }
      body = JSON.parse(raw);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    const row = parse(body, Math.floor(Date.now() / 1000));
    if (!row) return new Response("Bad Request", { status: 400 });

    // The client IP is visible here and deliberately never stored.
    try {
      await env.DB.prepare(INSERT)
        .bind(...Object.values(row))
        .run();
    } catch {
      return new Response("Internal Server Error", { status: 500 });
    }

    return new Response("ok");
  },
};

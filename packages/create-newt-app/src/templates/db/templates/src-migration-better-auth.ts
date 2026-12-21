export default {
  filename: "packages/db/src/migrations/0000_better_auth.ts",
  template: `<% const pg = database === 'postgres'; const timestamp = pg ? 'timestamptz' : 'date'; const bool = pg ? 'boolean' : 'integer'; const organization = authPlugins.includes('organization'); const admin = authPlugins.includes('admin'); -%>
import { Kysely<% if (pg) { %>, sql<% } %> } from "kysely";

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .createTable("user")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("name", "text", (c) => c.notNull())
    .addColumn("email", "text", (c) => c.notNull().unique())
    .addColumn("emailVerified", "<%= bool %>", (c) => c.notNull())
    .addColumn("image", "text")
    .addColumn("createdAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
    .addColumn("updatedAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
<% if (admin) { -%>
    .addColumn("role", "text")
    .addColumn("banned", "<%= bool %>")
    .addColumn("banReason", "text")
    .addColumn("banExpires", "<%= timestamp %>")
<% } -%>
    .execute();

  await db.schema
    .createTable("session")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("expiresAt", "<%= timestamp %>", (c) => c.notNull())
    .addColumn("token", "text", (c) => c.notNull().unique())
    .addColumn("createdAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
    .addColumn("updatedAt", "<%= timestamp %>", (c) => c.notNull())
    .addColumn("ipAddress", "text")
    .addColumn("userAgent", "text")
    .addColumn("userId", "text", (c) =>
      c.notNull().references("user.id").onDelete("cascade"),
    )
<% if (organization) { -%>
    .addColumn("activeOrganizationId", "text")
<% } -%>
<% if (admin) { -%>
    .addColumn("impersonatedBy", "text")
<% } -%>
    .execute();

  await db.schema
    .createTable("account")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("accountId", "text", (c) => c.notNull())
    .addColumn("providerId", "text", (c) => c.notNull())
    .addColumn("userId", "text", (c) =>
      c.notNull().references("user.id").onDelete("cascade"),
    )
    .addColumn("accessToken", "text")
    .addColumn("refreshToken", "text")
    .addColumn("idToken", "text")
    .addColumn("accessTokenExpiresAt", "<%= timestamp %>")
    .addColumn("refreshTokenExpiresAt", "<%= timestamp %>")
    .addColumn("scope", "text")
    .addColumn("password", "text")
    .addColumn("createdAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
    .addColumn("updatedAt", "<%= timestamp %>", (c) => c.notNull())
    .execute();

  await db.schema
    .createTable("verification")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("identifier", "text", (c) => c.notNull())
    .addColumn("value", "text", (c) => c.notNull())
    .addColumn("expiresAt", "<%= timestamp %>", (c) => c.notNull())
    .addColumn("createdAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
    .addColumn("updatedAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
    .execute();

<% if (organization) { -%>
  await db.schema
    .createTable("organization")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("name", "text", (c) => c.notNull())
    .addColumn("slug", "text", (c) => c.notNull().unique())
    .addColumn("logo", "text")
    .addColumn("createdAt", "<%= timestamp %>", (c) => c.notNull())
    .addColumn("metadata", "text")
    .execute();

  await db.schema
    .createTable("member")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("organizationId", "text", (c) =>
      c.notNull().references("organization.id").onDelete("cascade"),
    )
    .addColumn("userId", "text", (c) =>
      c.notNull().references("user.id").onDelete("cascade"),
    )
    .addColumn("role", "text", (c) => c.notNull())
    .addColumn("createdAt", "<%= timestamp %>", (c) => c.notNull())
    .execute();

  await db.schema
    .createTable("invitation")
    .addColumn("id", "text", (c) => c.notNull().primaryKey())
    .addColumn("organizationId", "text", (c) =>
      c.notNull().references("organization.id").onDelete("cascade"),
    )
    .addColumn("email", "text", (c) => c.notNull())
    .addColumn("role", "text")
    .addColumn("status", "text", (c) => c.notNull())
    .addColumn("expiresAt", "<%= timestamp %>", (c) => c.notNull())
    .addColumn("createdAt", "<%= timestamp %>", (c) => c<% if (pg) { %>.defaultTo(sql\`CURRENT_TIMESTAMP\`)<% } %>.notNull())
    .addColumn("inviterId", "text", (c) =>
      c.notNull().references("user.id").onDelete("cascade"),
    )
    .execute();

<% } -%>
  await db.schema
    .createIndex("session_userId_idx")
    .on("session")
    .column("userId")
    .execute();
  await db.schema
    .createIndex("account_userId_idx")
    .on("account")
    .column("userId")
    .execute();
  await db.schema
    .createIndex("verification_identifier_idx")
    .on("verification")
    .column("identifier")
    .execute();
<% if (organization) { -%>
  await db.schema
    .createIndex("member_organizationId_idx")
    .on("member")
    .column("organizationId")
    .execute();
  await db.schema
    .createIndex("member_userId_idx")
    .on("member")
    .column("userId")
    .execute();
  await db.schema
    .createIndex("invitation_organizationId_idx")
    .on("invitation")
    .column("organizationId")
    .execute();
  await db.schema
    .createIndex("invitation_email_idx")
    .on("invitation")
    .column("email")
    .execute();
<% } -%>
}

export async function down(db: Kysely<any>): Promise<void> {
<% if (organization) { -%>
  await db.schema.dropTable("invitation").execute();
  await db.schema.dropTable("member").execute();
  await db.schema.dropTable("organization").execute();
<% } -%>
  await db.schema.dropTable("verification").execute();
  await db.schema.dropTable("account").execute();
  await db.schema.dropTable("session").execute();
  await db.schema.dropTable("user").execute();
}`,
};

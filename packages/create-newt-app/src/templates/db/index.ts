import type { Module } from "../types";
import tsconfig from "./templates/tsconfig";
import srcSchema from "./templates/src-schema";
import srcMigrate from "./templates/src-migrate";
import srcMigrationBetterAuth from "./templates/src-migration-better-auth";
import scriptsNewMigration from "./templates/scripts-new-migration";
import packageJsonSqlite from "./templates/package-json-sqlite";
import packageJsonPostgres from "./templates/package-json-postgres";
import srcIndexSqlite from "./templates/src-index-sqlite";
import srcIndexPostgres from "./templates/src-index-postgres";

const shared = [
  tsconfig,
  srcSchema,
  srcMigrate,
  srcMigrationBetterAuth,
  scriptsNewMigration,
];

export const dbSqlite: Module = {
  templates: [...shared, packageJsonSqlite, srcIndexSqlite],
};

export const dbPostgres: Module = {
  templates: [...shared, packageJsonPostgres, srcIndexPostgres],
};

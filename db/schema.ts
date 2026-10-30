import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Per-identity documents with compare-and-swap revisions prevent lost edits.
export const healthState = sqliteTable("health_state", {
  userId: text("user_id").primaryKey(),
  stateJson: text("state_json").notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: text("updated_at").notNull(),
});

// Integration credentials are scoped to one user and stored only as SHA-256.
// One row per user means rotating a credential immediately invalidates the old one.
export const mcpTokens = sqliteTable("mcp_tokens", {
  userId: text("user_id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  scope: text("scope", { enum: ["read", "read_write"] }).notNull(),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull(),
});

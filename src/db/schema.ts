import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

/* ------------------------------------------------------------------ */
/* Organizations (multi-tenancy scope)                                 */
/* ------------------------------------------------------------------ */
export const organizations = sqliteTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ------------------------------------------------------------------ */
/* Users + roles (RBAC)                                                */
/* ------------------------------------------------------------------ */
export type Role = "admin" | "analyst" | "viewer";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  orgId: text("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // scrypt hash, format: salt:hash (hex)
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<Role>().notNull().default("viewer"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/* ------------------------------------------------------------------ */
/* Surveys + questions                                                 */
/* ------------------------------------------------------------------ */
export type SurveyType = "nps" | "csat" | "custom";
export type SurveyStatus = "draft" | "live" | "closed";

export const surveys = sqliteTable("surveys", {
  id: text("id").primaryKey(),
  orgId: text("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").$type<SurveyType>().notNull().default("nps"),
  status: text("status").$type<SurveyStatus>().notNull().default("draft"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export type QuestionType = "nps" | "csat" | "rating" | "text" | "choice";

export const questions = sqliteTable("questions", {
  id: text("id").primaryKey(),
  surveyId: text("survey_id")
    .notNull()
    .references(() => surveys.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  type: text("type").$type<QuestionType>().notNull(),
  // JSON array of options for "choice" questions
  optionsJson: text("options_json"),
  required: integer("required", { mode: "boolean" }).notNull().default(false),
  order: integer("order").notNull().default(0),
});

/* ------------------------------------------------------------------ */
/* Responses + answers                                                 */
/* ------------------------------------------------------------------ */
export type Sentiment = "positive" | "neutral" | "negative";
export type AnalysisSource = "none" | "rules" | "llm";

export type Segment = {
  plan?: string;
  region?: string;
  channel?: string;
};

export const responses = sqliteTable("responses", {
  id: text("id").primaryKey(),
  orgId: text("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  surveyId: text("survey_id")
    .notNull()
    .references(() => surveys.id, { onDelete: "cascade" }),
  submittedAt: integer("submitted_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  npsScore: integer("nps_score"),
  csatScore: integer("csat_score"),
  comment: text("comment"),
  sentiment: text("sentiment").$type<Sentiment>(),
  summary: text("summary"),
  segmentJson: text("segment_json", { mode: "json" }).$type<Segment>(),
  analysisSource: text("analysis_source")
    .$type<AnalysisSource>()
    .notNull()
    .default("none"),
});

export const answers = sqliteTable("answers", {
  id: text("id").primaryKey(),
  responseId: text("response_id")
    .notNull()
    .references(() => responses.id, { onDelete: "cascade" }),
  questionId: text("question_id")
    .notNull()
    .references(() => questions.id, { onDelete: "cascade" }),
  valueText: text("value_text"),
  valueNumber: real("value_number"),
});

/* ------------------------------------------------------------------ */
/* Themes (many-to-many with responses)                                */
/* ------------------------------------------------------------------ */
export const themes = sqliteTable("themes", {
  id: text("id").primaryKey(),
  orgId: text("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  color: text("color").notNull().default("#6366f1"),
  // keywords used by the rule-based fallback (comma separated)
  keywords: text("keywords"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export type ThemeSource = "ai" | "manual";

export const responseThemes = sqliteTable(
  "response_themes",
  {
    responseId: text("response_id")
      .notNull()
      .references(() => responses.id, { onDelete: "cascade" }),
    themeId: text("theme_id")
      .notNull()
      .references(() => themes.id, { onDelete: "cascade" }),
    source: text("source").$type<ThemeSource>().notNull().default("ai"),
    confidence: real("confidence"),
  },
  (t) => [primaryKey({ columns: [t.responseId, t.themeId] })],
);

/* ------------------------------------------------------------------ */
/* Inferred types                                                      */
/* ------------------------------------------------------------------ */
export type Organization = typeof organizations.$inferSelect;
export type User = typeof users.$inferSelect;
export type Survey = typeof surveys.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Response = typeof responses.$inferSelect;
export type Answer = typeof answers.$inferSelect;
export type Theme = typeof themes.$inferSelect;
export type ResponseTheme = typeof responseThemes.$inferSelect;

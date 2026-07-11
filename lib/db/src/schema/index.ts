import { pgTable, serial, text, integer, timestamp, varchar, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const analyses = pgTable("analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  subject: text("subject"),
  body: text("body").notNull(),
  sender: text("sender"),
  sentiment: varchar("sentiment", { length: 50 }).notNull(), // positive, neutral, negative
  confidence: integer("confidence").notNull(),
  urgency: varchar("urgency", { length: 50 }).notNull(), // low, medium, high
  indicators: jsonb("indicators").$type<string[]>().notNull(),
  suggestedAction: text("suggested_action").notNull(),
  shortReply: text("short_reply").notNull(),
  detailedReply: text("detailed_reply").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export type User = typeof users.$inferSelect;
type InsertUserSchema = typeof insertUserSchema & z.ZodTypeAny;
export type InsertUser = z.infer<InsertUserSchema>;

export const insertAnalysisSchema = createInsertSchema(analyses).omit({ id: true, createdAt: true });
export type Analysis = typeof analyses.$inferSelect;
type InsertAnalysisSchema = typeof insertAnalysisSchema & z.ZodTypeAny;
export type InsertAnalysis = z.infer<InsertAnalysisSchema>;
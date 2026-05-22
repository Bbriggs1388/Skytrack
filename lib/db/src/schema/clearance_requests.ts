import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const clearanceRequestsTable = pgTable("clearance_requests", {
  id: serial("id").primaryKey(),
  trackingId: text("tracking_id").notNull(),
  message: text("message").notNull(),
  priority: text("priority").notNull(), // normal | high_value | urgent
  adminReply: text("admin_reply"),
  feeEnabled: boolean("fee_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertClearanceRequestSchema = createInsertSchema(clearanceRequestsTable).omit({ id: true, createdAt: true, adminReply: true, feeEnabled: true });
export type InsertClearanceRequest = z.infer<typeof insertClearanceRequestSchema>;
export type ClearanceRequest = typeof clearanceRequestsTable.$inferSelect;

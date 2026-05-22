import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const shipmentsTable = pgTable("shipments", {
  id: serial("id").primaryKey(),
  trackingId: text("tracking_id").notNull().unique(),
  originAirport: text("origin_airport").notNull(),
  destinationAirport: text("destination_airport").notNull(),
  cargoType: text("cargo_type").notNull(), // gold | documents | cash | mixed
  shipmentValue: text("shipment_value"),
  departureTime: timestamp("departure_time", { withTimezone: true }).notNull(),
  estimatedDurationMinutes: integer("estimated_duration_minutes").notNull(),
  statusOverride: text("status_override"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertShipmentSchema = createInsertSchema(shipmentsTable).omit({ id: true, createdAt: true });
export type InsertShipment = z.infer<typeof insertShipmentSchema>;
export type Shipment = typeof shipmentsTable.$inferSelect;

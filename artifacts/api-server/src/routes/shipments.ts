import { Router } from "express";
import { db, shipmentsTable, auditLogsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateShipmentBody, UpdateShipmentBody, UpdateShipmentStatusBody, GetShipmentParams, UpdateShipmentParams, UpdateShipmentStatusParams } from "@workspace/api-zod";

const router = Router();

function computeProgress(departureTime: Date, estimatedDurationMinutes: number): number {
  const now = Date.now();
  const start = departureTime.getTime();
  const duration = estimatedDurationMinutes * 60 * 1000;
  if (now < start) return 0;
  const elapsed = now - start;
  const progress = (elapsed / duration) * 100;
  return Math.min(100, Math.max(0, Math.round(progress * 10) / 10));
}

function getSecurityStatus(progressPercent: number, statusOverride: string | null): string {
  if (statusOverride) return statusOverride;
  if (progressPercent === 0) return "Secure Loading & Verification";
  if (progressPercent < 25) return "Departed – Secured Cargo Hold";
  if (progressPercent < 60) return "En Route – Monitored Flight";
  if (progressPercent < 85) return "International Airspace Transit";
  if (progressPercent < 100) return "Approaching Destination Security Zone";
  return "Delivered – Handed to Secure Receiving Unit";
}

function withProgress(shipment: typeof shipmentsTable.$inferSelect) {
  const progressPercent = computeProgress(shipment.departureTime, shipment.estimatedDurationMinutes);
  const securityStatus = getSecurityStatus(progressPercent, shipment.statusOverride);
  const estimatedArrival = new Date(shipment.departureTime.getTime() + shipment.estimatedDurationMinutes * 60 * 1000);
  return { ...shipment, progressPercent, securityStatus, estimatedArrival: estimatedArrival.toISOString() };
}

async function logAudit(entityType: string, entityId: string, action: string, details?: string) {
  await db.insert(auditLogsTable).values({ entityType, entityId, action, details: details ?? null });
}

router.get("/shipments", async (_req, res) => {
  const shipments = await db.select().from(shipmentsTable).orderBy(desc(shipmentsTable.createdAt));
  res.json(shipments);
});

router.post("/shipments", async (req, res) => {
  const parsed = CreateShipmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  const data = parsed.data;
  const [shipment] = await db.insert(shipmentsTable).values({
    trackingId: data.trackingId,
    originAirport: data.originAirport,
    destinationAirport: data.destinationAirport,
    cargoType: data.cargoType,
    shipmentValue: data.shipmentValue ?? null,
    departureTime: new Date(data.departureTime),
    estimatedDurationMinutes: data.estimatedDurationMinutes,
    statusOverride: null,
    notes: data.notes ?? null,
  }).returning();
  await logAudit("shipment", shipment.trackingId, "created", `Cargo: ${shipment.cargoType}`);
  res.status(201).json(shipment);
});

router.get("/shipments/active", async (_req, res) => {
  const shipments = await db.select().from(shipmentsTable).orderBy(desc(shipmentsTable.departureTime));
  const active = shipments
    .map(withProgress)
    .filter((s) => s.progressPercent < 100);
  res.json(active);
});

router.get("/shipments/stats", async (_req, res) => {
  const shipments = await db.select().from(shipmentsTable);
  const withProgressList = shipments.map(withProgress);
  const active = withProgressList.filter((s) => s.progressPercent < 100).length;
  const delivered = withProgressList.filter((s) => s.progressPercent >= 100).length;
  const byCargoType: Record<string, number> = {};
  for (const s of shipments) {
    byCargoType[s.cargoType] = (byCargoType[s.cargoType] ?? 0) + 1;
  }
  res.json({ total: shipments.length, active, delivered, byCargoType });
});

router.get("/shipments/:id", async (req, res) => {
  const paramsParsed = GetShipmentParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const shipments = await db.select().from(shipmentsTable).where(eq(shipmentsTable.trackingId, paramsParsed.data.id));
  if (shipments.length === 0) {
    res.status(404).json({ error: "Shipment not found" });
    return;
  }
  res.json(withProgress(shipments[0]));
});

router.patch("/shipments/:id", async (req, res) => {
  const paramsParsed = UpdateShipmentParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const bodyParsed = UpdateShipmentBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid request body", details: bodyParsed.error.issues });
    return;
  }
  const existing = await db.select().from(shipmentsTable).where(eq(shipmentsTable.trackingId, paramsParsed.data.id));
  if (existing.length === 0) {
    res.status(404).json({ error: "Shipment not found" });
    return;
  }
  const data = bodyParsed.data;
  const updateValues: Partial<typeof shipmentsTable.$inferInsert> = {};
  if (data.originAirport !== undefined) updateValues.originAirport = data.originAirport;
  if (data.destinationAirport !== undefined) updateValues.destinationAirport = data.destinationAirport;
  if (data.cargoType !== undefined) updateValues.cargoType = data.cargoType;
  if (data.shipmentValue !== undefined) updateValues.shipmentValue = data.shipmentValue;
  if (data.departureTime !== undefined) updateValues.departureTime = new Date(data.departureTime);
  if (data.estimatedDurationMinutes !== undefined) updateValues.estimatedDurationMinutes = data.estimatedDurationMinutes;
  if (data.notes !== undefined) updateValues.notes = data.notes;
  const [updated] = await db.update(shipmentsTable).set(updateValues).where(eq(shipmentsTable.trackingId, paramsParsed.data.id)).returning();
  await logAudit("shipment", updated.trackingId, "updated", JSON.stringify(data));
  res.json(updated);
});

router.patch("/shipments/:id/status", async (req, res) => {
  const paramsParsed = UpdateShipmentStatusParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const bodyParsed = UpdateShipmentStatusBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid request body", details: bodyParsed.error.issues });
    return;
  }
  const existing = await db.select().from(shipmentsTable).where(eq(shipmentsTable.trackingId, paramsParsed.data.id));
  if (existing.length === 0) {
    res.status(404).json({ error: "Shipment not found" });
    return;
  }
  const [updated] = await db.update(shipmentsTable)
    .set({ statusOverride: bodyParsed.data.statusOverride })
    .where(eq(shipmentsTable.trackingId, paramsParsed.data.id))
    .returning();
  await logAudit("shipment", updated.trackingId, "status_override", bodyParsed.data.statusOverride ?? "cleared override");
  res.json(updated);
});

export default router;

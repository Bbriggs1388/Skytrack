import { Router } from "express";
import { db, clearanceRequestsTable, auditLogsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { CreateClearanceRequestBody } from "@workspace/api-zod";
const router = Router();

router.post("/clearance-request", async (req, res) => {
  const parsed = CreateClearanceRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }
  const [record] = await db.insert(clearanceRequestsTable).values({
    trackingId: parsed.data.trackingId,
    message: parsed.data.message,
    priority: parsed.data.priority,
  }).returning();
  await db.insert(auditLogsTable).values({
    entityType: "clearance_request",
    entityId: parsed.data.trackingId,
    action: "submitted",
    details: `Priority: ${parsed.data.priority}`,
  });
  res.status(201).json(record);
});

router.get("/clearance-requests", async (_req, res) => {
  const records = await db.select().from(clearanceRequestsTable).orderBy(desc(clearanceRequestsTable.createdAt));
  res.json(records);
});

router.patch("/clearance-requests/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { adminReply, feeEnabled } = req.body as { adminReply?: string | null; feeEnabled?: boolean };
  const existing = await db.select().from(clearanceRequestsTable).where(eq(clearanceRequestsTable.id, id));
  if (existing.length === 0) {
    res.status(404).json({ error: "Clearance request not found" });
    return;
  }

  const updates: Partial<typeof clearanceRequestsTable.$inferInsert> = {};
  if (adminReply !== undefined) updates.adminReply = adminReply;
  if (feeEnabled !== undefined) updates.feeEnabled = feeEnabled;

  const [updated] = await db.update(clearanceRequestsTable)
    .set(updates)
    .where(eq(clearanceRequestsTable.id, id))
    .returning();

  if (parsed.data.adminReply !== undefined) {
    await db.insert(auditLogsTable).values({
      entityType: "clearance_request",
      entityId: updated.trackingId,
      action: "admin_reply",
      details: parsed.data.adminReply ?? "Reply cleared",
    });
  }
  if (parsed.data.feeEnabled !== undefined) {
    await db.insert(auditLogsTable).values({
      entityType: "clearance_request",
      entityId: updated.trackingId,
      action: parsed.data.feeEnabled ? "fee_enabled" : "fee_disabled",
      details: parsed.data.feeEnabled ? "Clearance fee of 1.1% activated on arrival" : "Clearance fee deactivated",
    });
  }

  res.json(updated);
});

export default router;

import { Router } from "express";
import { db, clearanceRequestsTable, auditLogsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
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

export default router;

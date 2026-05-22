import { Router, type IRouter } from "express";
import healthRouter from "./health";
import shipmentsRouter from "./shipments";
import clearanceRouter from "./clearance";
import auditRouter from "./audit";

const router: IRouter = Router();

router.use(healthRouter);
router.use(shipmentsRouter);
router.use(clearanceRouter);
router.use(auditRouter);

export default router;

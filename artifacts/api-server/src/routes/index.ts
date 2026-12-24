import { Router, type IRouter } from "express";
import healthRouter from "./health";
import aiAssistRouter from "./ai-assist";
import authRouter from "./auth";
import progressRouter from "./progress";

const router: IRouter = Router();

router.use(healthRouter);
router.use(aiAssistRouter);
router.use(authRouter);
router.use(progressRouter);

export default router;

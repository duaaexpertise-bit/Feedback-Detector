import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sentimentRouter from "./sentiment";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/sentiment", sentimentRouter);
router.use("/auth", authRouter);

export default router;

import { Router, type IRouter } from "express";
import healthRouter from "./health";
import messagesRouter from "./messages";
import leagueRouter from "./league";
import cricapiRouter from "./cricapi";
import authRouter from "./auth";
import userRouter from "./user";
import intelRouter from "./intel";
import backupRouter from "./backup";

const router: IRouter = Router();

router.use(healthRouter);
router.use(messagesRouter);
router.use(authRouter);
router.use(userRouter);
router.use(leagueRouter);
router.use(cricapiRouter);
router.use(intelRouter);
router.use(backupRouter);

export default router;

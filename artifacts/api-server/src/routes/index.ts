import { Router, type IRouter } from "express";
import healthRouter from "./health";
import messagesRouter from "./messages";
import leagueRouter from "./league";

const router: IRouter = Router();

router.use(healthRouter);
router.use(messagesRouter);
router.use(leagueRouter);

export default router;

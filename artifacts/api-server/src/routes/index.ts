import { Router, type IRouter } from "express";
import healthRouter from "./health";
import messagesRouter from "./messages";
import leagueRouter from "./league";
import cricapiRouter from "./cricapi";

const router: IRouter = Router();

router.use(healthRouter);
router.use(messagesRouter);
router.use(leagueRouter);
router.use(cricapiRouter);

export default router;

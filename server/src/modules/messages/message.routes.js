
import express from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { getMessages } from "./message.controller.js";

const router = express.Router();

router.get("/:userId", authenticate, getMessages);

export default router;

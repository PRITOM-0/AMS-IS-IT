import express from "express";
import {
  getItems,
  createItem,
  updateItem,
  deleteItem,
  bulkReleaseItems,
} from "../controllers/itemController.js";

const router = express.Router();

router.get("/", getItems);
router.post("/", createItem);
router.put("/:id", updateItem);
router.delete("/:id", deleteItem);
router.post("/bulk-release", bulkReleaseItems);

export default router;
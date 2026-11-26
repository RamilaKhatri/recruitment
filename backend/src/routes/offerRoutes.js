
import express from "express";

import {
  createOffer,
  getOfferById,
  getOffers,
  resendOffer,
  reviseOffer,
  sendOffer,
  updateDraftOffer,
  withdrawOffer
} from "../controllers/offerController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("HR_ADMIN"));

router.get("/", getOffers);
router.get("/:id", getOfferById);
router.post("/", createOffer);
router.put("/:id", updateDraftOffer);
router.patch("/:id/send", sendOffer);
router.patch("/:id/resend", resendOffer);
router.patch("/:id/revise", reviseOffer);
router.patch("/:id/withdraw", withdrawOffer);

export default router;

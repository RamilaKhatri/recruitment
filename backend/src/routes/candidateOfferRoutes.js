
import express from "express";

import {
  acceptOffer,
  getMyOfferById,
  getMyOffers,
  rejectOffer,
  respondToOffer
} from "../controllers/offerController.js";

import {
  protect,
  authorize
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("CANDIDATE"));

router.get("/my", getMyOffers);
router.get("/:id", getMyOfferById);
router.patch("/:id/respond", respondToOffer);
router.patch("/:id/accept", acceptOffer);
router.patch("/:id/reject", rejectOffer);

export default router;

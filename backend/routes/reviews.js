const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");

router.get("/due", reviewController.getDueReviews);
router.post("/", reviewController.submitReview);

module.exports = router;

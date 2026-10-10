const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authRequired } = require("../middleware/auth");

// Public Auth Endpoints
router.post("/register", userController.register);
router.post("/login", userController.login);

// Authenticated User Endpoints
router.get("/me", authRequired, userController.getMe);
router.put("/me", authRequired, userController.updateProfile);

// Public / ID Profile Lookup
router.get("/:userId", userController.getUserProfile);

module.exports = router;

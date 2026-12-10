const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const usersRoutes = require("./routes/users");
const bundlesRoutes = require("./routes/bundles");
const palacesRoutes = require("./routes/palaces");
const conceptsRoutes = require("./routes/concepts");
const reviewsRoutes = require("./routes/reviews");
const quizRoutes = require("./routes/quiz");
const modelsRoutes = require("./routes/models");
const decorationsRoutes = require("./routes/decorations");
const decorationsByIdRoutes = require("./routes/decorationsById");
const flashcardsRoutes = require("./routes/flashcards");
const studyRoutes = require("./routes/study");
const importRoutes = require("./routes/import");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets & 3D models directory
app.use(express.static(path.join(__dirname, "../frontend")));
app.use("/3d_models", express.static(path.join(__dirname, "../3d_models")));

// API Base Info
app.get("/api", (req, res) => {
  res.json({
    name: "MemoraXR API",
    version: "1.0.0 (Multimodal Bundles, Feynman, Knowledge Graph, OCR & Rankings)",
    status: "online"
  });
});

// Mount Routes
app.use("/api/users", usersRoutes);
app.use("/api/bundles", bundlesRoutes);
app.use("/api/palaces/:palaceId/decorations", decorationsRoutes);
app.use("/api/palaces", palacesRoutes);
app.use("/api/decorations", decorationsByIdRoutes);
app.use("/api/concepts", conceptsRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/flashcards", flashcardsRoutes);
app.use("/api/models", modelsRoutes);
app.use("/api/study", studyRoutes);
app.use("/api/import", importRoutes);

// Fallback to frontend index.html for client-side routing
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("[ServerError]", err);
  res.status(500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

// Start Server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 MemoraXR Server running at http://localhost:${PORT}`);
    console.log(`🌐 Frontend UI available at  http://localhost:${PORT}`);
    console.log(`📡 REST API available at     http://localhost:${PORT}/api`);
    console.log(`====================================================`);
  });
}

module.exports = app;

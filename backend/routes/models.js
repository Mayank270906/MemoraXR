const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { generate3DModel } = require("../services/modelGenService");

const imageMemUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

// Configure upload storage for custom user models
const uploadDir = path.join(__dirname, "../../3d_models/uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Mirror to frontend assets uploads dir so static serving works seamlessly in any setup
const frontendUploadDir = path.join(__dirname, "../../frontend/assets/models/uploads");
if (!fs.existsSync(frontendUploadDir)) {
  fs.mkdirSync(frontendUploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}_${cleanName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB limit
  fileFilter: (req, file, cb) => {
    if (file.originalname.match(/\.(glb|gltf)$/i)) {
      cb(null, true);
    } else {
      cb(new Error("Only .glb and .gltf files are allowed!"), false);
    }
  }
});

// GET /api/models - List all available GLB models grouped by category
router.get("/", (req, res) => {
  try {
    const modelsDir = path.join(__dirname, "../../3d_models");
    const categories = ["astronomy", "biology", "uploads"];
    const result = [];

    categories.forEach(cat => {
      const catPath = path.join(modelsDir, cat);
      if (fs.existsSync(catPath)) {
        const files = fs.readdirSync(catPath).filter(f => f.endsWith(".glb") || f.endsWith(".gltf"));
        files.forEach(file => {
          result.push({
            name: file.replace(/\.[^/.]+$/, "").replace(/_/g, " "),
            filename: file,
            category: cat,
            url: `assets/models/${cat}/${file}`,
            fullUrl: `/3d_models/${cat}/${file}`
          });
        });
      }
    });

    res.json({
      success: true,
      count: result.length,
      models: result
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/models/upload - Upload a custom 3D model
router.post("/upload", upload.single("model"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No model file uploaded" });
    }

    // Mirror to frontend uploads dir
    const srcPath = req.file.path;
    const destPath = path.join(frontendUploadDir, req.file.filename);
    fs.copyFileSync(srcPath, destPath);

    const modelInfo = {
      name: req.file.originalname.replace(/\.[^/.]+$/, "").replace(/_/g, " "),
      filename: req.file.filename,
      category: "uploads",
      url: `assets/models/uploads/${req.file.filename}`,
      fullUrl: `/3d_models/uploads/${req.file.filename}`
    };

    res.status(201).json({
      success: true,
      message: "3D Model uploaded successfully",
      model: modelInfo
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/models/generate - Text/Image to 3D GLB generator
router.post("/generate", imageMemUpload.single("image"), async (req, res) => {
  try {
    const prompt = (req.body.prompt || (req.file ? req.file.originalname : "") || "Study Artifact").trim();
    const model = await generate3DModel({
      prompt,
      imageBuffer: req.file ? req.file.buffer : null,
      imageMime: req.file ? req.file.mimetype : "image/png"
    });
    res.status(201).json({
      success: true,
      message: `Generated 3D model via ${model.engine}`,
      model
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;

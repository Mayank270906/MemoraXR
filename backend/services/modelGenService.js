/**
 * MemoraXR Real Text/Image-to-3D (.glb) Pipeline
 *
 * 1. Image-to-3D:
 *    - External Hugging Face Space (TripoSR / Hunyuan3D) if HF_3D_SPACE_URL is configured
 *    - Real Local Pixel-to-3D Relief Mesh Reconstruction (pngjs / jpeg-js -> vertex-colored glTF 2.0 .glb)
 * 2. Text-to-3D:
 *    - LLM-composed multi-part 3D geometry (when Gemini/Groq/Ollama is configured)
 *    - Local procedural preset geometry (when offline without AI keys)
 */

const fs = require("fs");
const path = require("path");
const { PNG } = require("pngjs");
const jpeg = require("jpeg-js");
const aiService = require("./aiService");

const UPLOADS_DIR = path.join(__dirname, "../../3d_models/uploads");
const FRONTEND_UPLOADS_DIR = path.join(__dirname, "../../frontend/assets/models/uploads");

function ensureDirs() {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  if (!fs.existsSync(FRONTEND_UPLOADS_DIR)) fs.mkdirSync(FRONTEND_UPLOADS_DIR, { recursive: true });
}

// ── Primitives ───────────────────────────────────────────────────────────────
function createBoxGeometry(w = 1, h = 1, d = 1) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const positions = [
    -hw, -hh, hd, hw, -hh, hd, hw, hh, hd, -hw, hh, hd,
    hw, -hh, -hd, -hw, -hh, -hd, -hw, hh, -hd, hw, hh, -hd,
    -hw, hh, hd, hw, hh, hd, hw, hh, -hd, -hw, hh, -hd,
    -hw, -hh, -hd, hw, -hh, -hd, hw, -hh, hd, -hw, -hh, hd,
    hw, -hh, hd, hw, -hh, -hd, hw, hh, -hd, hw, hh, hd,
    -hw, -hh, -hd, -hw, -hh, hd, -hw, hh, hd, -hw, hh, -hd
  ];
  const normals = [
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
    0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
    0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
    1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
    -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0
  ];
  const indices = [];
  for (let f = 0; f < 6; f++) {
    const o = f * 4;
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return { positions, normals, indices };
}

function createOctahedronGeometry(radius = 0.6) {
  const r = radius;
  const verts = [
    [0, r, 0], [r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r], [0, -r, 0]
  ];
  const faces = [
    [0, 2, 1], [0, 1, 4], [0, 4, 3], [0, 3, 2],
    [5, 1, 2], [5, 4, 1], [5, 3, 4], [5, 2, 3]
  ];
  const positions = [], normals = [], indices = [];
  faces.forEach((face, idx) => {
    const a = verts[face[0]], b = verts[face[1]], c = verts[face[2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    positions.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) normals.push(nx / len, ny / len, nz / len);
    indices.push(idx * 3, idx * 3 + 1, idx * 3 + 2);
  });
  return { positions, normals, indices };
}

function createSphereGeometry(radius = 0.45, latBands = 14, longBands = 18) {
  const positions = [], normals = [], indices = [];
  for (let lat = 0; lat <= latBands; lat++) {
    const theta = (lat * Math.PI) / latBands;
    const sinTheta = Math.sin(theta), cosTheta = Math.cos(theta);
    for (let lon = 0; lon <= longBands; lon++) {
      const phi = (lon * 2 * Math.PI) / longBands;
      const x = Math.cos(phi) * sinTheta, y = cosTheta, z = Math.sin(phi) * sinTheta;
      normals.push(x, y, z);
      positions.push(radius * x, radius * y, radius * z);
    }
  }
  for (let lat = 0; lat < latBands; lat++) {
    for (let lon = 0; lon < longBands; lon++) {
      const first = lat * (longBands + 1) + lon;
      const second = first + longBands + 1;
      indices.push(first, second, first + 1, second, second + 1, first + 1);
    }
  }
  return { positions, normals, indices };
}

function createTorusGeometry(majorR = 0.75, minorR = 0.06, radialSegs = 28, tubularSegs = 10) {
  const positions = [], normals = [], indices = [];
  for (let j = 0; j <= radialSegs; j++) {
    const u = (j / radialSegs) * Math.PI * 2;
    const cu = Math.cos(u), su = Math.sin(u);
    for (let i = 0; i <= tubularSegs; i++) {
      const v = (i / tubularSegs) * Math.PI * 2;
      const cv = Math.cos(v), sv = Math.sin(v);
      positions.push((majorR + minorR * cv) * cu, minorR * sv, (majorR + minorR * cv) * su);
      normals.push(cv * cu, sv, cv * su);
    }
  }
  for (let j = 0; j < radialSegs; j++) {
    for (let i = 0; i < tubularSegs; i++) {
      const a = j * (tubularSegs + 1) + i;
      const b = (j + 1) * (tubularSegs + 1) + i;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { positions, normals, indices };
}

function createCylinderGeometry(radiusTop = 0.25, radiusBottom = 0.25, height = 1.0, segs = 20) {
  const positions = [], normals = [], indices = [];
  const halfH = height / 2;

  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * Math.PI * 2;
    const cu = Math.cos(u), su = Math.sin(u);
    positions.push(radiusTop * cu, halfH, radiusTop * su);
    normals.push(cu, 0, su);
    positions.push(radiusBottom * cu, -halfH, radiusBottom * su);
    normals.push(cu, 0, su);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  // Bottom cap
  const botCenterIdx = positions.length / 3;
  positions.push(0, -halfH, 0);
  normals.push(0, -1, 0);
  const botRingStart = positions.length / 3;
  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * Math.PI * 2;
    positions.push(radiusBottom * Math.cos(u), -halfH, radiusBottom * Math.sin(u));
    normals.push(0, -1, 0);
  }
  for (let i = 0; i < segs; i++) {
    indices.push(botCenterIdx, botRingStart + i + 1, botRingStart + i);
  }

  // Top cap (if radiusTop > 0)
  if (radiusTop > 0.001) {
    const topCenterIdx = positions.length / 3;
    positions.push(0, halfH, 0);
    normals.push(0, 1, 0);
    const topRingStart = positions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const u = (i / segs) * Math.PI * 2;
      positions.push(radiusTop * Math.cos(u), halfH, radiusTop * Math.sin(u));
      normals.push(0, 1, 0);
    }
    for (let i = 0; i < segs; i++) {
      indices.push(topCenterIdx, topRingStart + i, topRingStart + i + 1);
    }
  }

  return { positions, normals, indices };
}

function createConeGeometry(radius = 0.4, height = 0.9, segs = 20) {
  return createCylinderGeometry(0.001, radius, height, segs);
}

// ── Real Image Pixel-to-3D Relief Mesh Reconstruction ────────────────────────
function decodeImagePixels(buffer, mimeType = "") {
  const isPng = buffer.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || mimeType.includes("png");
  if (isPng) {
    const png = PNG.sync.read(buffer);
    return { width: png.width, height: png.height, data: png.data };
  }
  const jpg = jpeg.decode(buffer, { useTArray: true });
  return { width: jpg.width, height: jpg.height, data: jpg.data };
}

function createImageReliefGeometry(imageBuffer, mimeType, gridSize = 26) {
  const decoded = decodeImagePixels(imageBuffer, mimeType);
  const { width, height, data } = decoded;
  const cols = Math.min(gridSize, Math.max(8, width));
  const rows = Math.min(gridSize, Math.max(8, height));

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const boardW = 1.4;
  const boardH = (1.4 * height) / Math.max(1, width);
  const depthScale = 0.28;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = Math.min(width - 1, Math.floor((c / (cols - 1)) * (width - 1)));
      const py = Math.min(height - 1, Math.floor((r / (rows - 1)) * (height - 1)));
      const idx = (py * width + px) * 4;
      const R = data[idx] / 255;
      const G = data[idx + 1] / 255;
      const B = data[idx + 2] / 255;
      const A = data[idx + 3] / 255;
      const lum = (0.299 * R + 0.587 * G + 0.114 * B) * A;

      const x = ((c / (cols - 1)) - 0.5) * boardW;
      const y = (0.5 - (r / (rows - 1))) * boardH + (boardH / 2) + 0.15;
      const z = lum * depthScale;

      positions.push(x, y, z);
      normals.push(0, 0, 1);
      colors.push(R, G, B);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      // Front face + back face so visible from any angle
      indices.push(a, d, b, b, d, e);
      indices.push(a, b, d, b, e, d);
    }
  }

  return { positions, normals, colors, indices };
}

// ── Binary glTF 2.0 (.glb) Packer (supports optional per-vertex COLOR_0) ─────
function packGlbFromParts(parts) {
  const chunks = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const materials = [];
  const nodes = [];

  function pushAligned(typedArray) {
    const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const pad = (4 - (raw.length % 4)) % 4;
    const padded = pad ? Buffer.concat([raw, Buffer.alloc(pad)]) : raw;
    const offset = byteOffset;
    chunks.push(padded);
    byteOffset += padded.length;
    return { offset, length: raw.length };
  }

  parts.forEach((part, idx) => {
    const posArr = new Float32Array(part.geometry.positions);
    const normArr = new Float32Array(part.geometry.normals);
    const idxArr = new Uint16Array(part.geometry.indices);

    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < posArr.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (posArr[i + k] < min[k]) min[k] = posArr[i + k];
        if (posArr[i + k] > max[k]) max[k] = posArr[i + k];
      }
    }

    const posView = pushAligned(posArr);
    const normView = pushAligned(normArr);

    const posBvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: posView.offset, byteLength: posView.length, target: 34962 });
    const normBvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: normView.offset, byteLength: normView.length, target: 34962 });

    const posAccIdx = accessors.length;
    accessors.push({ bufferView: posBvIdx, componentType: 5126, count: posArr.length / 3, type: "VEC3", min, max });
    const normAccIdx = accessors.length;
    accessors.push({ bufferView: normBvIdx, componentType: 5126, count: normArr.length / 3, type: "VEC3" });

    const attributes = { POSITION: posAccIdx, NORMAL: normAccIdx };

    if (Array.isArray(part.geometry.colors) && part.geometry.colors.length === posArr.length) {
      const colArr = new Float32Array(part.geometry.colors);
      const colView = pushAligned(colArr);
      const colBvIdx = bufferViews.length;
      bufferViews.push({ buffer: 0, byteOffset: colView.offset, byteLength: colView.length, target: 34962 });
      const colAccIdx = accessors.length;
      accessors.push({ bufferView: colBvIdx, componentType: 5126, count: colArr.length / 3, type: "VEC3" });
      attributes.COLOR_0 = colAccIdx;
    }

    const idxView = pushAligned(idxArr);
    const idxBvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: idxView.offset, byteLength: idxView.length, target: 34963 });
    const idxAccIdx = accessors.length;
    accessors.push({ bufferView: idxBvIdx, componentType: 5123, count: idxArr.length, type: "SCALAR" });

    materials.push({
      name: `mat_${idx}`,
      doubleSided: Boolean(part.doubleSided),
      pbrMetallicRoughness: {
        baseColorFactor: part.color || [1.0, 1.0, 1.0, 1.0],
        metallicFactor: part.metallic ?? 0.2,
        roughnessFactor: part.roughness ?? 0.5
      }
    });

    meshes.push({
      name: `mesh_${idx}`,
      primitives: [{ attributes, indices: idxAccIdx, material: idx }]
    });

    const node = { name: `node_${idx}`, mesh: idx };
    if (part.translation) node.translation = part.translation;
    nodes.push(node);
  });

  const binBuffer = Buffer.concat(chunks);
  const gltf = {
    asset: { version: "2.0", generator: "MemoraXR Binary GLB Builder" },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials,
    buffers: [{ byteLength: binBuffer.length }],
    bufferViews,
    accessors
  };

  const jsonStr = JSON.stringify(gltf);
  const jsonPad = (4 - (Buffer.byteLength(jsonStr) % 4)) % 4;
  const jsonBuf = Buffer.concat([Buffer.from(jsonStr, "utf8"), Buffer.alloc(jsonPad, 0x20)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuffer.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4);

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuffer.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4);

  return Buffer.concat([header, jsonChunkHeader, jsonBuf, binChunkHeader, binBuffer]);
}

function buildProceduralPartsForPrompt(prompt) {
  const p = String(prompt || "").toLowerCase();
  if (/(atom|electron|planet|orbit|solar|ring|nucleus|saturn|physics)/.test(p)) {
    return [
      { geometry: createSphereGeometry(0.42), translation: [0, 0.8, 0], color: [0.92, 0.55, 0.2, 1], metallic: 0.3, roughness: 0.35 },
      { geometry: createTorusGeometry(0.85, 0.045), translation: [0, 0.8, 0], color: [0.25, 0.65, 0.9, 1], metallic: 0.4, roughness: 0.3 },
      { geometry: createSphereGeometry(0.12), translation: [0.85, 0.8, 0], color: [0.2, 0.85, 0.65, 1] },
      { geometry: createBoxGeometry(1.1, 0.14, 1.1), translation: [0, 0.07, 0], color: [0.28, 0.3, 0.35, 1] }
    ];
  }
  if (/(dna|helix|molecule|chem|bond|protein|cell|gene|bio|flask|lab)/.test(p)) {
    const parts = [
      { geometry: createCylinderGeometry(0.45, 0.5, 0.12), translation: [0, 0.06, 0], color: [0.25, 0.28, 0.32, 1] },
      { geometry: createCylinderGeometry(0.03, 0.03, 1.6), translation: [0, 0.9, 0], color: [0.55, 0.6, 0.68, 1] }
    ];
    for (let i = 0; i < 6; i++) {
      const y = 0.3 + i * 0.26;
      const angle = i * 0.8;
      const dx = Math.cos(angle) * 0.35, dz = Math.sin(angle) * 0.35;
      parts.push({ geometry: createSphereGeometry(0.13, 10, 12), translation: [dx, y, dz], color: [0.2, 0.72, 0.62, 1] });
      parts.push({ geometry: createSphereGeometry(0.13, 10, 12), translation: [-dx, y, -dz], color: [0.35, 0.52, 0.9, 1] });
    }
    return parts;
  }
  if (/(rocket|space|shuttle|cone|pyramid|crystal|gem|tower|monument|prism|diamond)/.test(p)) {
    return [
      { geometry: createCylinderGeometry(0.48, 0.55, 0.18), translation: [0, 0.09, 0], color: [0.28, 0.3, 0.36, 1] },
      { geometry: createCylinderGeometry(0.24, 0.28, 0.95), translation: [0, 0.65, 0], color: [0.85, 0.87, 0.9, 1], metallic: 0.35 },
      { geometry: createConeGeometry(0.26, 0.45), translation: [0, 1.35, 0], color: [0.82, 0.28, 0.24, 1], metallic: 0.3 }
    ];
  }
  if (/(book|stack|tree|graph|algorithm|data|node|memory)/.test(p)) {
    return [
      { geometry: createBoxGeometry(1.1, 0.18, 0.8), translation: [0, 0.15, 0], color: [0.24, 0.38, 0.58, 1] },
      { geometry: createBoxGeometry(0.95, 0.18, 0.72), translation: [0.05, 0.35, 0], color: [0.75, 0.42, 0.28, 1] },
      { geometry: createSphereGeometry(0.22), translation: [0, 0.75, 0], color: [0.85, 0.72, 0.32, 1] }
    ];
  }
  return [
    { geometry: createBoxGeometry(0.95, 0.35, 0.95), translation: [0, 0.175, 0], color: [0.26, 0.29, 0.34, 1] },
    { geometry: createOctahedronGeometry(0.45), translation: [0, 0.9, 0], color: [0.3, 0.62, 0.82, 1], metallic: 0.35, roughness: 0.3 },
    { geometry: createTorusGeometry(0.62, 0.035), translation: [0, 0.9, 0], color: [0.85, 0.65, 0.3, 1], metallic: 0.5, roughness: 0.25 }
  ];
}

async function tryLLMComposedParts(prompt) {
  const active = aiService.getActiveProviderName();
  if (active === "local-heuristic") return null;

  try {
    const result = await aiService.generate3DAssemblySpec(prompt);
    if (!Array.isArray(result) || result.length === 0) return null;
    return result.slice(0, 12).map(spec => {
      const shape = String(spec.shape || "box").toLowerCase();
      const s = Array.isArray(spec.size) ? spec.size.map(Number) : [0.5, 0.5, 0.5];
      let geometry;
      if (shape === "sphere") geometry = createSphereGeometry(Math.max(0.08, Math.min(1.5, s[0] || 0.35)));
      else if (shape === "torus") geometry = createTorusGeometry(Math.max(0.15, Math.min(1.5, s[0] || 0.6)), Math.max(0.02, Math.min(0.3, s[1] || 0.05)));
      else if (shape === "octahedron") geometry = createOctahedronGeometry(Math.max(0.1, Math.min(1.5, s[0] || 0.45)));
      else if (shape === "cylinder") geometry = createCylinderGeometry(Math.max(0.05, s[0] || 0.2), Math.max(0.05, s[0] || 0.2), Math.max(0.1, s[1] || 0.8));
      else if (shape === "cone") geometry = createConeGeometry(Math.max(0.08, s[0] || 0.35), Math.max(0.15, s[1] || 0.8));
      else geometry = createBoxGeometry(Math.max(0.1, Math.min(2, s[0] || 0.5)), Math.max(0.1, Math.min(2, s[1] || 0.5)), Math.max(0.1, Math.min(2, s[2] || 0.5)));

      const t = Array.isArray(spec.translation) && spec.translation.length === 3 ? spec.translation.map(Number) : [0, 0.5, 0];
      const c = Array.isArray(spec.color) && spec.color.length >= 3 ? [...spec.color.slice(0, 3).map(Number), 1] : [0.4, 0.65, 0.9, 1];
      return { geometry, translation: t, color: c };
    });
  } catch (err) {
    console.warn("[ModelGen] LLM 3D assembly failed:", err.message);
    return null;
  }
}

async function generate3DModel({ prompt = "Study Artifact", imageBuffer = null, imageMime = "image/png" }) {
  ensureDirs();
  const safeSlug = String(prompt || "model")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 32) || "artifact";

  // External Hugging Face Space / Proxy (when user configures HF_3D_SPACE_URL)
  if (process.env.HF_3D_SPACE_URL && imageBuffer) {
    try {
      const res = await fetch(process.env.HF_3D_SPACE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.HF_TOKEN ? { Authorization: `Bearer ${process.env.HF_TOKEN}` } : {})
        },
        body: JSON.stringify({
          prompt,
          imageBase64: imageBuffer.toString("base64"),
          mimeType: imageMime
        })
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 12 && buf.slice(0, 4).toString("ascii") === "glTF") {
          const filename = `${Date.now()}_${safeSlug}_hf3d.glb`;
          fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
          fs.writeFileSync(path.join(FRONTEND_UPLOADS_DIR, filename), buf);
          return {
            engine: "huggingface-3d-space",
            filename,
            name: prompt,
            url: `assets/models/uploads/${filename}`,
            fullUrl: `/3d_models/uploads/${filename}`
          };
        }
      }
    } catch (err) {
      console.warn("[ModelGen] HF 3D Space error, falling back to local pixel relief:", err.message);
    }
  }

  // Real Local Image-to-3D Relief Reconstruction from actual PNG/JPEG pixels
  if (imageBuffer) {
    const reliefGeom = createImageReliefGeometry(imageBuffer, imageMime, 26);
    const glbBuffer = packGlbFromParts([
      { geometry: reliefGeom, translation: [0, 0, 0], color: [1, 1, 1, 1], metallic: 0.05, roughness: 0.75, doubleSided: true },
      { geometry: createBoxGeometry(1.5, 0.14, 0.45), translation: [0, 0.07, 0.12], color: [0.22, 0.25, 0.3, 1] }
    ]);
    const filename = `${Date.now()}_${safeSlug}_relief.glb`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), glbBuffer);
    fs.writeFileSync(path.join(FRONTEND_UPLOADS_DIR, filename), glbBuffer);
    return {
      engine: "pixel-to-3d-relief",
      filename,
      name: `${prompt} (3D Relief)`,
      url: `assets/models/uploads/${filename}`,
      fullUrl: `/3d_models/uploads/${filename}`
    };
  }

  // Text-to-3D: LLM-composed assembly if connected, else honest procedural preset
  const llmParts = await tryLLMComposedParts(prompt);
  const parts = llmParts || buildProceduralPartsForPrompt(prompt);
  const engine = llmParts ? `llm-3d (${aiService.getActiveProviderName()})` : "procedural-preset";

  const glbBuffer = packGlbFromParts(parts);
  const filename = `${Date.now()}_${safeSlug}_proc.glb`;

  fs.writeFileSync(path.join(UPLOADS_DIR, filename), glbBuffer);
  fs.writeFileSync(path.join(FRONTEND_UPLOADS_DIR, filename), glbBuffer);

  return {
    engine,
    filename,
    name: `${prompt} (3D)`,
    url: `assets/models/uploads/${filename}`,
    fullUrl: `/3d_models/uploads/${filename}`
  };
}

module.exports = {
  generate3DModel,
  packGlbFromParts,
  createImageReliefGeometry
};

const http = require("http");
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");
const { PNG } = require("pngjs");
const app = require("../backend/server");
const mockStore = require("../backend/services/mockStore");

const PORT = 5101;
const server = http.createServer(app);

server.listen(PORT, async () => {
  const BASE = `http://localhost:${PORT}/api`;
  let createdBundleId = null;
  let clonedBundleId = null;
  let generatedGlbPath = null;

  async function req(urlPath, options = {}) {
    const isForm = options.body instanceof FormData;
    const headers = isForm ? { ...options.headers } : { "Content-Type": "application/json", ...options.headers };
    const res = await fetch(`${BASE}${urlPath}`, { headers, ...options });
    const data = await res.json();
    return { status: res.status, data };
  }

  try {
    console.log("==========================================");
    console.log("Running MemoraXR Revamp Integration Tests");
    console.log("==========================================");

    // 1. Global & Mine Bundles
    {
      const rGlobal = await req("/bundles?scope=global");
      assert.strictEqual(rGlobal.status, 200);
      assert(rGlobal.data.bundles.some(b => b.id === "bundle_cs_algorithms"));
      console.log("PASS 1: Global community bundles listed");
    }

    // 2. Create Bundle with Goal & Unlisted Link-Only Visibility
    let shareToken = "";
    {
      const r = await req("/bundles", {
        method: "POST",
        body: JSON.stringify({
          name: "Thermodynamics Mastery",
          goal: "Score 95% on Thermodynamics Exam",
          visibility: "unlisted",
          targetLevel: "intermediate",
          enable3D: true,
          description: "Entropy, Carnot cycle, and heat engines."
        })
      });
      assert.strictEqual(r.status, 201);
      assert.strictEqual(r.data.bundle.visibility, "unlisted");
      assert(r.data.bundle.shareToken);
      createdBundleId = r.data.bundle.id;
      shareToken = r.data.bundle.shareToken;
      console.log("PASS 2: Bundle created with Goal & Unlisted Share Token");
    }

    // 3. Access Unlisted Bundle via Share Token
    {
      const r = await req(`/bundles/shared/${shareToken}`);
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.bundle.id, createdBundleId);
      console.log("PASS 3: Link-Only Bundle accessible via share token");
    }

    // 4. Hierarchical Notes (Subject -> Unit -> Chapter -> Topic)
    let topicNodeId = "";
    let secondTopicId = "";
    {
      const nodesRes = await req(`/bundles/${createdBundleId}/nodes`);
      assert.strictEqual(nodesRes.status, 200);
      const subj = nodesRes.data.nodes[0];
      assert.strictEqual(subj.nodeType, "subject");

      const uRes = await req(`/bundles/${createdBundleId}/nodes`, {
        method: "POST",
        body: JSON.stringify({ parentId: subj.id, nodeType: "unit", title: "Unit 1: Laws of Thermodynamics" })
      });
      assert.strictEqual(uRes.status, 201);

      const cRes = await req(`/bundles/${createdBundleId}/nodes`, {
        method: "POST",
        body: JSON.stringify({ parentId: uRes.data.node.id, nodeType: "chapter", title: "Chapter 1: Entropy & Second Law" })
      });
      assert.strictEqual(cRes.status, 201);

      const tRes = await req(`/bundles/${createdBundleId}/nodes`, {
        method: "POST",
        body: JSON.stringify({
          parentId: cRes.data.node.id,
          nodeType: "topic",
          title: "Entropy & Reversible Processes",
          contentMarkdown: "# Entropy\n\n- **Entropy (S):** Measure of thermal energy dispersal per unit temperature (`dS = dQ_rev / T`).\n- **Second Law:** Total entropy of an isolated system never decreases during spontaneous processes."
        })
      });
      assert.strictEqual(tRes.status, 201);
      topicNodeId = tRes.data.node.id;

      const t2Res = await req(`/bundles/${createdBundleId}/nodes`, {
        method: "POST",
        body: JSON.stringify({
          parentId: cRes.data.node.id,
          nodeType: "topic",
          title: "Carnot Efficiency",
          contentMarkdown: "# Carnot Engine\n\n- **Carnot Efficiency:** Maximum theoretical thermal efficiency `eta = 1 - Tc/Th`."
        })
      });
      secondTopicId = t2Res.data.node.id;
      console.log("PASS 4: Subject -> Unit -> Chapter -> Topic hierarchy created");
    }

    // 5. Knowledge Graph & Edge Creation
    {
      const edgeRes = await req(`/bundles/${createdBundleId}/graph/edges`, {
        method: "POST",
        body: JSON.stringify({
          sourceNodeId: topicNodeId,
          targetNodeId: secondTopicId,
          relation: "prerequisite",
          label: "bounds Carnot efficiency"
        })
      });
      assert.strictEqual(edgeRes.status, 201);

      const graphRes = await req(`/bundles/${createdBundleId}/graph`);
      assert.strictEqual(graphRes.status, 200);
      assert(graphRes.data.nodes.length >= 5);
      assert(graphRes.data.semanticEdges.length >= 1);
      console.log("PASS 5: Knowledge Graph nodes & semantic edges verified");
    }

    // 6. Multi-Format Importer: Google Keep JSON + Notion ZIP
    {
      const keepJson = JSON.stringify({
        title: "First Law Checklist",
        textContent: "Energy is conserved: dU = Q - W.",
        listContent: [{ text: "Isochoric: W = 0", isChecked: true }],
        labels: [{ name: "Physics" }]
      });
      const fd = new FormData();
      fd.append("file", new Blob([keepJson], { type: "application/json" }), "first_law.json");
      fd.append("bundleId", createdBundleId);
      const rKeep = await req("/import", { method: "POST", body: fd });
      assert.strictEqual(rKeep.status, 201);
      assert.strictEqual(rKeep.data.sourceFormat, "google_keep");
      assert.strictEqual(rKeep.data.createdNodesCount, 1);

      const zip = new JSZip();
      zip.file("Heat_Engines 0123456789abcdef0123456789abcdef/Otto_Cycle 0123456789abcdef0123456789abcdef.md", "# Otto Cycle\nFour-stroke spark ignition cycle.");
      const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
      const fdZip = new FormData();
      fdZip.append("file", new Blob([zipBuf], { type: "application/zip" }), "notion_export.zip");
      fdZip.append("bundleId", createdBundleId);
      const rNotion = await req("/import", { method: "POST", body: fdZip });
      assert.strictEqual(rNotion.status, 201);
      assert.strictEqual(rNotion.data.sourceFormat, "notion_zip");
      assert(rNotion.data.createdNodes.some(n => n.title === "Otto_Cycle"));
      console.log("PASS 6: Google Keep JSON & Notion ZIP import verified");
    }

    // 7. Auto Flashcards, Auto Practice Test & Explain-at-Level
    {
      const rExp = await req("/study/explain", {
        method: "POST",
        body: JSON.stringify({ bundleId: createdBundleId, topicId: topicNodeId, level: "beginner" })
      });
      assert.strictEqual(rExp.status, 200);
      assert(rExp.data.explanation.length > 10);

      const rFc = await req("/study/generate/flashcards", {
        method: "POST",
        body: JSON.stringify({ bundleId: createdBundleId, topicId: topicNodeId, count: 3, save: true })
      });
      assert.strictEqual(rFc.status, 200);
      assert(rFc.data.savedCount >= 1);

      // Verify FSRS-6 interval previews and review scheduling
      const listFc = await req(`/flashcards?palaceId=${createdBundleId}`);
      assert.strictEqual(listFc.status, 200);
      const firstCard = listFc.data.flashcards[0];
      assert(firstCard.intervalPreviews && firstCard.intervalPreviews.fsrs && firstCard.intervalPreviews.sm2);

      const revFc = await req(`/flashcards/${firstCard.id}/review`, {
        method: "POST",
        body: JSON.stringify({ quality: 4, scheduler: "fsrs" })
      });
      assert.strictEqual(revFc.status, 200);
      assert.strictEqual(revFc.data.scheduler, "fsrs");
      assert(revFc.data.fsrs && typeof revFc.data.fsrs.stability === "number");

      const rTest = await req("/study/generate/test", {
        method: "POST",
        body: JSON.stringify({ bundleId: createdBundleId, topicId: topicNodeId, count: 3, save: true })
      });
      assert.strictEqual(rTest.status, 200);
      assert(rTest.data.questions.length >= 1);
      rTest.data.questions.forEach(q => {
        q.options.forEach(opt => {
          assert(!String(opt).includes("factor-"), "Should never emit fake factor-* distractors");
          assert(!String(opt).includes("An unrelated mechanism"), "Should never emit fake filler distractors");
        });
      });
      console.log("PASS 7: Explain-at-level, Auto-Flashcards, and Auto-Test (no fake distractors) verified");
    }

    // 8. Feynman Fault Detection + BKT Penalty + Tutor + Short-Answer Grader + Adaptive Plan
    {
      // Set starting mastery to 60% so a wrong claim must strictly lower it
      await req(`/bundles/${createdBundleId}/nodes/${topicNodeId}`, {
        method: "PUT",
        body: JSON.stringify({ masteryScore: 60 })
      });

      const rWrong = await req("/study/feynman", {
        method: "POST",
        body: JSON.stringify({
          bundleId: createdBundleId,
          topicId: topicNodeId,
          explanation: "Total entropy of an isolated system decreases during spontaneous processes and never increases."
        })
      });
      assert.strictEqual(rWrong.status, 200);
      assert.strictEqual(rWrong.data.session.passed, false, "Wrong explanation must NOT pass");
      assert(rWrong.data.session.factualErrors.length >= 1, "Must detect contradiction against reference notes");
      assert.strictEqual(rWrong.data.xpAwarded, 0, "Failed Feynman must award 0 XP");
      assert(rWrong.data.session.masteryDelta < 0, `Mastery must drop on fault, got delta=${rWrong.data.session.masteryDelta}`);

      const rTutor = await req("/study/tutor", {
        method: "POST",
        body: JSON.stringify({ bundleId: createdBundleId, question: "Explain entropy and Carnot efficiency", mode: "explain" })
      });
      assert.strictEqual(rTutor.status, 200);
      assert(rTutor.data.reply && rTutor.data.reply.length > 10);

      const rGrade = await req("/study/grade-answer", {
        method: "POST",
        body: JSON.stringify({ topicId: topicNodeId, question: "What is entropy?", answer: "Energy dispersal per unit temperature" })
      });
      assert.strictEqual(rGrade.status, 200);
      assert(typeof rGrade.data.score === "number");

      const rPlan = await req(`/study/adaptive-plan?bundleId=${createdBundleId}`);
      assert.strictEqual(rPlan.status, 200);
      assert(Array.isArray(rPlan.data.plan.nextActions));

      const rInter = await req(`/study/interleaved/${createdBundleId}`);
      assert.strictEqual(rInter.status, 200);
      assert(rInter.data.items.length >= 1);
      console.log("PASS 8: Feynman fault detection, BKT mastery penalty, Tutor, Short-Answer Grader & Interleaving verified");
    }

    // 9. Rankings / Leaderboard (with zero duplicate users)
    {
      const rLb = await req("/study/leaderboard?sort=composite");
      assert.strictEqual(rLb.status, 200);
      assert(rLb.data.rankings.length >= 2);
      assert.strictEqual(rLb.data.rankings[0].rank, 1);
      const ids = rLb.data.rankings.map(r => r.userId);
      assert.strictEqual(new Set(ids).size, ids.length, "Leaderboard must not contain duplicate users");
      console.log("PASS 9: Streak + XP Points Leaderboard (no duplicates) verified");
    }

    // 10. Clone Global Bundle
    {
      const rClone = await req("/bundles/bundle_cs_algorithms/clone", { method: "POST" });
      assert.strictEqual(rClone.status, 201);
      clonedBundleId = rClone.data.bundle.id;
      console.log("PASS 10: Global Bundle cloned cleanly");
    }

    // 11. Text-to-3D & Real PNG Image-to-3D Relief GLB Generation
    {
      const r3d = await req("/models/generate", {
        method: "POST",
        body: JSON.stringify({ prompt: "Rocket Shuttle" })
      });
      assert.strictEqual(r3d.status, 201);
      assert(r3d.data.model.url.endsWith(".glb"));
      const absGlb = path.join(__dirname, "../3d_models/uploads", r3d.data.model.filename);
      assert(fs.existsSync(absGlb));
      assert.strictEqual(fs.readFileSync(absGlb).slice(0, 4).toString("ascii"), "glTF");
      generatedGlbPath = absGlb;

      // Real 16x16 PNG -> Pixel-to-3D Relief GLB with COLOR_0 vertex colors
      const png = new PNG({ width: 16, height: 16 });
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const i = (y * 16 + x) * 4;
          png.data[i] = x * 16;
          png.data[i + 1] = y * 16;
          png.data[i + 2] = 180;
          png.data[i + 3] = 255;
        }
      }
      const pngBuf = PNG.sync.write(png);
      const fdImg = new FormData();
      fdImg.append("prompt", "Cell Diagram");
      fdImg.append("image", new Blob([pngBuf], { type: "image/png" }), "cell.png");
      const rImg3d = await req("/models/generate", { method: "POST", body: fdImg });
      assert.strictEqual(rImg3d.status, 201);
      assert.strictEqual(rImg3d.data.model.engine, "pixel-to-3d-relief");
      const absRelief = path.join(__dirname, "../3d_models/uploads", rImg3d.data.model.filename);
      const glbBytes = fs.readFileSync(absRelief);
      assert.strictEqual(glbBytes.slice(0, 4).toString("ascii"), "glTF");
      assert(glbBytes.toString("utf8").includes("COLOR_0"), "Relief GLB must include real per-vertex COLOR_0 attributes");
      fs.unlinkSync(absRelief);
      const feRelief = path.join(__dirname, "../frontend/assets/models/uploads", path.basename(absRelief));
      if (fs.existsSync(feRelief)) fs.unlinkSync(feRelief);

      console.log("PASS 11: Text-to-3D & Real Pixel-to-3D PNG Relief (.glb with COLOR_0) verified");
    }

    // 12. Genuine Zero-Fake Telemetry for Freshly Registered User
    {
      const email = `fresh_${Date.now()}@test.local`;
      const regRes = await req("/users/register", {
        method: "POST",
        body: JSON.stringify({ name: "Fresh Learner", email, password: "password123" })
      });
      assert.strictEqual(regRes.status, 201);
      const freshStats = regRes.data.user.stats;
      assert.strictEqual(freshStats.xpPoints, 0, "Fresh user must start with exactly 0 XP");
      assert.strictEqual(freshStats.streak, 0, "Fresh user must start with 0 streak");
      assert.strictEqual(freshStats.masteredCount, 0, "Fresh user must start with 0 mastered");

      // Clean up temporary user & starter palaces created for test
      const uid = regRes.data.user.id;
      mockStore.users = mockStore.users.filter(u => u.id !== uid);
      mockStore.palaces = mockStore.palaces.filter(p => p.userId !== uid);
      mockStore.concepts = mockStore.concepts.filter(c => c.userId !== uid);
      if (mockStore.saveToFile) mockStore.saveToFile();
      console.log("PASS 12: Genuine zero-fake initial user telemetry (0 XP, 0 streak) verified");
    }

    // Cleanup test bundles & generated glb
    if (createdBundleId) await req(`/bundles/${createdBundleId}`, { method: "DELETE" });
    if (clonedBundleId) await req(`/bundles/${clonedBundleId}`, { method: "DELETE" });
    if (generatedGlbPath && fs.existsSync(generatedGlbPath)) {
      fs.unlinkSync(generatedGlbPath);
      const feCopy = path.join(__dirname, "../frontend/assets/models/uploads", path.basename(generatedGlbPath));
      if (fs.existsSync(feCopy)) fs.unlinkSync(feCopy);
    }

    console.log("==========================================");
    console.log("ALL REVAMP INTEGRATION TESTS PASSED!");
    console.log("==========================================");
    server.close();
    process.exit(0);
  } catch (err) {
    console.error("Revamp Test Failure:", err);
    server.close();
    process.exit(1);
  }
});

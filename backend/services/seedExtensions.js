/**
 * Seed extensions for MemoraXR Revamp:
 * - Hierarchical Curriculum Nodes (Subject -> Unit -> Chapter -> Topic -> Notes)
 * - Knowledge Graph Edges (prerequisite, causes, part_of, contrasts)
 * - Global Community Bundle (Algorithms & Data Structures)
 * - Peer Learners for Streak & XP Rankings
 */

const crypto = require("crypto");

function makeShareToken(seed) {
  return crypto.createHash("sha256").update(String(seed)).digest("hex").slice(0, 10);
}

const peerUsers = [
  {
    id: "user_peer_001",
    name: "Aanya Sharma",
    email: "aanya@memoraxr.demo",
    avatar: "",
    createdAt: "2026-08-05T08:00:00.000Z"
  }
];

const globalBundles = [
  {
    id: "bundle_cs_algorithms",
    userId: "user_peer_001",
    authorName: "Aanya Sharma",
    name: "Algorithms & Data Structures Mastery",
    description: "Core graph algorithms, dynamic programming, trees, and asymptotic complexity designed for technical interviews and university exams.",
    goal: "Master core DSA patterns and pass mock coding interviews with 90%+ recall.",
    targetLevel: "intermediate",
    visibility: "global",
    shareToken: makeShareToken("bundle_cs_algorithms"),
    theme: "modern_study",
    enable3D: true,
    tags: ["Computer Science", "DSA", "Graphs", "Dynamic Programming"],
    forkCount: 24,
    roomWidth: 18,
    roomDepth: 12,
    roomHeight: 3.2,
    floorColor: "#E6E2D8",
    wallColor: "#F4F3EF",
    ceilColor: "#FAFAFA",
    trimColor: "#52525B",
    createdAt: "2026-09-04T09:00:00.000Z",
    updatedAt: "2026-09-10T09:00:00.000Z",
    conceptCount: 2
  }
];

const bundleNodes = [
  // ── Astronomy Bundle Hierarchy ───────────────────────────────────────────
  {
    id: "node_astro_subj",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: null,
    nodeType: "subject",
    title: "Astrophysics & Planetary Science",
    summary: "Stellar evolution, planetary geodynamo systems, orbital mechanics, and relativistic gravity.",
    contentMarkdown: "# Astrophysics & Planetary Science\n\nThis bundle covers stellar energy production, planetary magnetic protection, tidal orbital mechanics, and general relativity.",
    order: 1,
    masteryScore: 72,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Astrophysics"],
    createdAt: "2026-09-01T10:00:00.000Z",
    updatedAt: "2026-09-01T10:00:00.000Z"
  },
  {
    id: "node_astro_unit1",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_subj",
    nodeType: "unit",
    title: "Unit 1: Stellar & Planetary Dynamics",
    summary: "How stars generate energy and how planets shield atmospheres.",
    contentMarkdown: "## Unit 1: Stellar & Planetary Dynamics\n\nFocuses on solar fusion and Earth's magnetosphere.",
    order: 1,
    masteryScore: 78,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Solar Physics", "Geophysics"],
    createdAt: "2026-09-01T10:05:00.000Z",
    updatedAt: "2026-09-01T10:05:00.000Z"
  },
  {
    id: "node_astro_chap1",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_unit1",
    nodeType: "chapter",
    title: "Chapter 1: Solar Core & Magnetosphere",
    summary: "Proton-proton chain fusion and Earth's convective liquid outer core.",
    contentMarkdown: "### Chapter 1 Overview\n\nUnderstand how solar fusion energy interacts with planetary magnetic fields.",
    order: 1,
    masteryScore: 80,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Nuclear Fusion", "Magnetosphere"],
    createdAt: "2026-09-01T10:10:00.000Z",
    updatedAt: "2026-09-01T10:10:00.000Z"
  },
  {
    id: "node_astro_topic_sun",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_chap1",
    nodeType: "topic",
    linkedConceptId: "concept_astro_001",
    title: "The Sun: Proton-Proton Chain & Corona",
    summary: "Thermonuclear hydrogen-to-helium fusion at 15.7 million K and coronal magnetic heating.",
    contentMarkdown: "# Proton-Proton Chain Fusion\n\n- **Core Temperature:** ~1.57 × 10^7 K\n- **Mass Conversion:** 600 million metric tons of hydrogen fuse into helium every second.\n- **Corona Paradox:** The outer solar corona reaches millions of Kelvin due to magnetic reconnection and Alfven waves.\n\n## Key Equations & Facts\n- Net reaction converts 4 protons into 1 Helium-4 nucleus, 2 positrons, 2 electron neutrinos, and gamma-ray photons.\n- Luminosity: 3.828 × 10^26 W.",
    levelExplanations: {
      beginner: "Think of the Sun's core like an ultra-dense pressure cooker where hydrogen atoms smash together so hard they fuse into helium, releasing light and heat.",
      standard: "At 15.7M K, quantum tunneling allows protons to overcome Coulomb repulsion via the p-p chain, releasing binding energy as gamma rays.",
      technical: "The p-p I branch dominates solar output (~85%), proceeding via p+p -> d + e+ + nu_e (weak interaction bottleneck), d+p -> He-3 + gamma, and He-3 + He-3 -> He-4 + 2p."
    },
    order: 1,
    masteryScore: 85,
    feynmanScore: 82,
    misconceptions: ["Assuming fusion happens on the surface rather than the dense core"],
    tags: ["Astrophysics", "Nuclear Fusion"],
    createdAt: "2026-09-01T10:15:00.000Z",
    updatedAt: "2026-09-08T09:00:00.000Z"
  },
  {
    id: "node_astro_topic_earth",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_chap1",
    nodeType: "topic",
    linkedConceptId: "concept_astro_002",
    title: "Earth: Geodynamo & Magnetosphere",
    summary: "Convective liquid iron-nickel outer core currents deflecting solar wind.",
    contentMarkdown: "# Earth's Geodynamo\n\n- **Source:** Convective currents of liquid iron and nickel in the outer core combined with Earth's Coriolis rotation.\n- **Protection:** Creates a dipole magnetosphere that deflects charged solar wind particles into the Van Allen radiation belts.\n- **Axial Tilt:** 23.44 degrees drives seasonal insolation cycles.",
    order: 2,
    masteryScore: 70,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Geophysics", "Magnetosphere"],
    createdAt: "2026-09-01T10:30:00.000Z",
    updatedAt: "2026-09-09T11:00:00.000Z"
  },
  {
    id: "node_astro_unit2",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_subj",
    nodeType: "unit",
    title: "Unit 2: Orbits & Relativistic Spacetime",
    summary: "Tidal locking, planetary rings, and Schwarzschild horizons.",
    contentMarkdown: "## Unit 2: Orbits & Relativistic Spacetime\n\nCovers gravitational tidal locking, Roche limit rings, and black hole event horizons.",
    order: 2,
    masteryScore: 60,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Orbital Mechanics", "General Relativity"],
    createdAt: "2026-09-01T10:40:00.000Z",
    updatedAt: "2026-09-01T10:40:00.000Z"
  },
  {
    id: "node_astro_topic_moon",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_unit2",
    nodeType: "topic",
    linkedConceptId: "concept_astro_003",
    title: "The Moon: Tidal Locking & Regolith",
    summary: "1:1 synchronous rotation (27.3 days) and impact-pulverized basaltic regolith.",
    contentMarkdown: "# Tidal Locking & Lunar Regolith\n\n- **Synchronous Rotation:** Tidal torque dissipated rotational energy until rotational period matched orbital period (27.3 days).\n- **Regolith:** Sharp, unweathered pulverized rock created by micrometeorite impacts without wind or water erosion.",
    order: 1,
    masteryScore: 55,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Lunar Science", "Tides"],
    createdAt: "2026-09-01T10:45:00.000Z",
    updatedAt: "2026-09-09T14:00:00.000Z"
  },
  {
    id: "node_astro_topic_bh",
    bundleId: "palace_astronomy",
    userId: "user_001",
    parentId: "node_astro_unit2",
    nodeType: "topic",
    linkedConceptId: "concept_astro_005",
    title: "Black Holes: Schwarzschild Radius & Event Horizon",
    summary: "Spacetime curvature where escape velocity equals c (Rs = 2GM/c^2).",
    contentMarkdown: "# Event Horizon & Schwarzschild Radius\n\n- **Formula:** `Rs = 2GM / c^2`\n- **Meaning:** The boundary around a non-rotating mass beyond which no light or causal signal can escape.\n- **Accretion Disk:** Infalling matter heats up via relativistic friction and emits X-rays.",
    order: 2,
    masteryScore: 45,
    feynmanScore: null,
    misconceptions: [],
    tags: ["General Relativity", "Black Holes"],
    createdAt: "2026-09-01T11:30:00.000Z",
    updatedAt: "2026-09-01T11:30:00.000Z"
  },

  // ── Biology Bundle Hierarchy ─────────────────────────────────────────────
  {
    id: "node_bio_subj",
    bundleId: "palace_biology",
    userId: "user_001",
    parentId: null,
    nodeType: "subject",
    title: "Molecular & Systems Biology",
    summary: "DNA base-pairing stability, neuronal saltatory conduction, cardiac pacemaker physiology, and alveolar surfactant.",
    contentMarkdown: "# Molecular & Systems Biology\n\nConnects molecular genetics with neurophysiology and cardiopulmonary systems.",
    order: 1,
    masteryScore: 76,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Biology"],
    createdAt: "2026-09-02T10:00:00.000Z",
    updatedAt: "2026-09-02T10:00:00.000Z"
  },
  {
    id: "node_bio_unit1",
    bundleId: "palace_biology",
    userId: "user_001",
    parentId: "node_bio_subj",
    nodeType: "unit",
    title: "Unit 1: Genetics & Neurophysiology",
    summary: "Hydrogen bond stability in DNA and action potential propagation.",
    contentMarkdown: "## Unit 1: Genetics & Neurophysiology\n\nCovers nucleic acid structure and myelinated axon conduction.",
    order: 1,
    masteryScore: 80,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Genetics", "Neuroscience"],
    createdAt: "2026-09-02T10:15:00.000Z",
    updatedAt: "2026-09-02T10:15:00.000Z"
  },
  {
    id: "node_bio_topic_dna",
    bundleId: "palace_biology",
    userId: "user_001",
    parentId: "node_bio_unit1",
    nodeType: "topic",
    linkedConceptId: "concept_bio_001",
    title: "DNA Double Helix & GC Thermal Stability",
    summary: "G-C pairs form 3 hydrogen bonds versus 2 for A-T pairs, increasing melting temperature.",
    contentMarkdown: "# DNA Base-Pairing & Stability\n\n- **Complementarity:** Adenine pairs with Thymine (2 hydrogen bonds); Guanine pairs with Cytosine (3 hydrogen bonds).\n- **Thermal Stability:** Higher GC-content requires higher temperature (Tm) to denature the double helix, reinforced by base-stacking interactions.",
    order: 1,
    masteryScore: 90,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Genetics", "Molecular Biology"],
    createdAt: "2026-09-02T10:20:00.000Z",
    updatedAt: "2026-09-05T08:00:00.000Z"
  },
  {
    id: "node_bio_topic_neuron",
    bundleId: "palace_biology",
    userId: "user_001",
    parentId: "node_bio_unit1",
    nodeType: "topic",
    linkedConceptId: "concept_bio_002",
    title: "Neurons & Saltatory Conduction",
    summary: "Myelin insulation forces Na+ depolarization waves to leap between Nodes of Ranvier.",
    contentMarkdown: "# Saltatory Conduction\n\n- **Myelin Sheath:** Formed by Schwann cells (PNS) or oligodendrocytes (CNS), acting as an electrical insulator.\n- **Nodes of Ranvier:** Unmyelinated gaps dense with voltage-gated Na+ channels.\n- **Speedup:** Action potentials jump node-to-node (saltatory conduction), reaching speeds >100 m/s while conserving ATP.",
    order: 2,
    masteryScore: 68,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Neuroscience", "Electrophysiology"],
    createdAt: "2026-09-02T10:30:00.000Z",
    updatedAt: "2026-09-08T11:00:00.000Z"
  },

  // ── Global Community Bundle: CS & Algorithms ─────────────────────────────
  {
    id: "node_cs_subj",
    bundleId: "bundle_cs_algorithms",
    userId: "user_peer_001",
    parentId: null,
    nodeType: "subject",
    title: "Algorithms & Complexity",
    summary: "Asymptotic analysis, divide-and-conquer, graph traversal, and dynamic programming.",
    contentMarkdown: "# Algorithms & Complexity\n\nStructured study notes for core algorithms.",
    order: 1,
    masteryScore: 0,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Algorithms", "CS"],
    createdAt: "2026-09-04T09:00:00.000Z",
    updatedAt: "2026-09-04T09:00:00.000Z"
  },
  {
    id: "node_cs_topic_bs",
    bundleId: "bundle_cs_algorithms",
    userId: "user_peer_001",
    parentId: "node_cs_subj",
    nodeType: "topic",
    title: "Binary Search & Monotonic Predicates",
    summary: "O(log n) search by halving a sorted or monotonic search space.",
    contentMarkdown: "# Binary Search\n\n- **Precondition:** Sorted array or monotonic boolean predicate `P(x)`.\n- **Invariant:** Maintain search bounds `[low, high]` where answer always remains inside.\n- **Complexity:** O(log n) time, O(1) iterative space.",
    order: 1,
    masteryScore: 0,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Binary Search", "Divide and Conquer"],
    createdAt: "2026-09-04T09:10:00.000Z",
    updatedAt: "2026-09-04T09:10:00.000Z"
  },
  {
    id: "node_cs_topic_dp",
    bundleId: "bundle_cs_algorithms",
    userId: "user_peer_001",
    parentId: "node_cs_subj",
    nodeType: "topic",
    title: "Dynamic Programming: Optimal Substructure & Memoization",
    summary: "Solving overlapping subproblems once via top-down memoization or bottom-up tabulation.",
    contentMarkdown: "# Dynamic Programming\n\n1. **Optimal Substructure:** Global optimum is composed of optimal subproblem solutions.\n2. **Overlapping Subproblems:** Same states are recomputed in naive recursion.\n3. **Approach:** Define state, recurrence transition, base cases, and iteration order.",
    order: 2,
    masteryScore: 0,
    feynmanScore: null,
    misconceptions: [],
    tags: ["Dynamic Programming"],
    createdAt: "2026-09-04T09:20:00.000Z",
    updatedAt: "2026-09-04T09:20:00.000Z"
  }
];

const graphEdges = [
  {
    id: "edge_astro_001",
    bundleId: "palace_astronomy",
    sourceNodeId: "node_astro_topic_sun",
    targetNodeId: "node_astro_topic_earth",
    relation: "interacts_with",
    label: "solar wind deflected by magnetosphere"
  },
  {
    id: "edge_astro_002",
    bundleId: "palace_astronomy",
    sourceNodeId: "node_astro_topic_earth",
    targetNodeId: "node_astro_topic_moon",
    relation: "causes",
    label: "tidal torque locks orbit"
  },
  {
    id: "edge_astro_003",
    bundleId: "palace_astronomy",
    sourceNodeId: "node_astro_topic_sun",
    targetNodeId: "node_astro_topic_bh",
    relation: "contrasts",
    label: "radiation pressure vs collapse"
  },
  {
    id: "edge_bio_001",
    bundleId: "palace_biology",
    sourceNodeId: "node_bio_topic_dna",
    targetNodeId: "node_bio_topic_neuron",
    relation: "prerequisite",
    label: "encodes ion channel proteins"
  },
  {
    id: "edge_cs_001",
    bundleId: "bundle_cs_algorithms",
    sourceNodeId: "node_cs_topic_bs",
    targetNodeId: "node_cs_topic_dp",
    relation: "combines_with",
    label: "DP + binary search optimization"
  }
];

const globalFlashcards = [
  {
    id: "fc_global_cs_001",
    userId: "user_peer_001",
    palaceId: "bundle_cs_algorithms",
    topicId: "node_cs_topic_bs",
    front: "What is the key condition required to apply Binary Search on an answer space?",
    back: "Monotonicity: if predicate P(x) is false/true, all values on one side satisfy the same condition.",
    hint: "Think monotonic predicate",
    tags: ["Algorithms", "Binary Search"],
    sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
    createdAt: "2026-09-04T09:10:00.000Z",
    updatedAt: "2026-09-04T09:10:00.000Z"
  },
  {
    id: "fc_global_cs_002",
    userId: "user_peer_001",
    palaceId: "bundle_cs_algorithms",
    topicId: "node_cs_topic_dp",
    front: "What are the two defining properties of a Dynamic Programming problem?",
    back: "1) Optimal Substructure and 2) Overlapping Subproblems.",
    hint: "Substructure + Subproblems",
    tags: ["Algorithms", "Dynamic Programming"],
    sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
    createdAt: "2026-09-04T09:20:00.000Z",
    updatedAt: "2026-09-04T09:20:00.000Z"
  }
];

module.exports = {
  makeShareToken,
  peerUsers,
  globalBundles,
  bundleNodes,
  graphEdges,
  globalFlashcards
};

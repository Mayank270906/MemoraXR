/**
 * MemoraXR Persistent Mock Store
 * Automatically persists to backend/data/store.json so sizes, positions, rooms,
 * decorations, flashcards, tests, and reviews survive server restarts and shutdowns.
 */

const fs = require("fs");
const path = require("path");

const STORE_PATH = path.join(__dirname, "../data/store.json");

const users = [
  {
    id: "user_001",
    name: "Mayank Dixit",
    email: "mayank@memoraxr.local",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    createdAt: "2026-08-01T08:00:00.000Z"
  }
];

const palaces = [
  {
    id: "palace_astronomy",
    userId: "user_001",
    name: "Astronomy & Deep Space Observatory",
    description: "Explore solar fusion, orbital mechanics, planetary rings, and extreme spacetime singularities through high-fidelity cosmological 3D models.",
    theme: "astronomy",
    nextRoomId: "palace_biology",
    prevRoomId: null,
    roomWidth: 18, roomDepth: 12, roomHeight: 3.2,
    floorColor: "#C8A97A",
    wallColor:  "#EDE5D5",
    ceilColor:  "#F7F4EE",
    trimColor:  "#8B6B4A",
    createdAt: "2026-09-01T10:00:00.000Z",
    updatedAt: "2026-09-10T02:00:00.000Z",
    conceptCount: 5
  },
  {
    id: "palace_biology",
    userId: "user_001",
    name: "Biology & Cellular Anatomy Lab",
    description: "Master genetics, neural action potentials, brain hemispheres, and cardiopulmonary physiology using realistic biological 3D structures.",
    theme: "biology",
    nextRoomId: null,
    prevRoomId: "palace_astronomy",
    roomWidth: 18, roomDepth: 12, roomHeight: 3.2,
    floorColor: "#BFA882",
    wallColor:  "#E0E8DC",
    ceilColor:  "#F5F5F0",
    trimColor:  "#6B7D5C",
    createdAt: "2026-09-02T11:00:00.000Z",
    updatedAt: "2026-09-10T02:00:00.000Z",
    conceptCount: 5
  }
];

const concepts = [
  // =========================================================================
  // ASTRONOMY PALACE CONCEPTS (5 GLB Models)
  // =========================================================================
  {
    id: "concept_astro_001",
    palaceId: "palace_astronomy",
    userId: "user_001",
    title: "The Sun: Nuclear Fusion & Solar Corona",
    mnemonic: "The 15-Million-Kelvin Hydrogen Reactor at the Solar Core",
    location: "entrance",
    modelUrl: "assets/models/astronomy/Sun_1_1391000.glb",
    modelScale: { x: 0.0008, y: 0.0008, z: 0.0008 },
    modelRotation: { x: 0, y: 0, z: 0 },
    position: { x: 0, y: 1.4, z: 7.0 },
    description: "The Sun is a G-type yellow dwarf star generating energy via proton-proton chain thermonuclear fusion in its core, converting 600 million metric tons of hydrogen into helium every second. Its outermost atmosphere (the corona) reaches millions of degrees Kelvin due to magnetic reconnection.",
    notes: "Core Temp: 1.57×10⁷ K | Solar luminosity: 3.828×10²⁶ W | Corona heating mystery solved primarily by magnetic Alfvén waves.",
    imageUrl: "https://images.unsplash.com/photo-1532693322450-2cb5c511067d?w=600&auto=format&fit=crop&q=80",
    tags: ["Astrophysics", "Solar Physics", "Nuclear Fusion"],
    sm2: { repetitions: 3, easeFactor: 2.5, interval: 6, lastReviewed: "2026-09-08T09:00:00.000Z", nextReviewDate: "2026-09-14T09:00:00.000Z" },
    createdAt: "2026-09-01T10:15:00.000Z",
    updatedAt: "2026-09-08T09:00:00.000Z"
  },
  {
    id: "concept_astro_002",
    palaceId: "palace_astronomy",
    userId: "user_001",
    title: "Earth: Geodynamo & Planetary Magnetosphere",
    mnemonic: "The Molten Iron Dynamo Shielding Life from Solar Wind",
    location: "desk",
    modelUrl: "assets/models/astronomy/free_3d_earth_model.glb",
    modelScale: { x: 0.45, y: 0.45, z: 0.45 },
    modelRotation: { x: 0, y: 23.5, z: 0 },
    position: { x: -9.0, y: 1.4, z: -1.5 },
    description: "Earth's liquid iron-nickel outer core generates a massive geodynamo magnetic field that deflects lethal solar wind particles and cosmic rays into the Van Allen radiation belts, preserving the atmosphere and making sustained surface life possible.",
    notes: "Axial tilt: 23.44° causing seasons | Atmosphere: 78% N₂, 21% O₂ | Average orbital velocity: 29.78 km/s.",
    imageUrl: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?w=600&auto=format&fit=crop&q=80",
    tags: ["Geophysics", "Planetary Science", "Magnetosphere"],
    sm2: { repetitions: 2, easeFactor: 2.4, interval: 3, lastReviewed: "2026-09-09T11:00:00.000Z", nextReviewDate: "2026-09-12T11:00:00.000Z" },
    createdAt: "2026-09-01T10:30:00.000Z",
    updatedAt: "2026-09-09T11:00:00.000Z"
  },
  {
    id: "concept_astro_003",
    palaceId: "palace_astronomy",
    userId: "user_001",
    title: "The Moon: Tidal Locking & Lunar Regolith",
    mnemonic: "The 1:1 Synchronous Mirror That Never Turns Its Back",
    location: "bookshelf",
    modelUrl: "assets/models/astronomy/moon.glb",
    modelScale: { x: 0.00055, y: 0.00055, z: 0.00055 },
    modelRotation: { x: 0, y: 0, z: 0 },
    position: { x: -6.0, y: 1.5, z: -3.5 },
    description: "Gravitational tidal friction has locked the Moon's rotation period to match its orbital period exactly (27.3 days), so the same side always faces Earth. Its surface is coated with razor-sharp pulverized basaltic regolith created by eons of micrometeorite impacts without atmospheric erosion.",
    notes: "Formed ~4.5 billion years ago via the Giant Impact Hypothesis (Theia) | Regolith contains helium-3 and glass spherules.",
    imageUrl: "https://images.unsplash.com/photo-1522030299830-16b8d3d049fe?w=600&auto=format&fit=crop&q=80",
    tags: ["Lunar Science", "Orbital Mechanics", "Tides"],
    sm2: { repetitions: 1, easeFactor: 2.5, interval: 1, lastReviewed: "2026-09-09T14:00:00.000Z", nextReviewDate: "2026-09-10T14:00:00.000Z" },
    createdAt: "2026-09-01T10:45:00.000Z",
    updatedAt: "2026-09-09T14:00:00.000Z"
  },
  {
    id: "concept_astro_004",
    palaceId: "palace_astronomy",
    userId: "user_001",
    title: "Saturn: Ring Mechanics & Polar Hexagon",
    mnemonic: "The Floating Ice Crown: 280,000 km Wide but Only 10 Meters Thick",
    location: "table",
    modelUrl: "assets/models/astronomy/Saturn_1_120536.glb",
    modelScale: { x: 0.00065, y: 0.00065, z: 0.00065 },
    modelRotation: { x: 15, y: 45, z: 0 },
    position: { x: 0.0, y: 1.35, z: -4.5 },
    description: "Saturn's iconic rings span up to 282,000 km in width but average less than 100 meters in thickness, consisting of 99% pure water ice particles shaped by shepherd moons. Saturn has the lowest mean density of any planet (0.687 g/cm³), meaning it would float on a cosmic ocean.",
    notes: "Density < water (0.687 g/cm³) | North pole features a persistent hexagonal jet stream created by Rossby wave resonance.",
    imageUrl: "https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=600&auto=format&fit=crop&q=80",
    tags: ["Planetary Rings", "Gas Giants", "Fluid Dynamics"],
    sm2: { repetitions: 4, easeFactor: 2.6, interval: 14, lastReviewed: "2026-09-05T16:00:00.000Z", nextReviewDate: "2026-09-19T16:00:00.000Z" },
    createdAt: "2026-09-01T11:00:00.000Z",
    updatedAt: "2026-09-05T16:00:00.000Z"
  },
  {
    id: "concept_astro_005",
    palaceId: "palace_astronomy",
    userId: "user_001",
    title: "Supermassive Black Hole: Event Horizon & General Relativity",
    mnemonic: "The Schwarzschild Horizon: Where Escape Velocity Exceeds the Speed of Light",
    location: "window",
    modelUrl: "assets/models/astronomy/black_hole.glb",
    modelScale: { x: 0.0005, y: 0.0005, z: 0.0005 },
    modelRotation: { x: 0, y: 0, z: 0 },
    position: { x: 9.0, y: 1.5, z: -2.5 },
    description: "A black hole is a region of spacetime exhibiting such strong gravitational curvature that no particles or electromagnetic radiation can escape past the Schwarzschild radius (event horizon). Matter swirling into the accretion disk undergoes extreme relativistic friction, emitting high-energy X-rays.",
    notes: "Schwarzschild radius Rs = 2GM/c² | Accretion disk Doppler beaming | Hawking radiation causes quantum evaporation.",
    imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=600&auto=format&fit=crop&q=80",
    tags: ["General Relativity", "Black Holes", "High Energy Physics"],
    sm2: { repetitions: 2, easeFactor: 2.5, interval: 4, lastReviewed: "2026-09-08T12:30:00.000Z", nextReviewDate: "2026-09-12T12:30:00.000Z" },
    createdAt: "2026-09-01T11:15:00.000Z",
    updatedAt: "2026-09-08T12:30:00.000Z"
  },

  // =========================================================================
  // BIOLOGY PALACE CONCEPTS (5 GLB Models)
  // =========================================================================
  {
    id: "concept_bio_001",
    palaceId: "palace_biology",
    userId: "user_001",
    title: "DNA Double Helix & Complementary Base Pairing",
    mnemonic: "The Antiparallel Twisted Ladder of 3 Billion Chemical Base Pairs",
    location: "entrance",
    modelUrl: "assets/models/biology/dna.glb",
    modelScale: { x: 0.0009, y: 0.0009, z: 0.0009 },
    modelRotation: { x: 0, y: 0, z: 0 },
    position: { x: 0, y: 1.4, z: 7.0 },
    description: "Deoxyribonucleic acid (DNA) stores biological genetic information in a right-handed double helix. Two antiparallel strands (5' to 3' and 3' to 5') are held together by hydrogen bonds between complementary bases: Adenine pairs with Thymine (2 H-bonds) and Guanine pairs with Cytosine (3 H-bonds).",
    notes: "Helical pitch: 3.4 nm per 10.5 base pairs | Major and minor grooves allow sequence-specific protein binding (CRISPR, polymerases).",
    imageUrl: "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=600&auto=format&fit=crop&q=80",
    tags: ["Genetics", "Molecular Biology", "Biochemistry"],
    sm2: { repetitions: 3, easeFactor: 2.5, interval: 6, lastReviewed: "2026-09-08T10:00:00.000Z", nextReviewDate: "2026-09-14T10:00:00.000Z" },
    createdAt: "2026-09-02T11:15:00.000Z",
    updatedAt: "2026-09-08T10:00:00.000Z"
  },
  {
    id: "concept_bio_002",
    palaceId: "palace_biology",
    userId: "user_001",
    title: "Neuron Structure & Saltatory Action Potential",
    mnemonic: "The Ion-Gated Bio-Wire Jumping Across Nodes of Ranvier at 100 m/s",
    location: "desk",
    modelUrl: "assets/models/biology/neuron.glb",
    modelScale: { x: 0.0045, y: 0.0045, z: 0.0045 },
    modelRotation: { x: 0, y: 45, z: 0 },
    position: { x: -9.0, y: 1.4, z: -1.5 },
    description: "Neurons communicate via rapid electrical action potentials. Voltage-gated Na⁺ channels open at the -55 mV threshold to cause rapid depolarization. Myelin sheaths insulate the axon, forcing action potentials to leap between unmyelinated Nodes of Ranvier via ultra-fast saltatory conduction.",
    notes: "Resting membrane potential: -70 mV maintained by Na⁺/K⁺ ATPase pump (3 Na⁺ out / 2 K⁺ in) | Synaptic transmission via neurotransmitter exocytosis.",
    imageUrl: "https://images.unsplash.com/photo-1559757175-5700dde675bc?w=600&auto=format&fit=crop&q=80",
    tags: ["Neuroscience", "Electrophysiology", "Cellular Biology"],
    sm2: { repetitions: 2, easeFactor: 2.45, interval: 3, lastReviewed: "2026-09-09T09:30:00.000Z", nextReviewDate: "2026-09-12T09:30:00.000Z" },
    createdAt: "2026-09-02T11:30:00.000Z",
    updatedAt: "2026-09-09T09:30:00.000Z"
  },
  {
    id: "concept_bio_003",
    palaceId: "palace_biology",
    userId: "user_001",
    title: "Human Brain: Cortical Hemispheres & Neuroplasticity",
    mnemonic: "The 86-Billion Neuron Network with Long-Term Potentiation in the Hippocampus",
    location: "bookshelf",
    modelUrl: "assets/models/biology/Brain.glb",
    modelScale: { x: 0.0016, y: 0.0016, z: 0.0016 },
    modelRotation: { x: 0, y: 90, z: 0 },
    position: { x: -6.0, y: 1.5, z: -3.5 },
    description: "The human brain contains ~86 billion neurons interconnected by over 100 trillion synapses. The cerebral cortex is divided into four lobes (frontal, parietal, temporal, occipital), while the hippocampus consolidates short-term memories into long-term spatial loci via Long-Term Potentiation (LTP).",
    notes: "Consumes 20% of resting body oxygen despite being only 2% of body mass | Synaptic plasticity allows structural re-wiring through learning.",
    imageUrl: "https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=600&auto=format&fit=crop&q=80",
    tags: ["Neuroanatomy", "Cognitive Science", "Memory Consolidation"],
    sm2: { repetitions: 1, easeFactor: 2.5, interval: 1, lastReviewed: "2026-09-09T16:00:00.000Z", nextReviewDate: "2026-09-10T16:00:00.000Z" },
    createdAt: "2026-09-02T11:45:00.000Z",
    updatedAt: "2026-09-09T16:00:00.000Z"
  },
  {
    id: "concept_bio_004",
    palaceId: "palace_biology",
    userId: "user_001",
    title: "Human Heart: 4-Chamber Cycle & Sinoatrial Pacemaker",
    mnemonic: "The Dual-Loop Muscular Pump Pulsing 100,000 Times Every Day",
    location: "table",
    modelUrl: "assets/models/biology/realistic_human_heart.glb",
    modelScale: { x: 0.0028, y: 0.0028, z: 0.0028 },
    modelRotation: { x: 0, y: 30, z: 0 },
    position: { x: 0.0, y: 1.35, z: -4.5 },
    description: "The human heart operates as a synchronized 4-chamber muscular pump (two atria, two ventricles) driving both pulmonary and systemic circulation. Rhythmic contractions are initiated spontaneously by autorhythmic pacemaker cells in the Sinoatrial (SA) node, generating ~5 liters of cardiac output per minute.",
    notes: "Cardiac output = Stroke Volume (~70 mL) × Heart Rate (~70 bpm) ≈ 5 L/min | Coronary circulation feeds oxygen directly to the myocardium.",
    imageUrl: "https://images.unsplash.com/photo-1628348068343-c6a848d2b6dd?w=600&auto=format&fit=crop&q=80",
    tags: ["Cardiology", "Physiology", "Hemodynamics"],
    sm2: { repetitions: 4, easeFactor: 2.55, interval: 12, lastReviewed: "2026-09-06T11:00:00.000Z", nextReviewDate: "2026-09-18T11:00:00.000Z" },
    createdAt: "2026-09-02T12:00:00.000Z",
    updatedAt: "2026-09-06T11:00:00.000Z"
  },
  {
    id: "concept_bio_005",
    palaceId: "palace_biology",
    userId: "user_001",
    title: "Human Lungs: Alveolar Diffusion & Pulmonary Surfactant",
    mnemonic: "The 70-Square-Meter Alveolar Sponge with Anti-Collapse Surfactant",
    location: "window",
    modelUrl: "assets/models/biology/realistic_human_lungs.glb",
    modelScale: { x: 0.0026, y: 0.0026, z: 0.0026 },
    modelRotation: { x: 0, y: -20, z: 0 },
    position: { x: 9.0, y: 1.5, z: -2.5 },
    description: "The respiratory system exchanges oxygen and carbon dioxide across the ultra-thin membranes of ~500 million alveoli, totaling ~70 m² of surface area. Type II alveolar cells secrete pulmonary surfactant (dipalmitoylphosphatidylcholine), drastically reducing surface tension to prevent alveolar collapse at end-expiration.",
    notes: "Gas exchange follows Fick's Law of Diffusion | Normal tidal volume: ~500 mL | Boyle's law drives inhalation when diaphragm contraction increases thoracic volume.",
    imageUrl: "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?w=600&auto=format&fit=crop&q=80",
    tags: ["Pulmonology", "Respiratory Physiology", "Biophysics"],
    sm2: { repetitions: 2, easeFactor: 2.5, interval: 4, lastReviewed: "2026-09-08T15:00:00.000Z", nextReviewDate: "2026-09-12T15:00:00.000Z" },
    createdAt: "2026-09-02T12:15:00.000Z",
    updatedAt: "2026-09-08T15:00:00.000Z"
  }
];

const quizQuestions = [
  // =========================================================================
  // ASTRONOMY QUESTIONS (Palace Questions)
  // =========================================================================
  {
    id: "quiz_astro_001",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_001",
    question: "What primary nuclear reaction powers the core of the Sun?",
    questionType: "multiple-choice",
    options: [
      "Carbon-Nitrogen-Oxygen (CNO) cycle fission",
      "Proton-proton chain hydrogen-to-helium fusion",
      "Triple-alpha helium fusion",
      "Gravitational Kelvin-Helmholtz contraction"
    ],
    correctAnswerIndex: 1,
    explanation: "Main-sequence stars like the Sun fuse hydrogen nuclei into helium predominantly via the proton-proton chain at core temperatures of ~15 million Kelvin."
  },
  {
    id: "quiz_astro_002",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_002",
    question: "Which layer of Earth generates its planetary magnetic geodynamo?",
    questionType: "multiple-choice",
    options: [
      "The solid inner core",
      "The convective liquid iron-nickel outer core",
      "The asthenosphere mantle layer",
      "The continental lithosphere"
    ],
    correctAnswerIndex: 1,
    explanation: "Earth's geodynamo is produced by thermal and compositional convection within the swirling, electrically conductive liquid iron-nickel outer core coupled with the Coriolis effect."
  },
  {
    id: "quiz_astro_003",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_003",
    question: "Why does the Moon always show the same face towards Earth?",
    questionType: "multiple-choice",
    options: [
      "The Moon does not rotate on its axis at all",
      "Tidal friction has locked its rotational and orbital periods in a 1:1 resonance",
      "Earth's magnetic field locks its iron core in place",
      "Solar radiation pressure stabilizes the lunar equator"
    ],
    correctAnswerIndex: 1,
    explanation: "Tidal friction over billions of years slowed the Moon's rotation until its orbital period matched its rotational period (27.3 days) in synchronous 1:1 tidal locking."
  },
  {
    id: "quiz_astro_004",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_004",
    question: "What is remarkable about the overall density of the planet Saturn?",
    questionType: "multiple-choice",
    options: [
      "It is the densest planet in the solar system",
      "Its density is ~0.687 g/cm³, lower than the density of liquid water",
      "Its core is made of solid compressed diamond",
      "It has exactly the same density as Earth"
    ],
    correctAnswerIndex: 1,
    explanation: "Saturn is the only planet in the solar system whose average density (0.687 g/cm³) is less than water (1.0 g/cm³), meaning it would theoretically float in a sufficiently large body of water."
  },
  {
    id: "quiz_astro_005",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_005",
    question: "What defines the event horizon (Schwarzschild radius) of a black hole?",
    questionType: "multiple-choice",
    options: [
      "The boundary where gravitational escape velocity equals the speed of light",
      "The outermost edge of the visible accretion disk",
      "The point where matter breaks down into quarks",
      "The exact center where density becomes infinite"
    ],
    correctAnswerIndex: 0,
    explanation: "The event horizon marks the boundary of no return where the spacetime curvature is so intense that the escape velocity equals the speed of light c. Beyond this radius (Rs = 2GM/c²), no information can escape."
  },

  // =========================================================================
  // BIOLOGY QUESTIONS (Palace Questions)
  // =========================================================================
  {
    id: "quiz_bio_001",
    palaceId: "palace_biology",
    conceptId: "concept_bio_001",
    question: "In Watson-Crick DNA base pairing, how many hydrogen bonds connect Guanine and Cytosine?",
    questionType: "multiple-choice",
    options: [
      "1 hydrogen bond",
      "2 hydrogen bonds",
      "3 hydrogen bonds",
      "Covalent phosphodiester bond"
    ],
    correctAnswerIndex: 2,
    explanation: "Guanine and Cytosine form 3 complementary hydrogen bonds (G≡C), making GC-rich DNA regions thermally more stable than Adenine-Thymine pairs which share only 2 hydrogen bonds (A=T)."
  },
  {
    id: "quiz_bio_002",
    palaceId: "palace_biology",
    conceptId: "concept_bio_002",
    question: "What enables saltatory conduction along myelinated axons in neurons?",
    questionType: "multiple-choice",
    options: [
      "Action potentials leap between unmyelinated Nodes of Ranvier",
      "Direct electrical flow through gap junctions along the entire axon",
      "Constant opening of Ca²⁺ channels along dendrites",
      "Continuous ATP synthesis inside the myelin sheath"
    ],
    correctAnswerIndex: 0,
    explanation: "Myelin sheaths prevent ion leakage, forcing voltage-gated Na⁺ depolarization waves to rapidly jump from one Node of Ranvier to the next in saltatory conduction, increasing nerve velocity up to 100+ m/s."
  },
  {
    id: "quiz_bio_003",
    palaceId: "palace_biology",
    conceptId: "concept_bio_003",
    question: "Which brain structure is primary for consolidating short-term memories into long-term spatial memories?",
    questionType: "multiple-choice",
    options: [
      "Cerebellum",
      "Hippocampus",
      "Medulla oblongata",
      "Occipital lobe"
    ],
    correctAnswerIndex: 1,
    explanation: "The hippocampus is the central limbic structure responsible for encoding and consolidating declarative and spatial memories (critical to the Method of Loci) via synaptic Long-Term Potentiation (LTP)."
  },
  {
    id: "quiz_bio_004",
    palaceId: "palace_biology",
    conceptId: "concept_bio_004",
    question: "Which anatomical structure acts as the intrinsic natural pacemaker of the human heart?",
    questionType: "multiple-choice",
    options: [
      "Atrioventricular (AV) node",
      "Sinoatrial (SA) node",
      "Bundle of His",
      "Purkinje fiber network"
    ],
    correctAnswerIndex: 1,
    explanation: "The Sinoatrial (SA) node, located in the right atrium, contains specialized autorhythmic pacemaker cells that generate spontaneous electrical impulses setting the resting heart rate."
  },
  {
    id: "quiz_bio_005",
    palaceId: "palace_biology",
    conceptId: "concept_bio_005",
    question: "What is the critical physiological role of pulmonary surfactant in human alveoli?",
    questionType: "multiple-choice",
    options: [
      "It filters dust particles before reaching blood vessels",
      "It lowers alveolar surface tension to prevent alveolar collapse during exhalation",
      "It chemically converts CO₂ into carbonic acid",
      "It increases airway resistance to regulate oxygen intake"
    ],
    correctAnswerIndex: 1,
    explanation: "Pulmonary surfactant (secreted by Type II alveolar cells) reduces water surface tension inside alveoli, preventing small air sacs from collapsing during exhalation (atelectasis) and reducing the muscular effort required to inflate lungs."
  },

  // =========================================================================
  // COMMUNITY TEST QUESTIONS
  // =========================================================================
  {
    id: "quiz_comm_q1",
    testId: "test_community_quantum",
    question: "What does Heisenberg's Uncertainty Principle state regarding quantum particles?",
    questionType: "multiple-choice",
    options: [
      "Position and linear momentum cannot both be simultaneously measured with arbitrary precision (Δx·Δp ≥ ℏ/2)",
      "Particles always decay into energy after a fixed time",
      "Wave functions can never be observed under any circumstance",
      "Electrons have infinite mass when moving near the speed of light"
    ],
    correctAnswerIndex: 0,
    explanation: "The principle states that the more precisely the position of some particle is determined, the less precisely its momentum can be known, set by Planck's reduced constant ℏ/2."
  },
  {
    id: "quiz_comm_q2",
    testId: "test_community_quantum",
    question: "What happens during quantum wave function collapse upon macroscopic measurement?",
    questionType: "multiple-choice",
    options: [
      "The superposition of eigenstates reduces to a single definite eigenvalue",
      "The particle is permanently annihilated into photons",
      "The spin of all entangled pairs is set to zero",
      "Entropy drops to absolute zero"
    ],
    correctAnswerIndex: 0,
    explanation: "Under the Copenhagen interpretation, physical measurement forces a quantum superposition into a single eigenstate corresponding to the measured observable."
  },
  {
    id: "quiz_comm_q3",
    testId: "test_community_quantum",
    question: "What fundamental relationship did Max Planck establish in black-body radiation (E = hf)?",
    questionType: "multiple-choice",
    options: [
      "Energy is quantized and directly proportional to electromagnetic frequency",
      "Photons travel faster than light in a vacuum",
      "Temperature is independent of radiated wavelength",
      "Mass and frequency are inversely squared"
    ],
    correctAnswerIndex: 0,
    explanation: "Max Planck showed that electromagnetic energy is emitted only in discrete quantized packets (quanta) with energy E = hf."
  },

  {
    id: "quiz_comm_cardio_1",
    testId: "test_community_cardio",
    question: "In cardiac electrophysiology, what causes the rapid Phase 0 depolarization in ventricular myocytes?",
    questionType: "multiple-choice",
    options: [
      "Rapid influx of Na⁺ through voltage-gated fast sodium channels",
      "Efflux of K⁺ through delayed rectifier channels",
      "Slow influx of Ca²⁺ through L-type calcium channels",
      "Active pumping by Na⁺/K⁺ ATPase"
    ],
    correctAnswerIndex: 0,
    explanation: "Fast voltage-gated Na⁺ channels open rapidly when the membrane reaches threshold potential (~ -70 mV), causing massive inward Na⁺ current driving Phase 0 spike."
  },
  {
    id: "quiz_comm_cardio_2",
    testId: "test_community_cardio",
    question: "What is the Frank-Starling Law of the heart?",
    questionType: "multiple-choice",
    options: [
      "Stroke volume increases in response to an increase in end-diastolic volume (preload)",
      "Heart rate decreases as blood pressure rises",
      "Left ventricle always ejects 100% of its blood volume",
      "Coronary flow only occurs during systolic contraction"
    ],
    correctAnswerIndex: 0,
    explanation: "The Frank-Starling mechanism states that greater ventricular filling (preload) stretches myocardial sarcomeres to optimal overlap, producing stronger contraction and greater stroke volume."
  },
  {
    id: "quiz_comm_cardio_3",
    testId: "test_community_cardio",
    question: "Why is the delay at the Atrioventricular (AV) node physiologically essential?",
    questionType: "multiple-choice",
    options: [
      "It allows atria to complete mechanical contraction and fill ventricles before ventricular systole",
      "It prevents cardiac muscle from tiring",
      "It reverses electrical polarity between left and right sides",
      "It cools down myocardial temperature"
    ],
    correctAnswerIndex: 0,
    explanation: "The ~0.1 second delay in AV nodal conduction ensures atria finish squeezing blood into ventricles before ventricular contraction begins."
  }
];

const customTests = [
  {
    id: "test_community_quantum",
    userId: "user_001",
    authorName: "Mayank Dixit",
    title: "⚛️ Quantum Mechanics & Wave-Particle Duality",
    description: "Community challenge covering uncertainty principles, wave function collapses, and Planck energy quantization.",
    isCommunity: true,
    palaceId: null,
    questionIds: ["quiz_comm_q1", "quiz_comm_q2", "quiz_comm_q3"],
    questionCount: 3,
    createdAt: "2026-09-10T12:00:00.000Z"
  },
  {
    id: "test_community_cardio",
    userId: "user_001",
    authorName: "Mayank Dixit",
    title: "🫀 Advanced Hemodynamics & Cardiac Electrophysiology",
    description: "Community challenge exploring Phase 0 action potentials, Frank-Starling preload curves, and AV node conduction delay.",
    isCommunity: true,
    palaceId: "palace_biology",
    questionIds: ["quiz_comm_cardio_1", "quiz_comm_cardio_2", "quiz_comm_cardio_3"],
    questionCount: 3,
    createdAt: "2026-09-10T12:30:00.000Z"
  }
];

const flashcards = [
  {
    id: "fc_demo_001",
    userId: "user_001",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_001",
    front: "What primary nuclear fusion cycle powers the core of our Sun?",
    back: "The Proton-Proton (p-p) Chain reaction, fusing 600M tons of hydrogen into helium every second at ~15 million Kelvin.",
    hint: "Think p-p chain at 15M Kelvin",
    tags: ["Astrophysics", "Solar Physics", "Fusion"],
    sm2: { repetitions: 2, easeFactor: 2.5, interval: 3, lastReviewed: "2026-09-08T09:00:00.000Z", nextReviewDate: "2026-09-11T09:00:00.000Z" },
    createdAt: "2026-09-01T10:00:00.000Z",
    updatedAt: "2026-09-08T09:00:00.000Z"
  },
  {
    id: "fc_demo_002",
    userId: "user_001",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_002",
    front: "How does the Earth's geodynamo shield life from cosmic radiation?",
    back: "Convective circulation of molten iron-nickel in the outer core generates a magnetic dipole field that deflects solar wind particles into the Van Allen belts.",
    hint: "Liquid outer core dynamo",
    tags: ["Geophysics", "Planetary Science", "Magnetosphere"],
    sm2: { repetitions: 1, easeFactor: 2.4, interval: 1, lastReviewed: "2026-09-09T10:00:00.000Z", nextReviewDate: "2026-09-10T10:00:00.000Z" },
    createdAt: "2026-09-01T10:30:00.000Z",
    updatedAt: "2026-09-09T10:00:00.000Z"
  },
  {
    id: "fc_demo_003",
    userId: "user_001",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_003",
    front: "Why does the Moon exhibit 1:1 synchronous tidal locking with Earth?",
    back: "Gravitational tidal friction dissipated rotational kinetic energy over eons until the rotational period matched the 27.3-day orbital period.",
    hint: "Tidal torque & 1:1 orbital resonance",
    tags: ["Lunar Science", "Orbital Mechanics"],
    sm2: { repetitions: 3, easeFactor: 2.6, interval: 6, lastReviewed: "2026-09-07T14:00:00.000Z", nextReviewDate: "2026-09-13T14:00:00.000Z" },
    createdAt: "2026-09-01T11:00:00.000Z",
    updatedAt: "2026-09-07T14:00:00.000Z"
  },
  {
    id: "fc_demo_004",
    userId: "user_001",
    palaceId: "palace_astronomy",
    conceptId: "concept_astro_005",
    front: "What is the Schwarzschild radius formula and its physical meaning?",
    back: "Rs = 2GM/c². It defines the event horizon of a non-rotating black hole where escape velocity equals the speed of light.",
    hint: "Rs = 2GM/c²",
    tags: ["General Relativity", "Black Holes"],
    sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
    createdAt: "2026-09-01T11:30:00.000Z",
    updatedAt: "2026-09-01T11:30:00.000Z"
  },
  {
    id: "fc_demo_005",
    userId: "user_001",
    palaceId: "palace_biology",
    conceptId: "concept_bio_001",
    front: "Why are GC base pairs thermally more stable than AT base pairs in DNA?",
    back: "Guanine and Cytosine form 3 complementary hydrogen bonds (G≡C), whereas Adenine and Thymine form only 2 hydrogen bonds (A=T).",
    hint: "3 H-bonds vs 2 H-bonds",
    tags: ["Genetics", "Molecular Biology"],
    sm2: { repetitions: 4, easeFactor: 2.55, interval: 12, lastReviewed: "2026-09-05T08:00:00.000Z", nextReviewDate: "2026-09-17T08:00:00.000Z" },
    createdAt: "2026-09-02T10:00:00.000Z",
    updatedAt: "2026-09-05T08:00:00.000Z"
  },
  {
    id: "fc_demo_006",
    userId: "user_001",
    palaceId: "palace_biology",
    conceptId: "concept_bio_002",
    front: "What enables saltatory conduction along myelinated neuron axons?",
    back: "Myelin sheaths prevent ion leakage, forcing voltage-gated Na⁺ depolarization waves to leap rapidly between unmyelinated Nodes of Ranvier (100+ m/s).",
    hint: "Nodes of Ranvier saltatory leaping",
    tags: ["Neuroscience", "Electrophysiology"],
    sm2: { repetitions: 2, easeFactor: 2.5, interval: 3, lastReviewed: "2026-09-08T11:00:00.000Z", nextReviewDate: "2026-09-11T11:00:00.000Z" },
    createdAt: "2026-09-02T10:30:00.000Z",
    updatedAt: "2026-09-08T11:00:00.000Z"
  },
  {
    id: "fc_demo_007",
    userId: "user_001",
    palaceId: "palace_biology",
    conceptId: "concept_bio_004",
    front: "What anatomical structure functions as the primary intrinsic pacemaker of the heart?",
    back: "The Sinoatrial (SA) Node in the right atrium, which spontaneously fires action potentials at ~60-100 bpm.",
    hint: "Sinoatrial node",
    tags: ["Cardiology", "Physiology"],
    sm2: { repetitions: 3, easeFactor: 2.5, interval: 6, lastReviewed: "2026-09-07T12:00:00.000Z", nextReviewDate: "2026-09-13T12:00:00.000Z" },
    createdAt: "2026-09-02T11:00:00.000Z",
    updatedAt: "2026-09-07T12:00:00.000Z"
  },
  {
    id: "fc_demo_008",
    userId: "user_001",
    palaceId: "palace_biology",
    conceptId: "concept_bio_005",
    front: "What is the critical physiological role of pulmonary surfactant in alveoli?",
    back: "It reduces surface tension at the air-water interface to prevent alveolar collapse (atelectasis) during end-expiration and reduces work of breathing.",
    hint: "Type II pneumocyte surfactant preventing atelectasis",
    tags: ["Pulmonology", "Physiology"],
    sm2: { repetitions: 1, easeFactor: 2.45, interval: 1, lastReviewed: "2026-09-09T15:00:00.000Z", nextReviewDate: "2026-09-10T15:00:00.000Z" },
    createdAt: "2026-09-02T11:30:00.000Z",
    updatedAt: "2026-09-09T15:00:00.000Z"
  }
];

const reviews = [
  { id: "rev_001", userId: "user_001", conceptId: "concept_astro_001", quality: 5, repetitions: 3, easeFactor: 2.5, interval: 6, reviewedAt: "2026-09-08T09:00:00.000Z" },
  { id: "rev_002", userId: "user_001", conceptId: "concept_bio_001", quality: 4, repetitions: 3, easeFactor: 2.5, interval: 6, reviewedAt: "2026-09-08T10:00:00.000Z" }
];

const seedExtensions = require("./seedExtensions");

function ensureBundleDefaults(palace) {
  if (!palace.visibility) palace.visibility = "private";
  if (!palace.shareToken) palace.shareToken = seedExtensions.makeShareToken(palace.id);
  if (palace.goal === undefined) palace.goal = "";
  if (!palace.targetLevel) palace.targetLevel = "intermediate";
  if (palace.enable3D === undefined) palace.enable3D = true;
  if (!Array.isArray(palace.tags)) palace.tags = palace.theme ? [palace.theme] : [];
  if (typeof palace.forkCount !== "number") palace.forkCount = 0;
  if (!palace.authorName) palace.authorName = palace.userId === "user_001" ? "Mayank Dixit" : "MemoraXR Scholar";
  return palace;
}

palaces.forEach(ensureBundleDefaults);

const mockStore = {
  users: [...users, ...seedExtensions.peerUsers],
  palaces: [...palaces, ...seedExtensions.globalBundles.map(ensureBundleDefaults)],
  concepts,
  decorations: [],
  quizQuestions,
  customTests,
  flashcards: [...flashcards, ...seedExtensions.globalFlashcards],
  testSubmissions: [],
  reviews,
  bundleNodes: [...seedExtensions.bundleNodes],
  graphEdges: [...seedExtensions.graphEdges],
  feynmanSessions: [],
  xpEvents: [],

  saveToFile() {
    try {
      const data = {
        users: this.users,
        palaces: this.palaces,
        concepts: this.concepts,
        decorations: this.decorations || [],
        quizQuestions: this.quizQuestions,
        customTests: this.customTests || [],
        flashcards: this.flashcards || [],
        testSubmissions: this.testSubmissions || [],
        reviews: this.reviews,
        bundleNodes: this.bundleNodes || [],
        graphEdges: this.graphEdges || [],
        feynmanSessions: this.feynmanSessions || [],
        xpEvents: this.xpEvents || []
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error("[MockStore] Failed to save store to file:", err);
    }
  },

  loadFromFile() {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, "utf-8");
        const data = JSON.parse(raw);
        if (Array.isArray(data.users) && data.users.length > 0) {
          // Strip legacy fake peer placeholders, static stat blocks, and duplicate user IDs/emails
          const seenIds = new Set();
          const seenEmails = new Set();
          const deduped = [];
          for (const u of data.users) {
            if (u.id === "user_peer_002" || u.id === "user_peer_003") continue;
            const cleaned = { ...u };
            delete cleaned.demoStreak;
            delete cleaned.xpPoints;
            delete cleaned.stats;
            if (cleaned.id === "user_001" || cleaned.name === "Alex Rivera") {
              cleaned.name = "Mayank Dixit";
              cleaned.email = "mayank@memoraxr.local";
            }
            const emailKey = (cleaned.email || "").toLowerCase();
            if (seenIds.has(cleaned.id) || (emailKey && seenEmails.has(emailKey))) continue;
            seenIds.add(cleaned.id);
            if (emailKey) seenEmails.add(emailKey);
            deduped.push(cleaned);
          }
          seedExtensions.peerUsers.forEach(peer => {
            if (!seenIds.has(peer.id)) {
              deduped.push(peer);
              seenIds.add(peer.id);
            }
          });
          this.users = deduped;
        }
        if (Array.isArray(data.palaces) && data.palaces.length > 0) {
          seedExtensions.globalBundles.forEach(gb => {
            if (!data.palaces.some(p => p.id === gb.id)) {
              data.palaces.push(gb);
            }
          });
          this.palaces = data.palaces.map(ensureBundleDefaults);
        }
        if (Array.isArray(data.concepts) && data.concepts.length > 0) this.concepts = data.concepts;
        if (Array.isArray(data.decorations)) this.decorations = data.decorations;
        if (Array.isArray(data.quizQuestions) && data.quizQuestions.length > 0) this.quizQuestions = data.quizQuestions;
        if (Array.isArray(data.customTests) && data.customTests.length > 0) this.customTests = data.customTests;
        if (Array.isArray(data.flashcards) && data.flashcards.length > 0) {
          seedExtensions.globalFlashcards.forEach(gf => {
            if (!data.flashcards.some(f => f.id === gf.id)) {
              data.flashcards.push(gf);
            }
          });
          this.flashcards = data.flashcards;
        }
        if (Array.isArray(data.testSubmissions)) this.testSubmissions = data.testSubmissions;
        if (Array.isArray(data.reviews)) this.reviews = data.reviews;

        if (Array.isArray(data.bundleNodes) && data.bundleNodes.length > 0) {
          this.bundleNodes = data.bundleNodes;
        } else {
          this.bundleNodes = [...seedExtensions.bundleNodes];
        }
        if (Array.isArray(data.graphEdges) && data.graphEdges.length > 0) {
          this.graphEdges = data.graphEdges;
        } else {
          this.graphEdges = [...seedExtensions.graphEdges];
        }
        if (Array.isArray(data.feynmanSessions)) this.feynmanSessions = data.feynmanSessions;
        if (Array.isArray(data.xpEvents)) this.xpEvents = data.xpEvents;

        console.log(`[MockStore] Successfully loaded persistent store from ${STORE_PATH}`);
        return;
      }
    } catch (err) {
      console.warn("[MockStore] Could not load store.json, using defaults:", err.message);
    }
    // Initialize file with default data if not present
    this.saveToFile();
  }
};

// Initial load
mockStore.loadFromFile();
// Ensure updated defaults are written
mockStore.saveToFile();

module.exports = mockStore;

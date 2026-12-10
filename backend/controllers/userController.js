const bcrypt = require("bcryptjs");
const db = require("../config/db");
const mockStore = require("../services/mockStore");
const { signToken } = require("../middleware/auth");
const { calculateUserTelemetry } = require("../services/statsService");

/**
 * Starter rooms template generator
 * Clones initial Astronomy & Biology palaces + concepts for a newly registered user
 */
function seedStarterPalacesForUser(userId) {
  const astroPalaceId = `palace_${userId}_astro`;
  const bioPalaceId = `palace_${userId}_bio`;

  const userPalaces = [
    {
      id: astroPalaceId,
      userId,
      name: "Astronomy & Deep Space Observatory",
      description: "Explore solar fusion, orbital mechanics, planetary rings, and extreme spacetime singularities through high-fidelity cosmological 3D models.",
      theme: "astronomy",
      nextRoomId: bioPalaceId,
      prevRoomId: null,
      roomWidth: 18,
      roomDepth: 12,
      roomHeight: 3.2,
      floorColor: "#C8A97A",
      wallColor: "#EDE5D5",
      ceilColor: "#F7F4EE",
      trimColor: "#8B6B4A",
      conceptCount: 5,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: bioPalaceId,
      userId,
      name: "Biology & Cellular Anatomy Lab",
      description: "Master genetics, neural action potentials, brain hemispheres, and cardiopulmonary physiology using realistic biological 3D structures.",
      theme: "biology",
      nextRoomId: null,
      prevRoomId: astroPalaceId,
      roomWidth: 18,
      roomDepth: 12,
      roomHeight: 3.2,
      floorColor: "#BFA882",
      wallColor: "#E0E8DC",
      ceilColor: "#F5F5F0",
      trimColor: "#6B7D5C",
      conceptCount: 5,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  // Base concepts
  const astroConcepts = [
    {
      id: `concept_${userId}_astro_001`,
      palaceId: astroPalaceId,
      userId,
      title: "The Sun: Nuclear Fusion & Solar Corona",
      mnemonic: "The 15-Million-Kelvin Hydrogen Reactor at the Solar Core",
      location: "entrance",
      modelUrl: "assets/models/astronomy/Sun_1_1391000.glb",
      modelScale: { x: 0.0008, y: 0.0008, z: 0.0008 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: -6, y: 0, z: 0 },
      description: "The Sun is a G-type yellow dwarf star generating energy via proton-proton chain thermonuclear fusion in its core, converting 600 million metric tons of hydrogen into helium every second. Its outermost atmosphere (the corona) reaches millions of degrees Kelvin due to magnetic reconnection.",
      notes: "Core Temp: 1.57×10⁷ K | Solar luminosity: 3.828×10²⁶ W | Corona heating mystery solved primarily by magnetic Alfvén waves.",
      tags: ["Astrophysics", "Solar Physics", "Nuclear Fusion"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_astro_002`,
      palaceId: astroPalaceId,
      userId,
      title: "Earth: Geodynamo & Planetary Magnetosphere",
      mnemonic: "The Molten Iron Dynamo Shielding Life from Solar Wind",
      location: "desk",
      modelUrl: "assets/models/astronomy/free_3d_earth_model.glb",
      modelScale: { x: 0.45, y: 0.45, z: 0.45 },
      modelRotation: { x: 0, y: 23.5, z: 0 },
      position: { x: -3, y: 0, z: 0 },
      description: "Earth's liquid iron-nickel outer core generates a massive geodynamo magnetic field that deflects lethal solar wind particles and cosmic rays into the Van Allen radiation belts, preserving the atmosphere and making sustained surface life possible.",
      notes: "Axial tilt: 23.44° causing seasons | Atmosphere: 78% N₂, 21% O₂ | Average orbital velocity: 29.78 km/s.",
      tags: ["Geophysics", "Planetary Science", "Magnetosphere"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_astro_003`,
      palaceId: astroPalaceId,
      userId,
      title: "The Moon: Tidal Locking & Lunar Regolith",
      mnemonic: "Synchronous Orbit & The Helium-3 Silicate Crust",
      location: "bookshelf",
      modelUrl: "assets/models/astronomy/the_moon.glb",
      modelScale: { x: 0.003, y: 0.003, z: 0.003 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 0, z: 0 },
      description: "Earth's Moon is tidally locked in synchronous rotation, showing only one hemisphere. Its surface is covered in pulverized basaltic regolith formed by billions of years of micrometeorite impacts, preserving solar wind implanted isotopes.",
      notes: "Orbital period: 27.3 days | Surface gravity: 1.62 m/s² (16.6% of Earth) | Regolith contains unoxidized iron and Helium-3.",
      tags: ["Lunar Geology", "Orbital Mechanics", "Tidal Forces"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_astro_004`,
      palaceId: astroPalaceId,
      userId,
      title: "Saturn: Ring Mechanics & Polar Hexagon",
      mnemonic: "Roche Limit Water-Ice Rings & Atmospheric Jet Streams",
      location: "table",
      modelUrl: "assets/models/astronomy/saturn.glb",
      modelScale: { x: 0.0006, y: 0.0006, z: 0.0006 },
      modelRotation: { x: 15, y: 45, z: 0 },
      position: { x: 3, y: 0, z: 0 },
      description: "Saturn is a gas giant famous for its extensive ring system composed of 99% pure water ice particles ranging from micrometers to meters in size, held within its tidal Roche limit. Its north pole features a persistent hexagonal jet stream cloud pattern.",
      notes: "Mean density: 0.687 g/cm³ (floats in water) | Ring span: 282,000 km across, yet only ~10 meters thick on average.",
      tags: ["Gas Giants", "Ring Systems", "Planetary Atmospheres"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_astro_005`,
      palaceId: astroPalaceId,
      userId,
      title: "Supermassive Black Hole: Event Horizon & General Relativity",
      mnemonic: "The Schwarzschild Horizon: Where Escape Velocity Exceeds the Speed of Light",
      location: "window",
      modelUrl: "assets/models/astronomy/black_hole.glb",
      modelScale: { x: 0.00008, y: 0.00008, z: 0.00008 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: 6, y: 0, z: 0 },
      description: "A black hole is a region of spacetime exhibiting such strong gravitational curvature that no particles or electromagnetic radiation can escape past the Schwarzschild radius (event horizon). Matter swirling into the accretion disk undergoes extreme relativistic friction, emitting high-energy X-rays.",
      notes: "Schwarzschild radius Rs = 2GM/c² | Accretion disk Doppler beaming | Hawking radiation causes quantum evaporation.",
      tags: ["General Relativity", "Black Holes", "High Energy Physics"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  const bioConcepts = [
    {
      id: `concept_${userId}_bio_001`,
      palaceId: bioPalaceId,
      userId,
      title: "DNA Double Helix: Molecular Base Pairing & Replication",
      mnemonic: "Watson-Crick Hydrogen-Bonded Antiparallel Ladder",
      location: "entrance",
      modelUrl: "assets/models/biology/dna.glb",
      modelScale: { x: 0.001, y: 0.001, z: 0.001 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: -6, y: 0, z: 0 },
      description: "Deoxyribonucleic acid (DNA) stores genetic instructions in a right-handed B-form double helix of antiparallel polynucleotide strands. Complementary nitrogenous bases pair via specific hydrogen bonds: Adenine pairs with Thymine (2 H-bonds) and Guanine pairs with Cytosine (3 H-bonds).",
      notes: "Helix diameter: 2.0 nm | Pitch: 3.4 nm per 10 base pairs | DNA Polymerase III synthesizes 5' to 3'.",
      tags: ["Molecular Biology", "Genetics", "Biochemistry"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_bio_002`,
      palaceId: bioPalaceId,
      userId,
      title: "Eukaryotic Animal Cell: Organelle Specialization",
      mnemonic: "The ATP Powerhouse, Endomembrane Transport & Nucleus Command",
      location: "desk",
      modelUrl: "assets/models/biology/animal_cell.glb",
      modelScale: { x: 0.0015, y: 0.0015, z: 0.0015 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: -3, y: 0, z: 0 },
      description: "The eukaryotic cell compartmentalizes metabolic functions into membrane-bound organelles. Mitochondria generate ATP via oxidative phosphorylation, the rough ER synthesizes membrane/secretory proteins, the Golgi apparatus modifies and sorts proteins, and lysosomes execute autophagy.",
      notes: "Fluid mosaic lipid bilayer with cholesterol | Endosymbiotic origin of mitochondria (double membrane + circular mtDNA).",
      tags: ["Cell Biology", "Cytology", "Bioenergetics"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_bio_003`,
      palaceId: bioPalaceId,
      userId,
      title: "Human Brain: Cortical Lobes & Hippocampal Memory Formation",
      mnemonic: "Frontal Executive, Temporal Locus & Hippocampal Synaptic LTP",
      location: "bookshelf",
      modelUrl: "assets/models/biology/brain.glb",
      modelScale: { x: 0.0012, y: 0.0012, z: 0.0012 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 0, z: 0 },
      description: "The human cerebrum consists of two hemispheres divided into four lobes (frontal, parietal, temporal, occipital). The hippocampus in the medial temporal lobe is essential for consolidating short-term memory into long-term spatial cognitive maps.",
      notes: "86 billion neurons with ~100 trillion synapses | Long-Term Potentiation (LTP) mediated by NMDA/AMPA glutamate receptors.",
      tags: ["Neuroscience", "Neuroanatomy", "Memory Formation"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_bio_004`,
      palaceId: bioPalaceId,
      userId,
      title: "Human Heart: Cardiac Conduction & Hemodynamics",
      mnemonic: "Sinoatrial Pacemaker & The Dual-Loop Circulatory Pump",
      location: "table",
      modelUrl: "assets/models/biology/heart.glb",
      modelScale: { x: 0.0006, y: 0.0006, z: 0.0006 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: 3, y: 0, z: 0 },
      description: "The human heart is a four-chambered myogenic muscular pump. Deoxygenated blood returns via the vena cava into the right atrium/ventricle and is pumped through the pulmonary circuit, while oxygenated blood from the lungs enters the left atrium/ventricle and is ejected through the aorta.",
      notes: "Normal cardiac output ~5.0 L/min | Cardiac cycle: Systole (contraction) vs Diastole (filling) | SA node fires ~60-100 bpm.",
      tags: ["Cardiovascular Physiology", "Human Anatomy", "Hemodynamics"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: `concept_${userId}_bio_005`,
      palaceId: bioPalaceId,
      userId,
      title: "Bacteriophage T4: Viral Architecture & Lytic Injection",
      mnemonic: "Icosahedral Capsid, Contractile Sheath & Genomic Injection",
      location: "window",
      modelUrl: "assets/models/biology/virus.glb",
      modelScale: { x: 0.001, y: 0.001, z: 0.001 },
      modelRotation: { x: 0, y: 0, z: 0 },
      position: { x: 6, y: 0, z: 0 },
      description: "Bacteriophage T4 is a myovirus that infects Escherichia coli. It possesses an icosahedral head packaging linear dsDNA, a contractile tail sheath, and baseplate tail fibers that specifically bind LPS receptors on the outer bacterial membrane, mechanically injecting its genome.",
      notes: "Capsid diameter ~85 nm | Contractile sheath acts like a nano-syringe | Undergoes strict lytic cycle producing ~100-200 progeny.",
      tags: ["Virology", "Microbiology", "Molecular Machines"],
      sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];

  // Append to mockStore
  if (!mockStore.palaces) mockStore.palaces = [];
  if (!mockStore.concepts) mockStore.concepts = [];

  mockStore.palaces.push(...userPalaces);
  mockStore.concepts.push(...astroConcepts, ...bioConcepts);

  if (mockStore.saveToFile) mockStore.saveToFile();
}

/**
 * Register a new user account
 */
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Full Name is required." });
    }

    if (!email || !email.includes("@")) {
      return res.status(400).json({ success: false, message: "A valid email address is required." });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!mockStore.users) mockStore.users = [];

    // Check if email already registered
    const existing = mockStore.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: "An account with this email already exists. Please sign in." });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const userId = `user_${Date.now()}`;
    const newUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanName)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    mockStore.users.push(newUser);

    // Seed private starter 3D rooms & concepts specifically for this user
    seedStarterPalacesForUser(userId);

    // Persist to store.json
    if (mockStore.saveToFile) mockStore.saveToFile();

    const token = signToken(newUser);
    const telemetry = calculateUserTelemetry(userId);

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        avatar: newUser.avatar,
        stats: telemetry
      }
    });
  } catch (error) {
    console.error("[UserController.register]", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to register account." });
  }
};

/**
 * Log in to an existing user account
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!mockStore.users) mockStore.users = [];

    let user = mockStore.users.find(u => u.email.toLowerCase() === cleanEmail);

    // Handle demo account fallback if password matches demo12345 (never create duplicate user_001)
    if (!user && (cleanEmail === "mayank@memoraxr.local" || cleanEmail === "alex@memoraxr.local" || cleanEmail === "demo@memoraxr.local")) {
      user = mockStore.users.find(u => u.id === "user_001");
    }
    if (!user && (cleanEmail === "mayank@memoraxr.local" || cleanEmail === "alex@memoraxr.local" || cleanEmail === "demo@memoraxr.local")) {
      const demoPass = "demo12345";
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(demoPass, salt);
      user = {
        id: "user_001",
        name: "Mayank Dixit",
        email: "mayank@memoraxr.local",
        passwordHash: hash,
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
        createdAt: "2026-08-01T08:00:00.000Z"
      };
      mockStore.users.push(user);
      if (mockStore.saveToFile) mockStore.saveToFile();
    }

    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    // Compare password
    let isMatch = false;
    if (user.passwordHash) {
      isMatch = await bcrypt.compare(password, user.passwordHash);
    } else if (password === "demo12345") {
      // Legacy user without hash
      isMatch = true;
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(password, salt);
      if (mockStore.saveToFile) mockStore.saveToFile();
    }

    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const token = signToken(user);
    const telemetry = calculateUserTelemetry(user.id);

    return res.json({
      success: true,
      message: "Signed in successfully!",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        stats: telemetry
      }
    });
  } catch (error) {
    console.error("[UserController.login]", error);
    return res.status(500).json({ success: false, message: error.message || "Login failed." });
  }
};

/**
 * Get authenticated user's profile and live telemetry
 */
exports.getMe = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = mockStore.users.find(u => u.id === userId) || mockStore.users[0];

    if (!user) {
      return res.status(404).json({ success: false, message: "User profile not found." });
    }

    const telemetry = calculateUserTelemetry(user.id);

    return res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        createdAt: user.createdAt,
        stats: telemetry
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Update authenticated user profile
 */
exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, avatar } = req.body;
    const user = mockStore.users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    if (name && name.trim()) user.name = name.trim();
    if (avatar && avatar.trim()) user.avatar = avatar.trim();
    user.updatedAt = new Date().toISOString();

    if (mockStore.saveToFile) mockStore.saveToFile();

    const telemetry = calculateUserTelemetry(user.id);

    return res.json({
      success: true,
      message: "Profile updated successfully!",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        stats: telemetry
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get public profile by ID
 */
exports.getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = mockStore.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const telemetry = calculateUserTelemetry(user.id);

    return res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        stats: telemetry
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

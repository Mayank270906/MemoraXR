/**
 * MemoraXR Method of Loci Walkthrough Tour Controller
 */

const Walkthrough = {
  active: false,
  currentIndex: 0,
  concepts: [],

  startTour(concepts) {
    if (!concepts || concepts.length === 0) {
      App.showToast("No 3D concepts available in this room to tour.", "error");
      return;
    }

    this.concepts = concepts;
    this.currentIndex = 0;
    this.active = true;

    const tourBar = document.getElementById("walkthrough-bar");
    if (tourBar) tourBar.style.display = "flex";

    this.goToStep(0);
  },

  goToStep(index) {
    if (index < 0 || index >= this.concepts.length) return;
    this.currentIndex = index;

    const concept = this.concepts[index];
    const locusNum = concept.location ? `${concept.location}` : `${index + 1}`;
    const stepLabel = document.getElementById("walkthrough-step-label");
    if (stepLabel) {
      stepLabel.textContent = `Locus ${locusNum} (${index + 1} of ${this.concepts.length}): ${concept.title}`;
    }

    const cameraRig = document.getElementById("camera-rig");
    if (cameraRig) {
      if (concept.location && Palace.lociPositions[concept.location]) {
        const target = Palace.lociPositions[concept.location].cameraTarget;
        cameraRig.setAttribute("position", `${target.x} ${target.y} ${target.z}`);
      } else if (concept.position) {
        cameraRig.setAttribute("position", `${concept.position.x} 1.6 ${concept.position.z + 2.5}`);
      }
    }

    // Display Concept HUD
    Hotspots.displayHUD(concept);
  },

  next() {
    if (this.currentIndex < this.concepts.length - 1) {
      this.goToStep(this.currentIndex + 1);
    } else {
      App.showToast("🎉 You've reached the end of the 3D Room tour!", "success");
    }
  },

  prev() {
    if (this.currentIndex > 0) {
      this.goToStep(this.currentIndex - 1);
    }
  },

  stopTour() {
    this.active = false;
    const tourBar = document.getElementById("walkthrough-bar");
    if (tourBar) tourBar.style.display = "none";
    Hotspots.closeHUD();
  }
};

window.Walkthrough = Walkthrough;

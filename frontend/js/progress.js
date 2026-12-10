/**
 * MemoraXR Learning Progress & Telemetry Controller
 * 100% Real, Dynamic Data based on SM-2 Spaced Repetition and 100% Test Mastery
 */

const Progress = {
  async loadProgress() {
    try {
      const userRes = await API.getMe().catch(() => API.getUser());
      const dueRes = await API.getDueReviews().catch(() => ({ dueConcepts: [] }));

      const user = userRes.user || {};
      const stats = user.stats || {};
      const dueConcepts = dueRes.dueConcepts || [];

      // Update Metric Values
      const retentionElem = document.getElementById("progress-retention-rate");
      const streakElem = document.getElementById("progress-streak");
      const masteredElem = document.getElementById("progress-mastered-count");
      const dueElem = document.getElementById("progress-due-count");
      const xpElem = document.getElementById("progress-xp-points");
      const dueListContainer = document.getElementById("progress-due-list");

      if (retentionElem) {
        retentionElem.textContent = `${stats.retentionRate !== undefined ? stats.retentionRate : 100}%`;
      }
      if (streakElem) {
        streakElem.textContent = stats.streakLabel || `${stats.streak || 0} Days`;
      }
      if (masteredElem) {
        const mastered = stats.masteredCount !== undefined ? stats.masteredCount : 0;
        const total = stats.totalConcepts !== undefined ? stats.totalConcepts : 0;
        masteredElem.textContent = `${mastered} / ${total} Mastered`;
      }
      if (dueElem) {
        dueElem.textContent = stats.dueReviewsCount !== undefined ? stats.dueReviewsCount : dueConcepts.length;
      }
      if (xpElem) {
        xpElem.textContent = `${stats.xpPoints || 0} XP (Lv. ${stats.level || 1})`;
      }

      if (typeof Leaderboard !== "undefined") {
        Leaderboard.loadLeaderboard();
      }

      // Populate Due Concepts List
      if (dueListContainer) {
        if (dueConcepts.length === 0) {
          dueListContainer.innerHTML = `
            <div style="text-align: center; padding: 2rem 1rem; color: var(--text-muted);">
              <div style="font-size: 2rem; margin-bottom: 0.5rem;">🎉</div>
              <p style="font-weight: 600; color: var(--text-primary);">All caught up on spaced repetition!</p>
              <p style="font-size: 0.85rem; margin-top: 0.25rem;">No reviews are currently due based on your SM-2 intervals.</p>
            </div>
          `;
        } else {
          dueListContainer.innerHTML = dueConcepts.map(c => `
            <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-input); padding: 0.85rem 1rem; border-radius: 10px; margin-bottom: 0.6rem; border: 1px solid var(--border-subtle); flex-wrap: wrap; gap: 0.5rem;">
              <div>
                <div style="font-weight: 600; color: var(--text-primary);">${c.title}</div>
                <div style="font-size: 0.8rem; color: var(--text-secondary);">
                  Locus: ${String(c.location || 'Entrance').toUpperCase()} • SM-2 Interval: ${c.sm2?.interval || 0}d
                </div>
              </div>
              <button class="btn btn-sm btn-outline-cyan" onclick="App.startSpecificQuiz('${c.id}')">⚡ Test Recall</button>
            </div>
          `).join("");
        }
      }
    } catch (err) {
      console.error("[Progress] Failed to load telemetry:", err);
    }
  }
};

window.Progress = Progress;

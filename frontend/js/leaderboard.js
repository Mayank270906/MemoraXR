/**
 * MemoraXR Rankings & Leaderboard Controller (Streak + XP Points)
 */

const Leaderboard = {
  currentSort: "composite",

  init() {
    document.querySelectorAll("[data-lb-sort]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.currentSort = btn.getAttribute("data-lb-sort");
        document.querySelectorAll("[data-lb-sort]").forEach(b => {
          b.classList.toggle("active", b === btn);
        });
        this.loadLeaderboard();
      });
    });
  },

  async loadLeaderboard() {
    const container = document.getElementById("progress-leaderboard-body");
    if (!container) return;

    try {
      const res = await API.getLeaderboard(this.currentSort);
      const rows = res.rankings || [];
      if (!rows.length) {
        container.innerHTML = `<tr><td colspan="6" style="color:var(--text-muted);">No learners ranked yet.</td></tr>`;
        return;
      }

      container.innerHTML = rows.map(r => `
        <tr class="${r.isCurrentUser ? "lb-row-me" : ""}">
          <td><strong>#${r.rank}</strong></td>
          <td>
            ${Workspace.escapeHtml(r.name)}
            ${r.isCurrentUser ? `<span class="tag-badge" style="margin-left:0.35rem;">You</span>` : ""}
          </td>
          <td>Lv. ${r.level}</td>
          <td>${r.streakLabel}</td>
          <td>${r.xpPoints} XP</td>
          <td><strong>${r.rankScore}</strong></td>
        </tr>
      `).join("");
    } catch (err) {
      container.innerHTML = `<tr><td colspan="6" style="color:var(--danger);">Failed to load rankings: ${Workspace.escapeHtml(err.message)}</td></tr>`;
    }
  }
};

window.Leaderboard = Leaderboard;

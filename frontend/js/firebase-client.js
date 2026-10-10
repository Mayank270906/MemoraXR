/**
 * MemoraXR Authentication Client Layer
 * Handles session state, real API authentication tokens, and profile synchronization
 */

const FirebaseClient = {
  currentUser: null,

  async init() {
    // Check if token and cached user exist
    const token = API.getToken();
    const savedUser = localStorage.getItem("memoraxr_user");

    if (token) {
      try {
        const res = await API.getMe();
        if (res && res.user) {
          this.currentUser = res.user;
          localStorage.setItem("memoraxr_user", JSON.stringify(res.user));
          window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user: res.user } }));
          return;
        }
      } catch (err) {
        console.warn("[AuthClient] Token validation failed, clearing session:", err.message);
        this.logout();
      }
    } else if (savedUser) {
      try {
        this.currentUser = JSON.parse(savedUser);
      } catch (_) {
        this.currentUser = null;
      }
    }
  },

  async login(email, password) {
    if (!email || !password) {
      throw new Error("Please enter both email and password.");
    }

    const res = await API.login(email, password);
    if (!res || !res.user) {
      throw new Error(res.message || "Failed to log in.");
    }

    this.currentUser = res.user;
    localStorage.setItem("memoraxr_user", JSON.stringify(res.user));
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user: res.user } }));
    return res.user;
  },

  async register(name, email, password) {
    if (!name || !email || !password || password.length < 6) {
      throw new Error("Please complete all fields (password min 6 characters).");
    }

    const res = await API.register(name, email, password);
    if (!res || !res.user) {
      throw new Error(res.message || "Failed to register account.");
    }

    this.currentUser = res.user;
    localStorage.setItem("memoraxr_user", JSON.stringify(res.user));
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user: res.user } }));
    return res.user;
  },

  async logout() {
    this.currentUser = null;
    API.clearToken();
    localStorage.removeItem("memoraxr_user");
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user: null } }));
  },

  getCurrentUser() {
    return this.currentUser;
  },

  async refreshProfile() {
    try {
      const res = await API.getMe();
      if (res && res.user) {
        this.currentUser = res.user;
        localStorage.setItem("memoraxr_user", JSON.stringify(res.user));
        window.dispatchEvent(new CustomEvent('auth-changed', { detail: { user: res.user } }));
        return res.user;
      }
    } catch (_) {}
    return this.currentUser;
  }
};

window.FirebaseClient = FirebaseClient;

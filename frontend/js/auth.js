/**
 * MemoraXR Authentication Controller
 */

const Auth = {
  init() {
    this.bindEvents();
    this.checkInitialState();

    window.addEventListener("auth-changed", (e) => {
      this.updateNavbarUser(e.detail?.user);
    });

    window.addEventListener("auth-expired", () => {
      App.showToast("Your session has expired. Please sign in again.", "warning");
      this.logout();
    });
  },

  bindEvents() {
    // Auth Tabs
    const tabLogin = document.getElementById("tab-login");
    const tabRegister = document.getElementById("tab-register");
    const formLogin = document.getElementById("form-login");
    const formRegister = document.getElementById("form-register");

    if (tabLogin && tabRegister) {
      tabLogin.addEventListener("click", () => {
        tabLogin.classList.add("active");
        tabRegister.classList.remove("active");
        if (formLogin) formLogin.style.display = "block";
        if (formRegister) formRegister.style.display = "none";
      });

      tabRegister.addEventListener("click", () => {
        tabRegister.classList.add("active");
        tabLogin.classList.remove("active");
        if (formLogin) formLogin.style.display = "none";
        if (formRegister) formRegister.style.display = "block";
      });
    }

    // Login Form Submit
    if (formLogin) {
      formLogin.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("login-email").value.trim();
        const password = document.getElementById("login-password").value;
        const btn = formLogin.querySelector("button[type='submit']");

        try {
          btn.disabled = true;
          btn.textContent = "Signing In...";
          await FirebaseClient.login(email, password);
          App.showToast("Signed in successfully!", "success");
          App.navigateTo("dashboard");
        } catch (err) {
          App.showToast(err.message, "error");
        } finally {
          btn.disabled = false;
          btn.textContent = "Sign In";
        }
      });
    }

    // Register Form Submit
    if (formRegister) {
      formRegister.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("reg-name").value.trim();
        const email = document.getElementById("reg-email").value.trim();
        const password = document.getElementById("reg-password").value;
        const confirmPass = document.getElementById("reg-confirm-password").value;
        const btn = formRegister.querySelector("button[type='submit']");

        if (password !== confirmPass) {
          App.showToast("Passwords do not match!", "error");
          return;
        }

        try {
          btn.disabled = true;
          btn.textContent = "Creating Account...";
          await FirebaseClient.register(name, email, password);
          App.showToast("Account created successfully! Welcome to MemoraXR!", "success");
          App.navigateTo("dashboard");
        } catch (err) {
          App.showToast(err.message, "error");
        } finally {
          btn.disabled = false;
          btn.textContent = "Create Account";
        }
      });
    }

    // Demo Account Quick Login
    const demoBtn = document.getElementById("btn-demo-login");
    if (demoBtn) {
      demoBtn.addEventListener("click", async () => {
        try {
          await FirebaseClient.login("mayank@memoraxr.local", "demo12345");
          App.showToast("Signed in as Demo Scientist (Mayank Dixit)!", "success");
          App.navigateTo("dashboard");
        } catch (err) {
          App.showToast(err.message, "error");
        }
      });
    }

    // Logout Button
    const logoutBtn = document.getElementById("btn-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => this.logout());
    }
  },

  async logout() {
    await FirebaseClient.logout();
    this.updateNavbarUser(null);
    App.showToast("Logged out successfully.", "info");
    App.navigateTo("auth");
  },

  checkInitialState() {
    const user = FirebaseClient.getCurrentUser();
    if (user) {
      this.updateNavbarUser(user);
    }
  },

  updateNavbarUser(user) {
    const userBadge = document.getElementById("nav-user-badge");
    const userName = document.getElementById("nav-user-name");
    const userAvatar = document.getElementById("nav-user-avatar");

    if (userBadge && userName) {
      if (user) {
        userBadge.style.display = "flex";
        userName.textContent = user.name || user.email.split("@")[0];
        if (userAvatar) {
          userAvatar.src = user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(user.name || 'User')}`;
        }
      } else {
        userBadge.style.display = "none";
      }
    }
  }
};

window.Auth = Auth;

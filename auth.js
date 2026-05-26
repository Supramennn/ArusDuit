/* ============================================================
   ArusDuit — Auth Logic
   Client-side validation, Supabase auth integration, demo mode
   ============================================================ */

(function () {
  "use strict";

  // ---- Supabase config ----
  const config = window.ARUSDUIT_SUPABASE_CONFIG || {};
  const SUPABASE_URL = config.url || "";
  const SUPABASE_ANON_KEY = config.anonKey || "";
  const USE_SUPABASE = !!(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
  let supabase = null;

  if (USE_SUPABASE) {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  // ---- Helpers ----

  function $(selector) {
    return document.querySelector(selector);
  }

  function setError(groupId, show) {
    const group = document.getElementById(groupId);
    if (!group) return;
    if (show) {
      group.classList.add("has-error");
      const input = group.querySelector("input");
      if (input) input.classList.add("is-error");
    } else {
      group.classList.remove("has-error");
      const input = group.querySelector("input");
      if (input) input.classList.remove("is-error");
    }
  }

  function showMessage(type, text) {
    const msg = $("#authMessage");
    if (!msg) return;
    msg.className = `auth-message is-${type}`;
    msg.textContent = text;
    msg.style.display = "block";
  }

  function hideMessage() {
    const msg = $("#authMessage");
    if (!msg) return;
    msg.style.display = "none";
    msg.className = "auth-message";
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function getPasswordStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 2) return { level: "weak", text: "Lemah — tambahkan huruf besar, angka, atau simbol" };
    if (score <= 3) return { level: "medium", text: "Cukup — bisa lebih kuat lagi" };
    return { level: "strong", text: "Kuat — password bagus!" };
  }

  function setLoading(buttonId, loading) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    if (loading) {
      btn.classList.add("is-loading");
      btn.disabled = true;
    } else {
      btn.classList.remove("is-loading");
      btn.disabled = false;
    }
  }

  // ---- Demo Mode Auth ----

  const DEMO_STORAGE_KEY = "arusduit-auth";

  function demoGetUsers() {
    try {
      return JSON.parse(localStorage.getItem("arusduit-users") || "[]");
    } catch {
      return [];
    }
  }

  function demoSaveUsers(users) {
    localStorage.setItem("arusduit-users", JSON.stringify(users));
  }

  function demoSignUp(name, email, password) {
    const users = demoGetUsers();
    if (users.find((u) => u.email === email.toLowerCase())) {
      return { error: "Email sudah terdaftar. Silakan masuk." };
    }
    const user = {
      id: "user-" + Date.now(),
      full_name: name,
      email: email.toLowerCase(),
      password: password,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    demoSaveUsers(users);
    return { user, error: null };
  }

  function demoSignIn(email, password) {
    const users = demoGetUsers();
    const user = users.find(
      (u) => u.email === email.toLowerCase() && u.password === password
    );
    if (!user) {
      return { error: "Email atau password salah." };
    }
    const session = {
      user: { id: user.id, full_name: user.full_name, email: user.email },
      expires_at: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(session));
    return { session, error: null };
  }

  function demoGetSession() {
    try {
      const session = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY));
      if (session && session.expires_at > Date.now()) return session;
      localStorage.removeItem(DEMO_STORAGE_KEY);
      return null;
    } catch {
      return null;
    }
  }

  function demoSignOut() {
    localStorage.removeItem(DEMO_STORAGE_KEY);
  }

  function demoLoginAsDemo() {
    const session = {
      user: { id: "demo-user", full_name: "Demo User", email: "demo@arusduit.app" },
      expires_at: Date.now() + 24 * 60 * 60 * 1000,
    };
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(session));
  }

  // ---- Password Toggle ----

  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inputId = btn.dataset.togglePassword;
      const input = document.getElementById(inputId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      const eyeOpen = btn.querySelector(".eye-open");
      const eyeClosed = btn.querySelector(".eye-closed");
      if (eyeOpen) eyeOpen.style.display = isPassword ? "none" : "block";
      if (eyeClosed) eyeClosed.style.display = isPassword ? "block" : "none";
      btn.setAttribute(
        "aria-label",
        isPassword ? "Sembunyikan password" : "Tampilkan password"
      );
    });
  });

  // ---- Password Strength Indicator (Sign Up only) ----

  const signupPassword = $("#signupPassword");
  const strengthBar = $("#passwordStrength");
  const strengthFill = $("#strengthFill");
  const strengthText = $("#strengthText");

  if (signupPassword && strengthBar) {
    signupPassword.addEventListener("input", () => {
      const value = signupPassword.value;
      if (!value) {
        strengthBar.style.display = "none";
        return;
      }
      strengthBar.style.display = "block";
      const result = getPasswordStrength(value);
      strengthFill.setAttribute("data-level", result.level);
      strengthText.textContent = result.text;
    });
  }

  // ---- Sign In Form ----

  const signinForm = $("#signinForm");
  if (signinForm) {
    // If already logged in, redirect
    if (USE_SUPABASE && supabase) {
      supabase.auth.getUser().then(({ data }) => {
        if (data?.user) window.location.href = "index.html";
      });
    } else if (demoGetSession()) {
      window.location.href = "index.html";
      return;
    }

    signinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideMessage();

      const email = $("#signinEmail").value.trim();
      const password = $("#signinPassword").value;

      // Validate
      let hasError = false;
      setError("emailGroup", false);
      setError("passwordGroup", false);

      if (!email || !isValidEmail(email)) {
        setError("emailGroup", true);
        hasError = true;
      }
      if (!password) {
        setError("passwordGroup", true);
        hasError = true;
      }
      if (hasError) return;

      setLoading("signinButton", true);

      // Auth
      if (USE_SUPABASE && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        setLoading("signinButton", false);
        if (error) {
          showMessage("error", error.message || "Gagal masuk. Coba lagi.");
          return;
        }
        window.location.href = "index.html";
      } else {
        // Demo mode
        setTimeout(() => {
          const result = demoSignIn(email, password);
          setLoading("signinButton", false);
          if (result.error) {
            showMessage("error", result.error);
            return;
          }
          window.location.href = "index.html";
        }, 800);
      }
    });

    // Demo Login
    const demoBtn = $("#demoLogin");
    if (demoBtn) {
      demoBtn.addEventListener("click", () => {
        demoLoginAsDemo();
        window.location.href = "index.html";
      });
    }

    // Clear errors on input
    ["signinEmail", "signinPassword"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", () => {
          hideMessage();
          const groupId = id === "signinEmail" ? "emailGroup" : "passwordGroup";
          setError(groupId, false);
        });
      }
    });
  }

  // ---- Sign Up Form ----

  const signupForm = $("#signupForm");
  if (signupForm) {
    // If already logged in, redirect
    if (USE_SUPABASE && supabase) {
      supabase.auth.getUser().then(({ data }) => {
        if (data?.user) window.location.href = "index.html";
      });
    } else if (demoGetSession()) {
      window.location.href = "index.html";
      return;
    }

    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideMessage();

      const name = $("#signupName").value.trim();
      const email = $("#signupEmail").value.trim();
      const password = $("#signupPassword").value;
      const confirm = $("#signupConfirm").value;

      // Validate
      let hasError = false;
      ["nameGroup", "emailGroup", "passwordGroup", "confirmGroup"].forEach((id) =>
        setError(id, false)
      );

      if (!name || name.length < 2) {
        setError("nameGroup", true);
        hasError = true;
      }
      if (!email || !isValidEmail(email)) {
        setError("emailGroup", true);
        hasError = true;
      }
      if (!password || password.length < 8) {
        setError("passwordGroup", true);
        hasError = true;
      }
      if (password !== confirm) {
        setError("confirmGroup", true);
        hasError = true;
      }
      if (hasError) return;

      setLoading("signupButton", true);

      if (USE_SUPABASE && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: `${window.location.origin}/signin.html`,
          },
        });
        setLoading("signupButton", false);
        if (error) {
          showMessage("error", error.message || "Gagal mendaftar. Coba lagi.");
          return;
        }
        showMessage(
          "success",
          "Akun berhasil dibuat! Silakan cek email untuk verifikasi, lalu masuk."
        );
        setTimeout(() => {
          window.location.href = "signin.html";
        }, 2500);
      } else {
        // Demo mode
        setTimeout(() => {
          const result = demoSignUp(name, email, password);
          setLoading("signupButton", false);
          if (result.error) {
            showMessage("error", result.error);
            return;
          }
          showMessage("success", "Akun berhasil dibuat! Mengalihkan ke halaman masuk...");
          setTimeout(() => {
            window.location.href = "signin.html";
          }, 1500);
        }, 800);
      }
    });

    // Clear errors on input
    ["signupName", "signupEmail", "signupPassword", "signupConfirm"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        const groupMap = {
          signupName: "nameGroup",
          signupEmail: "emailGroup",
          signupPassword: "passwordGroup",
          signupConfirm: "confirmGroup",
        };
        el.addEventListener("input", () => {
          hideMessage();
          setError(groupMap[id], false);
        });
      }
    });
  }
})();

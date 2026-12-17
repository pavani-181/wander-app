import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import api from "../services/api";

function validate(form, isLogin) {
  const errs = {};
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!form.email || !emailRe.test(form.email)) errs.email = "Enter a valid email address";
  if (!form.password) errs.password = "Password is required";
  if (!isLogin) {
    if (form.password.length < 8) errs.password = "At least 8 characters required";
    if (!form.name || form.name.trim().length < 2) errs.name = "Name must be at least 2 characters";
    if (form.confirmPassword !== form.password) errs.confirmPassword = "Passwords do not match";
    if (!form.phone || form.phone.trim() === "") errs.phone = "Phone number is required";
    if (!form.location || form.location.trim() === "") errs.location = "Location is required";
  }
  return errs;
}

function StrengthBar({ password }) {
  let strength = 0;
  if (password.length >= 8) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "#ef4444", "#f59e0b", "#3b82f6", "#22c55e"];
  return (
    <div className="strength-bar-wrap">
      <div className="strength-bar">
        {[1,2,3,4].map((i) => (
          <div key={i} className="strength-seg" style={{ background: i <= strength ? colors[strength] : "#e2d8cc" }} />
        ))}
      </div>
      {password.length > 0 && <span className="strength-label" style={{ color: colors[strength] }}>{labels[strength]}</span>}
    </div>
  );
}

// ── OTP Input Component ────────────────────────────────────────
function OTPInput({ length = 6, onComplete }) {
  const [digits, setDigits] = useState(Array(length).fill(""));
  const inputRefs = useRef([]);

  function handleChange(index, value) {
    if (!/^\d*$/.test(value)) return; // only digits
    const next = [...digits];
    next[index] = value.slice(-1); // take last char
    setDigits(next);

    // Auto-focus next input
    if (value && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Check if complete
    const code = next.join("");
    if (code.length === length && next.every((d) => d !== "")) {
      onComplete(code);
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    const next = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
    if (pasted.length === length) {
      onComplete(pasted);
    }
  }

  return (
    <div className="otp-input-group" onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (inputRefs.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className="otp-digit"
          autoFocus={i === 0}
        />
      ))}
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();
  const from = location.state?.from?.pathname || "/";
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState(null);
  const [resending, setResending] = useState(false);

  function set(field, val) {
    setForm((f) => ({ ...f, [field]: val }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  async function handleResendVerification() {
    if (!unverifiedEmail || resending) return;
    setResending(true);
    try {
      await api.post("/auth/resend-verification", { email: unverifiedEmail });
      showToast("Verification code sent! Check your inbox.", "success");
    } catch {
      showToast("Failed to resend. Try again later.", "error");
    } finally {
      setResending(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setUnverifiedEmail(null);
    const errs = validate(form, true);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (user && !user.isVerified) {
        setUnverifiedEmail(form.email);
        showToast("Please verify your email to unlock all features", "info");
      }
      navigate(from, { replace: true });
    } catch (err) {
      showToast(err.response?.data?.message || "Invalid email or password", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <header className="LoginHeader">
        <Link to="/" className="AppName" style={{ textDecoration: "none", color: "white", fontSize: "24px", fontWeight: "bold" }}>
          Wand<span style={{ color: "#ff4d00" }}>er</span>
        </Link>
        <div className="header-buttons">
          <Link to="/signup" className="nav-btn ghost">Sign Up</Link>
          <span className="nav-btn filled">Log in</span>
        </div>
      </header>
      <main className="main">
        <div className="leftSide">
          <h1>Welcome</h1>
          <h1><span>back,</span></h1>
          <h1>explorer!</h1>
          <p>Your saved trips and recommendations are waiting for you.</p>
        </div>
        <div className="LoginForm">
          <div className="formHeader">
            <h1>Sign in</h1>
            <p>Good to have you back</p>
          </div>

          {unverifiedEmail && (
            <div className="verify-banner">
              <span>📧</span>
              <div>
                <strong>Email not verified</strong>
                <p>Check your inbox or{" "}
                  <button
                    className="inline-link-btn"
                    onClick={handleResendVerification}
                    disabled={resending}
                  >
                    {resending ? "sending…" : "resend verification code"}
                  </button>
                </p>
              </div>
            </div>
          )}

          <form className="Form-Part" onSubmit={handleSubmit} noValidate>
            <div className="formGrp">
              <div className="labelRow"><label>Email Address</label></div>
              <input
                type="email"
                placeholder="you@email.com"
                value={form.email}
                className={errors.email ? "field-invalid" : ""}
                onChange={(e) => set("email", e.target.value)}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>
            <div className="formGrp">
              <div className="labelRow">
                <label>Password</label>
                <Link to="/forgot-password" className="forgot">Forgot password?</Link>
              </div>
              <input
                type="password"
                placeholder="**********"
                value={form.password}
                className={errors.password ? "field-invalid" : ""}
                onChange={(e) => set("password", e.target.value)}
              />
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>
            <button type="submit" className="premium-submit-btn" style={{ width: "100%" }} disabled={loading}>
              {loading ? "Signing in…" : "Log in"}
            </button>
            <h6 style={{ textAlign: "center", marginTop: 16, color: "#666" }}>
              No Account yet? <Link to="/signup" className="inline-link">Sign up</Link>
            </h6>
          </form>
        </div>
      </main>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", phone: "", location: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [verified, setVerified] = useState(false);

  function set(field, val) {
    setForm((f) => ({ ...f, [field]: val }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  // Cooldown timer for resend button
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function handleResend() {
    if (resending || cooldown > 0) return;
    setResending(true);
    try {
      await api.post("/auth/resend-verification", { email: form.email });
      showToast("New code sent!", "success");
      setCooldown(60);
    } catch {
      showToast("Failed to resend. Try again later.", "error");
    } finally {
      setResending(false);
    }
  }

  async function handleOTPComplete(otp) {
    setVerifying(true);
    setOtpError("");
    try {
      const { data } = await api.post("/auth/verify-email", { email: form.email, otp });
      setVerified(true);
      showToast(data.message || "Email verified!", "success");
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setOtpError(err.response?.data?.message || "Invalid code. Please try again.");
    } finally {
      setVerifying(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(form, false);
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setSuccess(true);
    } catch (err) {
      showToast(err.message || "Registration failed", "error");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="signup-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="verify-pending-card">
          {verified ? (
            <>
              <div className="verify-icon success-icon">✅</div>
              <h2>Email Verified!</h2>
              <p className="verify-desc">Redirecting to login…</p>
            </>
          ) : (
            <>
              <div className="verify-icon">📧</div>
              <h2>Enter verification code</h2>
              <p className="verify-email-addr">{form.email}</p>
              <p className="verify-desc">
                We've sent a 6-digit code to your email.
                Enter it below to verify your account.
              </p>

              <OTPInput length={6} onComplete={handleOTPComplete} />

              {verifying && <p style={{ color: "#c2410c", marginTop: 12, fontSize: 14 }}>Verifying…</p>}
              {otpError && <p style={{ color: "#ef4444", marginTop: 12, fontSize: 14 }}>{otpError}</p>}

              <div className="verify-tips" style={{ marginTop: 20 }}>
                <p>💡 <strong>Didn't receive it?</strong></p>
                <ul>
                  <li>Check your spam/junk folder</li>
                  <li>Code expires in <strong>10 minutes</strong></li>
                </ul>
              </div>

              <button
                className="premium-submit-btn"
                onClick={handleResend}
                disabled={resending || cooldown > 0}
                style={{ width: "100%", marginTop: 16 }}
              >
                {resending ? "Sending…" : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
              </button>
              <Link
                to="/login"
                className="cta secondary"
                style={{ display: "block", textAlign: "center", marginTop: 12, borderRadius: 10 }}
              >
                Go to Login
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="signup-page">
      <header className="SigninSignUpHeader">
        <Link to="/" className="AppName" style={{ textDecoration: "none", color: "white", fontSize: "24px", fontWeight: "bold" }}>
          Wand<span style={{ color: "#ff4d00" }}>er</span>
        </Link>
        <div className="navButtons">
          <span className="nav-btn filled">Sign Up</span>
          <Link to="/login" className="nav-btn ghost">Log in</Link>
        </div>
      </header>
      <main className="main">
        <div className="gradientPart">
          <h1>Travel smarter.<br /><span>Discover deeper.</span></h1>
          <p>Get personalized destination recommendations based on what you actually love — not just what's trending.</p>
        </div>
        <div className="formSection">
          <div className="formHeader">
            <h1>Create your account</h1>
            <p>Start planning smarter trips today</p>
          </div>
          <form className="formGrid" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input id="name" type="text" placeholder="Your name" value={form.name} className={`premium-input ${errors.name ? "field-invalid" : ""}`} onChange={(e) => set("name", e.target.value)} />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input id="phone" type="tel" placeholder="+91 XXXXX XXXXX" value={form.phone} className={`premium-input ${errors.phone ? "field-invalid" : ""}`} onChange={(e) => set("phone", e.target.value)} />
              {errors.phone && <p className="field-error">{errors.phone}</p>}
            </div>
            <div className="form-group full">
              <label htmlFor="email">Email Address</label>
              <input id="email" type="email" placeholder="you@email.com" value={form.email} className={`premium-input ${errors.email ? "field-invalid" : ""}`} onChange={(e) => set("email", e.target.value)} />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>
            <div className="form-group full">
              <label htmlFor="location">Location (City / Country)</label>
              <input id="location" type="text" placeholder="Chennai, India" value={form.location} className={`premium-input ${errors.location ? "field-invalid" : ""}`} onChange={(e) => set("location", e.target.value)} />
              {errors.location && <p className="field-error">{errors.location}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" placeholder="Min 8 characters" value={form.password} className={`premium-input ${errors.password ? "field-invalid" : ""}`} onChange={(e) => set("password", e.target.value)} />
              <StrengthBar password={form.password} />
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input id="confirmPassword" type="password" placeholder="Repeat password" value={form.confirmPassword} className={`premium-input ${errors.confirmPassword ? "field-invalid" : ""}`} onChange={(e) => set("confirmPassword", e.target.value)} />
              {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
            </div>
            <button className="full premium-submit-btn" type="submit" disabled={loading}>
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>
          <p className="login-link">
            Already have an account? <Link to="/login" className="inline-link">Log in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

// ── Forgot Password ────────────────────────────────────────────
export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
    } catch {
      // silently ignore — always show success to avoid user enumeration
    } finally {
      setLoading(false);
      setSent(true);
    }
  }

  return (
    <div className="login-page">
      <header className="LoginHeader">
        <Link to="/" className="AppName" style={{ textDecoration: "none", color: "white", fontSize: "24px", fontWeight: "bold" }}>
          Wand<span style={{ color: "#ff4d00" }}>er</span>
        </Link>
        <div className="header-buttons">
          <Link to="/login" className="nav-btn ghost">Log in</Link>
        </div>
      </header>
      <main className="main">
        <div className="leftSide">
          <h1>Forgot your</h1>
          <h1><span>password?</span></h1>
          <p>No worries — enter your email and we'll send a reset link.</p>
        </div>
        <div className="LoginForm">
          {sent ? (
            <div style={{ textAlign: "center", padding: "40px 0" }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📬</div>
              <h2>Check your email</h2>
              <p style={{ color: "#666", marginTop: 8 }}>
                If that address is registered, a reset link was sent.
                <br />Check your spam folder too.
              </p>
              <Link
                to="/login"
                className="cta primary"
                style={{ display: "inline-block", marginTop: 24, borderRadius: 10 }}
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <>
              <div className="formHeader">
                <h1>Reset password</h1>
                <p>Enter your account email</p>
              </div>
              <form className="Form-Part" onSubmit={handleSubmit}>
                <div className="formGrp">
                  <div className="labelRow"><label>Email Address</label></div>
                  <input
                    type="email"
                    placeholder="you@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="cta primary"
                  style={{ width: "100%", borderRadius: 10, padding: "13px 0" }}
                  disabled={loading}
                >
                  {loading ? "Sending…" : "Send Reset Link"}
                </button>
                <h6 style={{ textAlign: "center", marginTop: 16, color: "#666" }}>
                  Remembered it? <Link to="/login" className="inline-link">Log in</Link>
                </h6>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// ── Reset Password ─────────────────────────────────────────────
export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function set(field, val) {
    setForm((f) => ({ ...f, [field]: val }));
    setErrors((e) => ({ ...e, [field]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (form.password.length < 8) errs.password = "At least 8 characters required";
    if (form.password !== form.confirm) errs.confirm = "Passwords do not match";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password: form.password });
      showToast("Password reset! You can now log in.", "success");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      showToast(err.response?.data?.message || "Reset link is invalid or expired", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <header className="LoginHeader">
        <Link to="/" className="AppName" style={{ textDecoration: "none", color: "white", fontSize: "24px", fontWeight: "bold" }}>
          Wand<span style={{ color: "#ff4d00" }}>er</span>
        </Link>
      </header>
      <main className="main">
        <div className="leftSide">
          <h1>Choose a</h1>
          <h1><span>new password</span></h1>
          <p>Make it strong and something you haven't used before.</p>
        </div>
        <div className="LoginForm">
          <div className="formHeader">
            <h1>New password</h1>
            <p>Min 8 characters</p>
          </div>
          <form className="Form-Part" onSubmit={handleSubmit}>
            <div className="formGrp">
              <div className="labelRow"><label>New Password</label></div>
              <input
                type="password"
                placeholder="Min 8 characters"
                value={form.password}
                className={errors.password ? "field-invalid" : ""}
                onChange={(e) => set("password", e.target.value)}
              />
              <StrengthBar password={form.password} />
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>
            <div className="formGrp">
              <div className="labelRow"><label>Confirm Password</label></div>
              <input
                type="password"
                placeholder="Repeat password"
                value={form.confirm}
                className={errors.confirm ? "field-invalid" : ""}
                onChange={(e) => set("confirm", e.target.value)}
              />
              {errors.confirm && <p className="field-error">{errors.confirm}</p>}
            </div>
            <button
              type="submit"
              className="cta primary"
              style={{ width: "100%", borderRadius: 10, padding: "13px 0" }}
              disabled={loading}
            >
              {loading ? "Resetting…" : "Set New Password"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

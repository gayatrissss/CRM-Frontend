import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { login, signup, forgotPassword, resetPassword } from "../api/api";
import "../pages/AuthSlider.css";
import logo from "../assets/chemito-logo.png"; 

export default function Login() {
  const [rightPanelActive, setRightPanelActive] = useState(false);

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Signup state
  const [signupIdentifier, setSignupIdentifier] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirm, setSignupConfirm] = useState("");

  // Reset Password state
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showResetPanel, setShowResetPanel] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { token } = useParams();

useEffect(() => {
  if (token) {
    setResetToken(token);
    setShowResetPanel(true);
  }
}, [token]);

  /* =========================
        LOGIN
  ========================= */
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
const res = await login(email, password);

const { token, role, user } = res.data;

localStorage.setItem("token", token);

localStorage.setItem("user", JSON.stringify({
  id: user.id,
  username: user.username,
  email: user.email,
  user_type: user.user_type,
  avatar: user.avtar,
  avatarUrl: user.avatarUrl
}));
const tabId = Date.now().toString() + Math.random().toString(36);

sessionStorage.setItem("tabId", tabId);
localStorage.setItem("activeTabId", tabId);
localStorage.setItem("token", token);

if (role === "CEO") navigate("/dashboard/ceo");
else if (role === "SALESPERSON") navigate("/dashboard/sales");
else if (role === "PRODUCTION_MANAGER")
  navigate("/dashboard/production");

    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  /* =========================
      FORGOT PASSWORD
  ========================= */
  const handleForgotPassword = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    if (!email) {
      setErrorMsg("Please enter your email first");
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPassword({ email });
      setSuccessMsg(res.data.message || "Reset link sent to your email");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Error sending reset link");
    } finally {
      setLoading(false);
    }
  };

  /* =========================
      RESET PASSWORD
  ========================= */
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!newPassword) {
      setErrorMsg("Please enter a new password");
      return;
    }

    try {
      setLoading(true);
      await resetPassword(resetToken, newPassword);
      setSuccessMsg("Password reset successfully! Please login.");
      setShowResetPanel(false);
      setResetToken("");
      setNewPassword("");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  /* =========================
        SIGNUP
  ========================= */
  const handleSignup = async (e) => {
    e.preventDefault();

    setErrorMsg("");
    setSuccessMsg("");

    if (!signupIdentifier) {
      setErrorMsg("Email or Mobile is required");
      return;
    }

    if (!signupPassword || !signupConfirm) {
      setErrorMsg("Password fields are required");
      return;
    }

    if (signupPassword !== signupConfirm) {
      setErrorMsg("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const isEmail = signupIdentifier.includes("@");
      const payload = isEmail
        ? { email: signupIdentifier, password: signupPassword }
        : { mobile: signupIdentifier, password: signupPassword };

      await signup(payload);

      setSuccessMsg("Password set successfully! Please login.");
      setRightPanelActive(false);

      setSignupIdentifier("");
      setSignupPassword("");
      setSignupConfirm("");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-slider">
      <div className="brand-fixed">
  <img src={logo} alt="Chemito Logo" />
</div>
      <div
        className={`container ${
          rightPanelActive ? "right-panel-active" : ""
        }`}
      >
        {/* ================= LOGIN ================= */}
        {!showResetPanel && (
          <div className="form-container login-container">
            <form onSubmit={handleLogin}>
              <h2>Login</h2>

              {errorMsg && <div className="error-msg">{errorMsg}</div>}
              {successMsg && <div className="success-msg">{successMsg}</div>}

              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button type="submit" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>

              <p
                className="forgot-password"
                onClick={handleForgotPassword}
                style={{ cursor: "pointer" }}
              >
                Forgot Password?
              </p>

              <p className="toggle-msg">
                Don't have an account?{" "}
                <span onClick={() => setRightPanelActive(true)}>Sign Up</span>
              </p>
            </form>
          </div>
        )}

        {/* ================= SIGNUP ================= */}
        {!showResetPanel && (
          <div className="form-container register-container">
            <form onSubmit={handleSignup}>
              <h2>Sign Up</h2>

              {errorMsg && <div className="error-msg">{errorMsg}</div>}
              {successMsg && <div className="success-msg">{successMsg}</div>}

              <input
                type="text"
                placeholder="Email or Mobile"
                value={signupIdentifier}
                onChange={(e) => setSignupIdentifier(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Confirm Password"
                value={signupConfirm}
                onChange={(e) => setSignupConfirm(e.target.value)}
                required
              />

              <button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Set Password"}
              </button>

              <p className="toggle-msg">
                Already have an account?{" "}
                <span onClick={() => setRightPanelActive(false)}>Login</span>
              </p>
            </form>
          </div>
        )}

        {/* ================= RESET PASSWORD ================= */}
        {showResetPanel && (
          <div className="form-container reset-container">
            <form onSubmit={handleResetPassword}>
              <h2>Reset Password</h2>

              {errorMsg && <div className="error-msg">{errorMsg}</div>}
              {successMsg && <div className="success-msg">{successMsg}</div>}

              <input
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <button type="submit" disabled={loading}>
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        )}

        {/* ================= OVERLAY ================= */}
        <div className="overlay-container">
          <div className="overlay">
            <div className="overlay-panel overlay-left">
              <h2>Welcome Back!</h2>
              <p>Login to continue</p>
              <button
                className="ghost"
                onClick={() => setRightPanelActive(false)}
              >
                Login
              </button>
            </div>

            <div className="overlay-panel overlay-right">
              <h2>Hello, Friend!</h2>
              <p>Enter your details to create an account</p>
              <button
                className="ghost"
                onClick={() => setRightPanelActive(true)}
              >
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
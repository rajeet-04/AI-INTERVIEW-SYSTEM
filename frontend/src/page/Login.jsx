import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Mail, Lock, User, Eye, EyeOff, Loader2, Sparkles, ArrowRight } from "lucide-react";
import { cn } from "../lib/utils";

const API_URL = "http://127.0.0.1:8000";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const validatePassword = (pwd) => {
    if (pwd.length < 8) return "At least 8 characters";
    if (!/[A-Z]/.test(pwd)) return "One uppercase letter";
    if (!/[a-z]/.test(pwd)) return "One lowercase letter";
    if (!/\d/.test(pwd)) return "One number";
    return null;
  };

  const passwordError = validatePassword(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }
      if (passwordError) {
        setError(`Password must have: ${passwordError}`);
        return;
      }
    }

    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      console.log("Login request to:", `${API_URL}${endpoint}`, { email });
      const response = await axios.post(`${API_URL}${endpoint}`, {
        email,
        password,
      });

      console.log("Login response:", response.status, response.data);

      if (response.data.access_token) {
        localStorage.setItem("token", response.data.access_token);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        console.log("Redirecting to dashboard...");
        navigate("/dashboard");
      } else {
        setError("Login failed: No access token received");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.response?.data?.detail || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-background)] p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-to-br from-[var(--color-primary)]/10 to-transparent rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-gradient-to-tr from-[var(--color-accent)]/10 to-transparent rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] mb-4 shadow-lg">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="heading-2 mb-2">AI Interview System</h1>
          <p className="text-muted">Practice makes perfect. Ace your next interview.</p>
        </div>

        <div className="card animate-fade-in" style={{ animationDelay: "100ms" }}>
          <div className="flex mb-6 bg-[var(--color-surface)] rounded-lg p-1">
            <button
              onClick={() => { setMode("login"); setError(""); }}
              className={cn(
                "flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200",
                mode === "login"
                  ? "bg-[var(--color-primary)] text-white shadow-sm"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              )}
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              className={cn(
                "flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200",
                mode === "register"
                  ? "bg-[var(--color-primary)] text-white shadow-sm"
                  : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
              )}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-[var(--color-danger)]/10 border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-[var(--color-text)]">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-muted)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="input pl-11"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-[var(--color-text)]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-muted)]" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={cn("input pl-11 pr-11", passwordError && mode === "register" && "input-error")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {mode === "register" && password && (
                <div className="mt-2 space-y-1">
                  {[
                    { check: password.length >= 8, text: "At least 8 characters" },
                    { check: /[A-Z]/.test(password), text: "One uppercase letter" },
                    { check: /[a-z]/.test(password), text: "One lowercase letter" },
                    { check: /\d/.test(password), text: "One number" },
                  ].map((req, i) => (
                    <div key={i} className={cn("flex items-center gap-2 text-xs", req.check ? "text-[var(--color-accent)]" : "text-[var(--color-text-muted)]")}>
                      <div className={cn("w-1.5 h-1.5 rounded-full", req.check ? "bg-[var(--color-accent)]" : "bg-[var(--color-text-muted)]")} />
                      {req.text}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {mode === "register" && (
              <div className="animate-fade-in">
                <label className="block text-sm font-medium mb-2 text-[var(--color-text)]">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-muted)]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className={cn("input pl-11", confirmPassword && password !== confirmPassword && "input-error")}
                  />
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">Passwords do not match</p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (mode === "register" && passwordError)}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-6"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {mode === "login" ? "Signing in..." : "Creating account..."}
                </>
              ) : (
                <>
                  {mode === "login" ? "Sign In" : "Create Account"}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {mode === "login" && (
            <p className="mt-6 text-center text-sm text-[var(--color-text-muted)]">
              Don't have an account?{" "}
              <button
                onClick={() => setMode("register")}
                className="text-[var(--color-primary)] hover:underline font-medium"
              >
                Sign up
              </button>
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-[var(--color-text-muted)]">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}

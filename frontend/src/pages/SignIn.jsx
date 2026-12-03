import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { ErrorNote, Field, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api/client";

export default function SignIn() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await signIn(form.email, form.password);
      navigate(res.profileComplete ? location.state?.from || "/" : "/onboarding", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Sign in failed."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back!" subtitle="Enter your credentials to access your account.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email address" htmlFor="email">
          <input id="email" type="email" autoComplete="email" required className="input" placeholder="you@example.com"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" htmlFor="password">
          <div className="relative">
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password" required
              className="input pr-11" placeholder="Your password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="btn-primary w-full py-3" disabled={busy || !form.email || !form.password}>
          {busy && <Spinner className="size-4 text-white" />} Sign in
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Don’t have an account?{" "}
        <Link to="/signup" className="font-semibold text-leaf-700 hover:underline">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}

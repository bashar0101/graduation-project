import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { ErrorNote, Field, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { errorMessage, fieldErrors } from "../api/client";

export default function SignUp() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) local.email = "Please enter a valid email address";
    if (form.password.length < 8) local.password = "Use at least 8 characters";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    setError("");
    try {
      await signUp(form);
      navigate("/onboarding", { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err, "Registration failed."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="It takes a minute. Then we’ll tailor every meal to you.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Field label="First name" htmlFor="first" error={errors.firstName}>
            <input id="first" required autoComplete="given-name" className="input" value={form.firstName}
              onChange={set("firstName")} placeholder="Jane" />
          </Field>
          <Field label="Last name" htmlFor="last" error={errors.lastName}>
            <input id="last" required autoComplete="family-name" className="input" value={form.lastName}
              onChange={set("lastName")} placeholder="Doe" />
          </Field>
        </div>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" type="email" required autoComplete="email" className="input" value={form.email}
            onChange={set("email")} placeholder="you@example.com" />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters.">
          <input id="password" type="password" required autoComplete="new-password" className="input"
            value={form.password} onChange={set("password")} placeholder="Create a password" />
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" className="btn-primary w-full py-3"
          disabled={busy || !form.firstName || !form.lastName || !form.email || !form.password}>
          {busy && <Spinner className="size-4 text-white" />} Create account
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/signin" className="font-semibold text-leaf-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

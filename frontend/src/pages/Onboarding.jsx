import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Flame } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { ErrorNote, Spinner } from "../components/ui";
import {
  BodySection,
  EMPTY_PROFILE,
  LifestyleSection,
  PreferencesSection,
  toPayload,
} from "../components/ProfileForm";
import { Profile, errorMessage, fieldErrors } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { MACROS, fmt } from "../lib/constants";

const STEPS = ["About you", "Goal & activity", "Food preferences", "Your daily targets"];

export default function Onboarding() {
  const { user, markProfileComplete } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [p, setP] = useState(EMPTY_PROFILE);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needs, setNeeds] = useState(null);
  const set = (patch) => setP((prev) => ({ ...prev, ...patch }));

  const bodyValid = p.age && p.gender && p.weight && p.height;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await Profile.save(toPayload(p));
      setNeeds((await Profile.needs()).needs);
      markProfileComplete();
      setStep(3);
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
      if (Object.keys(fieldErrors(err)).some((k) => ["age", "gender", "weight", "height"].includes(k))) setStep(0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout wide title={step < 3 ? `Hi ${user?.firstName}, let’s set you up` : "You’re all set!"}
      subtitle={step < 3 ? "We use this to calculate your daily targets and pick the right meals." : undefined}>
      <ol className="mb-6 flex gap-1.5" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-leaf-600" : "bg-oat"}`} title={s} />
        ))}
      </ol>
      <p className="mb-4 text-xs font-semibold tracking-wide text-leaf-700 uppercase">
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </p>

      <div className="animate-fade-up" key={step}>
        {step === 0 && <BodySection value={p} set={set} errors={errors} />}
        {step === 1 && <LifestyleSection value={p} set={set} />}
        {step === 2 && <PreferencesSection value={p} set={set} />}
        {step === 3 && needs && (
          <div>
            <div className="flex items-center gap-3 rounded-2xl bg-leaf-700 p-5 text-white">
              <Flame className="size-8 text-leaf-200" />
              <div>
                <p className="text-sm text-leaf-100">Your daily energy target</p>
                <p className="font-display text-3xl font-bold">{fmt(needs.calories)} kcal</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {MACROS.slice(1).map((m) => (
                <div key={m.key} className="rounded-xl border border-oat p-3 text-center">
                  <p className="text-xs text-muted">{m.label}</p>
                  <p className="font-display text-xl font-bold" style={{ color: m.color }}>{fmt(needs[m.key])} g</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted">
              Based on the Mifflin-St Jeor equation: BMR {fmt(needs.bmr)} kcal × activity = {fmt(needs.tdee)} kcal,
              adjusted for your goal. BMI {fmt(needs.bmi, 1)}.
            </p>
          </div>
        )}
      </div>

      <div className="mt-6"><ErrorNote>{error}</ErrorNote></div>

      <div className="mt-6 flex items-center justify-between">
        {step > 0 && step < 3 ? (
          <button className="btn-ghost" onClick={() => setStep(step - 1)}>
            <ArrowLeft className="size-4" /> Back
          </button>
        ) : <span />}
        {step < 2 && (
          <button className="btn-primary" disabled={step === 0 && !bodyValid} onClick={() => setStep(step + 1)}>
            Continue <ArrowRight className="size-4" />
          </button>
        )}
        {step === 2 && (
          <button className="btn-primary" disabled={busy} onClick={save}>
            {busy && <Spinner className="size-4 text-white" />} Calculate my targets
          </button>
        )}
        {step === 3 && (
          <button className="btn-primary" onClick={() => navigate("/", { replace: true })}>
            Show my meals <ArrowRight className="size-4" />
          </button>
        )}
      </div>
    </AuthLayout>
  );
}

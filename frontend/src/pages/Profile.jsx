import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { BodySection, LifestyleSection, PreferencesSection, toPayload } from "../components/ProfileForm";
import { ErrorNote, PageLoader, Spinner } from "../components/ui";
import { Meals, Profile, errorMessage, fieldErrors } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { MACROS, fmt } from "../lib/constants";

function WeekChart({ history, target }) {
  if (!history?.length || !target) return null;
  const max = Math.max(target * 1.2, ...history.map((h) => h.consumed.calories));
  return (
    <div>
      <div className="flex h-40 gap-2" role="img" aria-label="Calories eaten in the last 7 days">
        {history.map((h) => {
          const v = h.consumed.calories;
          const over = v > target * 1.05;
          return (
            <div key={h.date} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-[10px] text-muted">{v ? fmt(v) : ""}</span>
              <div className="relative w-full flex-1 rounded-lg bg-paper">
                <div className={`absolute inset-x-0 bottom-0 rounded-lg ${over ? "bg-protein" : "bg-leaf-500"}`}
                  style={{ height: `${(v / max) * 100}%` }} />
                <div className="absolute inset-x-0 border-t border-dashed border-ink/30" style={{ bottom: `${(target / max) * 100}%` }} />
              </div>
              <span className="text-[11px] text-muted">
                {new Date(h.date + "T12:00").toLocaleDateString(undefined, { weekday: "short" })}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">Dashed line: your daily target ({fmt(target)} kcal).</p>
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const notify = useToast();
  const [p, setP] = useState(null);
  const [needs, setNeeds] = useState(null);
  const [history, setHistory] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (patch) => setP((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    Profile.get().then((x) => setP({ ...x, maxMinutes: x.maxMinutes ?? "" })).catch((e) => setError(errorMessage(e)));
    Profile.needs().then((r) => setNeeds(r.needs)).catch(() => {});
    Meals.history(7).then(setHistory).catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setError("");
    try {
      await Profile.save(toPayload(p));
      setNeeds((await Profile.needs()).needs);
      notify("Profile saved. Targets and recommendations updated");
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (!p) return error ? <ErrorNote>{error}</ErrorNote> : <PageLoader />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <form onSubmit={save} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Profile</h1>
          <p className="mt-1 text-muted">{user?.firstName} {user?.lastName} · {user?.email}</p>
        </div>
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">Body</h2>
          <BodySection value={p} set={set} errors={errors} />
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">Goal & activity</h2>
          <LifestyleSection value={p} set={set} />
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">Food preferences</h2>
          <PreferencesSection value={p} set={set} />
        </section>
        <ErrorNote>{error}</ErrorNote>
        <div className="sticky bottom-20 flex justify-end md:bottom-4">
          <button type="submit" className="btn-primary px-6 py-3 shadow-lg" disabled={busy}>
            {busy ? <Spinner className="size-4 text-white" /> : <Save className="size-4" />} Save changes
          </button>
        </div>
      </form>

      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        {needs && (
          <section className="card p-6">
            <h2 className="text-lg font-semibold">Daily targets</h2>
            <dl className="mt-4 space-y-3">
              {MACROS.map((m) => (
                <div key={m.key} className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-sm">
                    <span className="size-2.5 rounded-full" style={{ background: m.color }} /> {m.label}
                  </dt>
                  <dd className="font-display text-lg font-bold">{fmt(needs[m.key])} {m.unit}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-oat pt-4 text-center">
              <div><p className="text-[11px] text-muted">BMR</p><p className="font-semibold">{fmt(needs.bmr)}</p></div>
              <div><p className="text-[11px] text-muted">TDEE</p><p className="font-semibold">{fmt(needs.tdee)}</p></div>
              <div><p className="text-[11px] text-muted">BMI</p><p className="font-semibold">{fmt(needs.bmi, 1)}</p></div>
            </div>
          </section>
        )}
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">Last 7 days</h2>
          {history ? <WeekChart history={history} target={needs?.calories} /> : <Spinner />}
        </section>
      </aside>
    </div>
  );
}

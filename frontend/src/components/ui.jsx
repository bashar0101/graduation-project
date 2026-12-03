import { Loader2, Leaf } from "lucide-react";
import { APP_NAME } from "../lib/constants";

export function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-xl font-bold text-leaf-800 ${className}`}>
      <span className="grid size-8 place-items-center rounded-xl bg-leaf-700 text-white">
        <Leaf className="size-4.5" />
      </span>
      {APP_NAME}
    </span>
  );
}

export function Spinner({ className = "size-5" }) {
  return <Loader2 className={`animate-spin text-leaf-600 ${className}`} aria-label="Loading" />;
}

export function PageLoader({ label = "Loading…" }) {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="flex items-center gap-3 text-muted">
        <Spinner /> {label}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      {Icon && (
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-leaf-50 text-leaf-700">
          <Icon className="size-6" />
        </span>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
      {children}
    </p>
  );
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-700">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

/** Big selectable option card (activity level, goal). */
export function OptionCard({ selected, onClick, title, hint, emoji }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
        selected ? "border-leaf-500 bg-leaf-50 ring-2 ring-leaf-100" : "border-oat bg-white hover:border-leaf-200"
      }`}
    >
      {emoji && <span className="text-xl leading-none">{emoji}</span>}
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </button>
  );
}

export function Segmented({ options, value, onChange, className = "" }) {
  return (
    <div className={`inline-flex rounded-xl bg-oat/70 p-1 ${className}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            value === o.value ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

import { useId, useMemo, useState } from "react";
import { X } from "lucide-react";

/** Type an ingredient, press Enter (or pick a suggestion) to add it as a tag. */
export default function TagInput({ value = [], onChange, suggestions = [], placeholder, tone = "leaf" }) {
  const [text, setText] = useState("");
  const listId = useId();
  const add = (raw) => {
    const t = raw.trim().toLowerCase();
    if (t && !value.includes(t) && value.length < 30) onChange([...value, t]);
    setText("");
  };
  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    if (q.length < 2) return [];
    return suggestions.filter((s) => s.includes(q) && !value.includes(s)).slice(0, 8);
  }, [text, suggestions, value]);
  const toneCls = tone === "red" ? "bg-red-50 text-red-800" : "bg-leaf-50 text-leaf-800";

  return (
    <div className="input flex min-h-11 flex-wrap items-center gap-1.5 py-1.5">
      {value.map((t) => (
        <span key={t} className={`chip ${toneCls}`}>
          {t}
          <button
            type="button"
            aria-label={`Remove ${t}`}
            onClick={() => onChange(value.filter((x) => x !== t))}
            className="opacity-60 hover:opacity-100"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        list={listId}
        value={text}
        onChange={(e) => {
          const v = e.target.value;
          // Picking a datalist option fills the whole value at once.
          if (suggestions.includes(v.toLowerCase())) add(v);
          else setText(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => text && add(text)}
        placeholder={value.length ? "" : placeholder}
        className="min-w-28 flex-1 bg-transparent py-1 text-sm outline-none"
      />
      <datalist id={listId}>
        {matches.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
    </div>
  );
}

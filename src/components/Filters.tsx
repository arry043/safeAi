import { RotateCcw, Search, X } from "lucide-react";
import { period } from "@/lib/formatting";
import { preset, rangeError, type Filters as Applied } from "@/lib/selection";
import type { DateRange, Selection } from "@/lib/types";

type Props = {
  bounds: Selection;
  filters: Applied;
  draft: DateRange;
  edit: (dates: DateRange) => void;
  apply: (patch: Partial<Applied>) => void;
  reset: () => void;
};

export function Filters({ bounds, filters, draft, edit, apply, reset }: Props) {
  const error = rangeError(draft, bounds);
  const dirty = draft.from !== filters.from || draft.to !== filters.to;
  return (
    <form
      className="card toolbar"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!error && dirty) apply(draft);
      }}
    >
      <label>
        Service
        <select
          className="field"
          value={filters.service}
          onChange={(e) => apply({ service: e.target.value })}
        >
          <option value="">All services</option>
          {bounds.services.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <div className="search">
        <label htmlFor="query">Search services</label>
        <Search size={16} aria-hidden />
        <input
          className="field"
          id="query"
          type="search"
          placeholder="Search services…"
          value={filters.q}
          onChange={(e) => apply({ q: e.target.value })}
        />
        {filters.q && (
          <button type="button" aria-label="Clear search" onClick={() => apply({ q: "" })}>
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
      {(["from", "to"] as const).map((key) => (
        <label key={key}>
          {key === "from" ? "From" : "Through"}
          <input
            className="field"
            type="date"
            min={bounds.from}
            max={bounds.to}
            value={draft[key]}
            aria-invalid={!!error}
            aria-describedby="date-help"
            onChange={(e) => edit({ ...draft, [key]: e.target.value })}
          />
        </label>
      ))}
      <button className="button" disabled={!!error || !dirty}>
        Apply
      </button>
      <button className="button" type="button" onClick={reset}>
        <RotateCcw size={15} aria-hidden />
        Reset
      </button>
      <div className="actions presets">
        {([7, 14, undefined] as const).map((days) => {
          const range = preset(bounds, days);
          return (
            <button
              type="button"
              key={days ?? "all"}
              onClick={() => apply(range)}
              aria-pressed={filters.from === range.from && filters.to === range.to}
            >
              {days ? "Last " + days + " days" : "Full period"}
            </button>
          );
        })}
        {dirty && (
          <button type="button" onClick={() => edit(preset(filters))}>
            Cancel
          </button>
        )}
        <span id="date-help" aria-live="polite" className={error ? "invalid" : "support"}>
          {error || (dirty ? "Apply to update results." : "")} Showing {period(filters)}
        </span>
      </div>
    </form>
  );
}

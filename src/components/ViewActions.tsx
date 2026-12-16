import { Download, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import { exportRows, filename, serializeCsv } from "@/lib/export";
import { period } from "@/lib/formatting";
import type { UsageView } from "@/lib/selection";
import { Dialog } from "./ui/Dialog";

function Share({ url, close }: { url: string; close: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("Link copied.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setFeedback("Copy the selected link manually.");
    }
  }
  return (
    <Dialog title="Share this view" description="Share dashboard" close={close}>
      <p>Copy a link containing your current filters and selected metric.</p>
      <input
        className="field"
        aria-label="Dashboard link"
        ref={input}
        value={url}
        readOnly
        onFocus={(e) => e.target.select()}
      />
      <button className="button primary" onClick={copy}>
        Copy link
      </button>
      <p role="status">{feedback}</p>
    </Dialog>
  );
}

function Export({ view, close }: { view: UsageView; close: () => void }) {
  const records = exportRows(view.rows, view.issues);
  const flags = [...new Set(records.flatMap((r) => r.flags))].sort();
  const [feedback, setFeedback] = useState("");
  function download() {
    try {
      const blob = new Blob([serializeCsv(records)], { type: "text/csv;charset=utf-8" });
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      try {
        link.download = filename(view.scope);
        link.href = href;
        document.body.append(link);
        link.click();
        setFeedback("Download requested.");
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      }
    } catch {
      setFeedback("Could not start the download. Please try again.");
    }
  }
  return (
    <Dialog title="Export CSV" description="Accepted service-days" close={close}>
      <strong>
        {period(view.scope)} · {records.length} readings
      </strong>
      <p>{view.scope.services.join(", ")}</p>
      <p>Included flags · {flags.join(", ") || "None"}</p>
      <p>Unavailable measurements are blank. Review exclusions and missing days in Data notes.</p>
      <button className="button primary" onClick={download}>
        Download CSV
      </button>
      <p role="status">{feedback}</p>
    </Dialog>
  );
}

export function ViewActions({ view, url }: { view: UsageView; url: string }) {
  const [active, setActive] = useState<"share" | "export" | null>(null);
  const close = () => setActive(null);
  return (
    <div className="actions">
      <button className="button" onClick={() => setActive("share")}>
        <Share2 size={16} aria-hidden />
        Share
      </button>
      <button
        className="button primary"
        onClick={() => setActive("export")}
        disabled={!view.rows.length}
        aria-describedby={!view.rows.length ? "export-help" : undefined}
      >
        <Download size={16} aria-hidden />
        Export CSV
      </button>
      {!view.rows.length && (
        <p id="export-help" className="support">
          No readings available to export.
        </p>
      )}
      {active === "share" && <Share url={url} close={close} />}
      {active === "export" && <Export view={view} close={close} />}
    </div>
  );
}

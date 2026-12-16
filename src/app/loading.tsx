import { Card } from "@/components/ui/Card";

export default function Loading() {
  return <div className="dashboard">
    <p className="sr-only" role="status">Loading service overview…</p>
    <div aria-busy="true" className="skeleton intro" />
    <div className="metrics" aria-hidden="true">
      {[1,2,3].map(n => <Card key={n}><div className="skeleton" /></Card>)}
    </div>
    <div className="skeleton rows" />
    <div className="skeleton notes" />
  </div>;
}

import { Card } from "@/components/ui/Card";

function Skeleton() {
  return <div className="skeleton" aria-hidden="true" />;
}

export default function Loading() {
  return (
    <div className="dashboard">
      <p role="status">Loading service overview…</p>
      <Skeleton />
      <div className="metrics">
        {[1, 2, 3].map((slot) => <Card key={slot}><Skeleton /></Card>)}
      </div>
      <Skeleton />
    </div>
  );
}

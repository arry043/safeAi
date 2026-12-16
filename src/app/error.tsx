"use client";

export default function Error({ retry }: { retry: () => void }) {
  return <div className="card empty" role="alert">
    <h1>Unable to display the dashboard</h1>
    <button className="button primary" onClick={retry}>Try again</button>
  </div>;
}

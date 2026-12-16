export function Reading({ value }: { value: string | null }) {
  if (value === null || value === "—") return <>
    <span aria-hidden>—</span><span className="sr-only">Unavailable</span>
  </>;
  return value;
}

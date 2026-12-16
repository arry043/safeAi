// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Dashboard } from "@/components/Dashboard";
import { normalizeUsage } from "@/lib/normalize";
import raw from "../data/service-usage.json";

const data = normalizeUsage(raw);
// jsdom lacks the native top layer. Verify modal behavior separately in Chromium.
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
  },
});

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
});

function mount(fetcher = vi.fn().mockResolvedValue(Response.json(data))) {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  vi.stubGlobal("fetch", fetcher);
  render(
    <StrictMode>
      <Dashboard />
    </StrictMode>,
  );
  expect(screen.getByRole("status").textContent).toContain("Loading");
  return fetcher;
}

test("one request drives the whole dashboard, rapid switching, notes and reset", async () => {
  const fetcher = mount();
  const service = await screen.findByRole("combobox", { name: "Service" });
  const select = (value: string) => fireEvent.change(service, { target: { value } });
  const headers = () => screen.getAllByRole("rowheader").map((h) => h.textContent);
  expect(screen.getAllByRole("option")).toHaveLength(9);
  expect(headers()).toEqual([
    "search",
    "notifications",
    "web-gateway",
    "media-resize",
    "payments-api",
    "auth-api",
    "ledger",
    "reports",
  ]);
  for (const label of [
    "44,229,319",
    "167,518 total errors",
    "0.38%",
    "$16,713.25",
    "239 of 240 service-days reported",
    "238 of 240 service-days with valid cost",
    "6 issues",
  ]) {
    screen.getByText(label);
  }
  fireEvent.click(screen.getByText("Data notes"));
  expect(screen.getAllByRole("listitem")).toHaveLength(6);
  screen.getByText(/237 of 240/);
  select("search");
  expect(headers()).toEqual(["search"]);
  screen.getByText("79,002 total errors");
  screen.getByText("29 of 30 service-days with valid cost");
  screen.getByText(/-\$130.28/);
  const row = within(screen.getByRole("rowheader").closest("tr")!);
  for (const label of ["6,930,654", "1,389 ms", "1.14%", "30 / 30", /\$3,314.21/]) row.getByText(label);
  select("web-gateway");
  screen.getByText("29 of 30 service-days reported");
  screen.getByRole("button", { name: "Missing observation" });
  screen.getByText("October 19, 2026");
  select("payments-api");
  screen.getByText("2 issues");
  screen.getByText("10,091 total errors");
  select("ledger");
  screen.getByText(/No data issues/);
  select("auth-api");
  select("media-resize");
  screen.getByText(/29 of 30 service-days with valid latency/);
  screen.getByText("October 5, 2026");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(headers()).toHaveLength(8);
  screen.getByText("44,229,319");
  screen.getByText("6 issues");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each(["HTTP", "network", "JSON", "shape", "row", "issue"] as const)(
  "recovers from %s failure",
  async (kind) => {
    const failure = {
      HTTP: new Response("private", { status: 500 }),
      JSON: new Response("{"),
      shape: Response.json({}),
      row: Response.json({ ...data, rows: [null, ...data.rows.slice(1)] }),
      issue: Response.json({ ...data, issues: [{}] }),
      network: null,
    }[kind];
    const fetcher = vi.fn();
    if (failure) fetcher.mockResolvedValueOnce(failure);
    else fetcher.mockRejectedValueOnce(new Error("private"));
    mount(fetcher.mockResolvedValueOnce(Response.json(data)));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).not.toContain("private");
    expect(screen.queryByText("Total requests")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(screen.getByRole("status").textContent).toContain("Loading");
    await screen.findByText("44,229,319");
    expect(fetcher).toHaveBeenCalledTimes(2);
  },
);

test("missing readings and zero traffic have different presentations", async () => {
  const zero = { ...raw[0], requests: 0, errors: 0, cost_usd: 0, p95_ms: null };
  mount(vi.fn().mockResolvedValue(Response.json(normalizeUsage([zero]))));
  const service = await screen.findByLabelText("Service");
  screen.getByText("0 total errors");
  expect(screen.getAllByText("$0.00")).toHaveLength(2);
  expect(screen.getAllByText("Unavailable").length).toBeGreaterThan(1);
  fireEvent.change(service, { target: { value: data.meta.services.find((s) => s !== zero.service) } });
  screen.getByText("No readings for this period");
  expect(screen.queryByText("$0.00")).toBeNull();
});

test("search intersects service and invalid drafts preserve applied results", async () => {
  const requests = mount();
  const query = await screen.findByRole("searchbox");
  const change = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });
  change(query, " API ");
  expect(screen.getAllByRole("rowheader")).toHaveLength(2);
  expect(screen.getAllByRole("option")).toHaveLength(9);
  change(screen.getByRole("combobox"), "ledger");
  screen.getByText("No services found");
  fireEvent.click(screen.getByLabelText("Clear search"));
  fireEvent.click(screen.getByText("Last 7 days"));
  change(screen.getByLabelText("Through"), "2026-10-01");
  screen.getByText(/start date must/);
  expect(screen.getByText("Apply").hasAttribute("disabled")).toBe(true);
  screen.getByText("7 of 7 service-days reported");
  fireEvent.click(screen.getByText("Cancel"));
  change(screen.getByLabelText("From"), "2026-10-30");
  fireEvent.click(screen.getByText("Apply"));
  screen.getByText("1 of 1 service-days reported");
  fireEvent.click(screen.getByText("Reset"));
  screen.getByText("44,229,319");
  expect(requests).toHaveBeenCalledTimes(1);
});

test("performance, service and full dataset evidence retain the selection", async () => {
  const requests = mount();
  const open = async (name: string) => {
    const trigger = await screen.findByRole("button", { name });
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog");
    return {
      dialog: within(dialog),
      close: () => {
        fireEvent.click(within(dialog).getByText("Close"));
        expect(document.activeElement).toBe(trigger);
      },
    };
  };
  const search = await open("Investigate search");
  expect(search.dialog.getAllByRole("rowheader")).toHaveLength(14);
  search.dialog.getByText("1,389 ms");
  search.close();
  const service = screen.getByRole("combobox");
  fireEvent.change(service, { target: { value: "web-gateway" } });
  const gateway = await open("web-gateway");
  expect(gateway.dialog.getAllByText("29 / 30")).toHaveLength(2);
  gateway.close();
  fireEvent.click(screen.getByText("Data notes"));
  fireEvent.click(screen.getByText("View all data notes"));
  screen.getByText("Entire dataset");
  const conflict = await open("Conflicting observations");
  conflict.dialog.getByText("Retained · Row 147");
  conflict.dialog.getByText("Quarantined · Row 152");
  conflict.dialog.getByText("588,035");
  conflict.close();
  expect((service as HTMLSelectElement).value).toBe("web-gateway");
  expect(requests).toHaveBeenCalledTimes(1);
});

test("effective single-service P95, daily readings, automatic fallback and sorting", async () => {
  const requests = mount();
  const query = await screen.findByRole("searchbox");
  const button = (name: string) => screen.getByRole("button", { name });
  expect(button("Daily P95").hasAttribute("disabled")).toBe(true);
  fireEvent.change(query, { target: { value: "media" } });
  fireEvent.click(button("Daily P95"));
  fireEvent.click(button("Data table"));
  const daily = within(screen.getByRole("table", { name: "Daily readings" }));
  expect(daily.getAllByRole("rowheader")).toHaveLength(30);
  const gap = within(daily.getByText("October 5, 2026").closest("tr")!);
  gap.getByText("Unavailable");
  gap.getByText("56,975");
  fireEvent.click(button("Clear search"));
  expect(
    within(screen.getByRole("group", { name: "Chart metric" }))
      .getByRole("button", { name: "Error rate" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  fireEvent.click(button("Chart"));
  fireEvent.click(button("Errors"));
  expect(screen.getAllByRole("rowheader")[0].textContent).toBe("reports");
  expect(button("Errors").closest("th")?.getAttribute("aria-sort")).toBe("ascending");
  expect(requests).toHaveBeenCalledTimes(1);
});

test("deep link, draft isolation, P95 correction and history restore", async () => {
  history.replaceState(null, "", "/?service=search&metric=p95");
  const fetcher = mount();
  const service = await screen.findByRole("combobox");
  expect((service as HTMLSelectElement).value).toBe("search");
  fireEvent.change(screen.getByLabelText("From"), { target: { value: "2027-01-01" } });
  expect(location.search).not.toContain("from");
  fireEvent.change(service, { target: { value: "" } });
  expect(location.search).toBe("");
  history.replaceState(null, "", "/?service=ledger");
  fireEvent.popState(window);
  expect((service as HTMLSelectElement).value).toBe("ledger");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each(["ok", "denied", "absent"])("clipboard %s", async (mode) => {
  const writeText = vi.fn(async () => {
    if (mode === "denied") throw new Error();
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: mode === "absent" ? undefined : { writeText },
  });
  mount();
  fireEvent.change(await screen.findByRole("combobox"), { target: { value: "search" } });
  fireEvent.click(screen.getByText("Share"));
  const input = screen.getByLabelText("Dashboard link") as HTMLInputElement;
  expect(input.value).toBe(location.origin + "/?service=search");
  fireEvent.click(screen.getByText("Copy link"));
  if (mode === "ok") {
    await screen.findByText("Link copied.");
    expect(writeText).toHaveBeenCalledWith(input.value);
  } else {
    await screen.findByText("Copy the selected link manually.");
    expect(input.selectionEnd).toBe(input.value.length);
    expect(input.selectionStart).toBe(0);
  }
});

test("download cleanup on repeated clicks and disabled empty export", async () => {
  mount();
  fireEvent.click(await screen.findByText("Export CSV"));
  const revoke = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = () => "blob:test";
      static revokeObjectURL = revoke;
    },
  );
  vi.useFakeTimers();
  try {
    fireEvent.click(screen.getByText("Download CSV"));
    fireEvent.click(screen.getByText("Download CSV"));
    expect(click).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
    click.mockRestore();
  }
  fireEvent.click(screen.getByText("Close"));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "none" } });
  expect(screen.getByText("Export CSV").hasAttribute("disabled")).toBe(true);
});

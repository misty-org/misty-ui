import html from "../src/patterns/GuestThreadBrowser.gohtml?raw";
import { runInNewContext } from "node:vm";
import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, waitFor } from "@testing-library/dom";

const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const upload = (name: string, text: string) => {
  const bytes = new TextEncoder().encode(text);
  return { name, size: bytes.length, arrayBuffer: async () => bytes.buffer };
};
const add = (...files: ReturnType<typeof upload>[]) =>
  fireEvent.change(el("files"), { target: { files } });

async function open() {
  document.body.innerHTML = html.slice(
    html.indexOf("<body>") + 6,
    html.indexOf("<script"),
  );
  const calls: Record<string, unknown>[] = [];
  const session = "s".repeat(43);
  const fetch = vi.fn(async (url: string, data: RequestInit) => {
    expect(url).toBe("/v1/guest/session");
    expect(data.credentials).toBe("omit");
    calls.push(JSON.parse(String(data.body)));
    return new Response(
      JSON.stringify({
        session,
        scope: "comment",
        expires_at: new Date(Date.now() + 60000).toISOString(),
      }),
    );
  });
  runInNewContext(html.match(/<script[^>]*>([\s\S]*?)<\/script>/)![1], {
    window: {
      location: { hash: "#view_" + "a".repeat(43) },
      history: { replaceState: vi.fn() },
      addEventListener: vi.fn(),
    },
    document,
    fetch,
    crypto,
    TextEncoder,
    TextDecoder,
    AbortSignal,
    setInterval: vi.fn(),
    setTimeout: vi.fn(),
    clearTimeout: vi.fn(),
    clearInterval: vi.fn(),
  });
  el("name").value = "Visitor";
  fireEvent.submit(el("entry"));
  await waitFor(() => expect(el("comment").hidden).toBe(false));
  el("text").value = "Review these";
  return { calls, session, fetch };
}

afterEach(() => {
  document.body.replaceChildren();
});
it("previews inert file text and posts only retained files on explicit submission", async () => {
  const { calls, session } = await open();
  const markup = "<img src=https://example.invalid>";
  add(upload("one.md", markup), upload("two.txt", "removed"));
  await waitFor(() => expect(el("attached").textContent).toContain(markup));
  expect(el("attached").querySelector("img,a")).toBeNull();
  fireEvent.click(
    el("attached").querySelector('[aria-label="Remove two.txt"]')!,
  );
  expect(calls).toHaveLength(1);
  fireEvent.submit(el("comment"));
  await waitFor(() => expect(el("attached").textContent).toBe(""));
  expect(calls[1]).toEqual({
    action: "comment",
    session,
    request_id: expect.any(String),
    text: "Review these",
    files: [{ name: "one.md", text: markup }],
  });
});
it("keeps previous files on failed additions and clears in-flight reads on leave", async () => {
  const { calls } = await open();
  add(upload("keep.csv", "a,b"));
  await waitFor(() => expect(el("attached").textContent).toContain("a,b"));
  for (const file of [
    upload("x.jpg", "unsupported"),
    upload("x.txt", "a".repeat(16384)),
    upload("KEEP.CSV", "duplicate"),
    upload("x.md", "api_key=example"),
    upload("x.md", "x\u0000"),
  ]) {
    add(upload("other.txt", "second"), file);
    await Promise.resolve();
    await Promise.resolve();
    expect(el("attached").childElementCount).toBe(1);
  }
  add(upload("later.md", "never rendered"));
  fireEvent.click(el("leave"));
  await Promise.resolve();
  expect(el("attached").textContent).toBe("");
  expect(calls.map((call) => call.action)).toEqual(["open", "leave"]);
});
it("retains the exact same request on a lost reply and gives changed files a fresh request", async () => {
  const { fetch } = await open();
  add(upload("one.txt", "keep"), upload("two.md", "remove"));
  await waitFor(() => expect(el("attached").childElementCount).toBe(2));
  for (let i = 0; i < 2; i++) {
    fetch.mockRejectedValueOnce(new Error("lost response"));
    fireEvent.submit(el("comment"));
    await waitFor(() => expect(el("status").textContent).toContain("confirm"));
    expect(el("attached").childElementCount).toBe(2);
    expect(el("text").value).toBe("Review these");
  }
  fireEvent.click(
    el("attached").querySelector('[aria-label="Remove two.md"]')!,
  );
  fireEvent.submit(el("comment"));
  await waitFor(() => expect(el("attached").childElementCount).toBe(0));
  const [first, second, changed] = fetch.mock.calls
    .slice(1)
    .map(([, init]) => JSON.parse(String(init.body)));
  expect(first).toEqual(second);
  expect(changed.request_id).not.toBe(first.request_id);
  expect(changed.files).toEqual([{ name: "one.txt", text: "keep" }]);
});

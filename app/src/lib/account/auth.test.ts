import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "~/routes/api/auth/request-magic-link";
import { isSafeNextPath } from "./magic-link";
import { parseCookies } from "./session";

let dataDir = "";

beforeEach(async () => {
  dataDir = await mkdtemp(path.join(tmpdir(), "starter-auth-"));
  vi.stubEnv("APP_DATA_DIR", dataDir);
  vi.stubEnv("EMAIL_DELIVERY", "console");
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await rm(dataDir, { recursive: true, force: true });
});

const requestLink = async () => {
  const request = new Request("http://localhost/api/auth/request-magic-link", {
    method: "POST",
    body: JSON.stringify({ email: "owner@example.com" }),
  });
  const response = await POST({ request } as Parameters<typeof POST>[0]);
  return { status: response.status, body: await response.json() };
};

it("gives the sign-in link to the browser only in a dev build", async () => {
  expect((await requestLink()).body.devUrl).toContain("token=");

  vi.stubEnv("DEV", false);
  const { status, body } = await requestLink();
  expect(status).toBe(200);
  expect(JSON.stringify(body)).not.toContain("token=");
});

it("redirects only to paths on this site", () => {
  expect(isSafeNextPath("/account?tab=1")).toBe("/account?tab=1");
  for (const bad of ["//evil.example", "/\\evil.example", "/\t/evil.example", "https://evil.example"]) {
    expect(isSafeNextPath(bad)).toBeUndefined();
  }
});

it("reads the session past a malformed cookie", () => {
  expect(parseCookies("bad=%E0%A4%A; starter_session=abc").get("starter_session")).toBe("abc");
});

import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";

test("the preview server serves the portable game path without exposing repository files", async (t) => {
  const child = spawn(
    process.execPath,
    [new URL("../server.mjs", import.meta.url).pathname],
    {
      env: { ...process.env, PORT: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  t.after(async () => {
    child.kill();
    if (child.exitCode === null && child.signalCode === null)
      await once(child, "exit");
  });
  const lines = createInterface({ input: child.stdout });
  const [line] = await once(lines, "line");
  lines.close();
  const origin = new URL(line.replace("Local: ", "")).origin;
  const redirect = await fetch(origin, { redirect: "manual" });
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get("location"), "/kyoto-daily/");
  const page = await fetch(`${origin}/kyoto-daily/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /京都一景/);
  const script = await fetch(`${origin}/kyoto-daily/app.js`);
  assert.match(script.headers.get("content-type"), /javascript/);
  assert.equal(
    (await fetch(`${origin}/kyoto-daily/assets/scene-01.jpg`)).status,
    200,
  );
  assert.equal((await fetch(`${origin}/README.md`)).status, 404);
  assert.equal((await fetch(`${origin}/..%2fREADME.md`)).status, 404);
});

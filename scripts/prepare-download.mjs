import { createReadStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

const directory = process.argv[2];
const parts = [];
await mkdir(join(directory, "parts"), { recursive: true });
for await (const bytes of createReadStream(join(directory, "Cheese-Mac.dmg"), { highWaterMark: 1024 * 1024 })) {
  const hash = createHash("sha256").update(bytes).digest("hex");
  await writeFile(join(directory, "parts", hash), bytes);
  parts.push({ hash, size: bytes.length });
}
if (!parts.length) throw new Error("Empty installer");
await writeFile(join(directory, "parts.json"), JSON.stringify(parts));

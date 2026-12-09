import { macReleasesURL, releasePage } from "./site-config";
export type MacRelease = {
  name: string;
  version: string;
  sizeMB: number;
  downloadURL: string;
  releaseURL: string;
};
let cached: { value: MacRelease; expires: number } | undefined;
/** Read version and size from the stable Mac release's website installer. */
export function selectMacRelease(data: unknown): MacRelease | null {
  if (!data || typeof data !== "object") return null;
  const release = data as { name?: unknown; tag_name?: unknown; assets?: unknown };
  if (typeof release.tag_name !== "string" || !Array.isArray(release.assets)) return null;
  const match = /^mac-([0-9]+\.[0-9]+\.[0-9]+)-[0-9]+$/.exec(release.tag_name);
  if (!match) return null;
  const downloadURL = `${macReleasesURL}/download/${release.tag_name}/Cheese-Mac.dmg`;
  const image = release.assets.find(
    (asset) => asset?.name === "Cheese-Mac.dmg" && asset.browser_download_url === downloadURL,
  );
  if (!image) return null;
  return {
    name: typeof release.name === "string" ? release.name : `Cheese ${match[1]}`,
    version: match[1],
    sizeMB: Math.round(Number(image.size || 0) / 1e6),
    downloadURL,
    releaseURL: releasePage,
  };
}
export async function getMacRelease(): Promise<MacRelease | null> {
  if (cached && cached.expires > Date.now()) return cached.value;
  try {
    const response = await fetch(
      "https://api.github.com/repos/swi-parth-ft/cheese-releases/releases/latest",
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Cheese-Website",
        },
        signal: AbortSignal.timeout(4500),
      },
    );
    if (!response.ok) return cached?.value ?? null;
    const value = selectMacRelease(await response.json());
    if (value) cached = { value, expires: Date.now() + 5 * 60_000 };
    return value ?? cached?.value ?? null;
  } catch {
    return cached?.value ?? null;
  }
}

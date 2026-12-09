import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

// Exercise the pure selector without fetching GitHub or starting a web server.
const source = readFileSync(new URL("../lib/releases.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const configSource = readFileSync(new URL("../lib/site-config.ts", import.meta.url), "utf8");
const config = { exports: {} };
vm.runInNewContext(ts.transpileModule(configSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, config, { filename: "site-config.js" });
const sandbox = {
  exports: {},
  require(id) {
    assert.equal(id, "./site-config");
    return config.exports;
  },
};
vm.runInNewContext(compiled, sandbox, { filename: "releases.js" });
const { selectMacRelease } = sandbox.exports;
const tag = "mac-0.5.1-175";
const app = {
  name: "Cheese-Mac.dmg",
  browser_download_url: `https://github.com/swi-parth-ft/cheese-releases/releases/download/${tag}/Cheese-Mac.dmg`,
  size: 220_864_921,
};
const release = (assets) => ({ name: "Cheese 0.5.1 (175)", tag_name: tag, assets });
const checks = [
  ["uses the permanent latest DMG for website download buttons", () => {
    assert.equal(config.exports.macDownloadURL,
      "https://github.com/swi-parth-ft/cheese-releases/releases/latest/download/Cheese-Mac.dmg");
  }],
  ["selects the DMG and exposes its release details", () => {
    const selected = selectMacRelease(release([app]));
    assert.equal(selected.name, "Cheese 0.5.1 (175)");
    assert.equal(selected.version, "0.5.1");
    assert.equal(selected.sizeMB, 221);
    assert.equal(selected.downloadURL, app.browser_download_url);
  }],
  ["skips the updater ZIP and setup archive", () => {
    const updater = { ...app, name: "Cheese-0.5.1-175-arm64.zip" };
    const setup = { ...app, name: "Cheese-Update-Setup.zip" };
    assert.equal(selectMacRelease(release([updater, setup])), null);
    assert.equal(selectMacRelease(release([setup, updater, app])).downloadURL, app.browser_download_url);
  }],
  ["rejects an installer from a different release tag", () => {
    assert.equal(selectMacRelease(release([{ ...app, browser_download_url: app.browser_download_url.replace(tag, "mac-0.5.1-174") }])), null);
  }],
  ["rejects legacy DMG assets", () => {
    assert.equal(selectMacRelease(release([{ ...app, name: "Cheese.dmg" }])), null);
  }],
  ["rejects an untrusted host and non-HTTPS URLs", () => {
    for (const url of [
      "https://github.com.evil.test/swi-parth-ft/cheese-releases/releases/download/file",
      "http://github.com/swi-parth-ft/cheese-releases/releases/download/file",
    ]) assert.equal(selectMacRelease(release([{ ...app, browser_download_url: url }])), null);
  }],
  ["rejects downloads outside the configured repository", () => {
    assert.equal(selectMacRelease(release([{ ...app, browser_download_url: "https://github.com/other/repo/releases/download/file" }])), null);
  }],
  ["rejects credential-bearing download URLs", () => {
    assert.equal(selectMacRelease(release([{ ...app, browser_download_url: "https://user:pass@github.com/swi-parth-ft/cheese-releases/releases/download/file" }])), null);
  }],
  ["handles a missing or malformed API asset without throwing", () => {
    for (const data of [null, {}, { assets: "invalid" }, release([]), release([null, {}, { name: app.name }])]) {
      assert.equal(selectMacRelease(data), null);
    }
  }],
];
for (const [name, check] of checks) {
  check();
  console.log(`PASS ${name}`);
}
console.log(`${checks.length} release-selection checks passed.`);

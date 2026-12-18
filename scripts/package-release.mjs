import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const version = "0.6.1";
const required = [
  `AutoYar-Setup-${version}-x64.exe`,
  `AutoYar-Portable-${version}-x64.exe`,
  `AutoYar-Portable-${version}-x64.zip`,
  `AutoYar-${version}-Chrome.zip`,
  `AutoYar-${version}-Source.zip`,
  `AutoYar-${version}-Enterprise.zip`
];

await mkdir(dist, { recursive: true });
for (const filename of required) {
  await readFile(path.join(dist, filename));
}
const goVersion = execFileSync("go", ["version"], { cwd: root, encoding: "utf8" }).match(/go\d+\.\d+(?:\.\d+)?/)?.[0];
if (!goVersion) throw new Error("Could not determine Go toolchain version for the SBOM");
const localReport = await readFile(path.join(root, "docs", "TEST_REPORT.md"), "utf8");
const releaseReport = `${localReport.trimEnd()}\n\n## Windows x64 package job\n\n- Go toolchain: \`${goVersion}\`.\n- Windows x64 build, \`go vet\`, setup extraction smoke test, portable extraction smoke test and embedded bundle hashes completed before packaging.\n- Release assets were produced by \`scripts/build-windows.ps1\`; their SHA-256 values are in \`SHA256SUMS.txt\`.\n`;
const reportWithEnterpriseNote = releaseReport.replace(
  "- Release assets were produced",
  "- The enterprise zip is an evaluation bundle; it is not a signed CRX or force-install package.\n- Release assets were produced"
);
await writeFile(path.join(dist, `AutoYar-${version}-TestReport.md`), reportWithEnterpriseNote, "utf8");
const sbom = {
  bomFormat: "CycloneDX",
  specVersion: "1.6",
  serialNumber: `urn:uuid:${randomUUID()}`,
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: { components: [{ type: "application", name: "AutoYar release packager", version: version }] }
  },
  components: [
    { type: "application", name: "AutoYar", version, purl: `pkg:generic/autoyar@${version}` },
    { type: "library", name: "Go standard library", version: goVersion.slice(2), scope: "required" }
  ]
};
await writeFile(path.join(dist, "SBOM.json"), `${JSON.stringify(sbom, null, 2)}\n`, "utf8");

const files = (await readdir(dist)).filter(name => name !== "SHA256SUMS.txt").sort();
const allowed = new Set([...required, `AutoYar-${version}-TestReport.md`, "SBOM.json"]);
const unexpected = files.filter(name => !allowed.has(name));
if (unexpected.length) throw new Error(`Unexpected files in dist: ${unexpected.join(", ")}`);
const checksums = [];
for (const filename of files) {
  const contents = await readFile(path.join(dist, filename));
  checksums.push(`${createHash("sha256").update(contents).digest("hex")}  ${filename}`);
}
await writeFile(path.join(dist, "SHA256SUMS.txt"), `${checksums.join("\n")}\n`, "utf8");
process.stdout.write(`${checksums.length} release file checksums written to dist/SHA256SUMS.txt\n`);

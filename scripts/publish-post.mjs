import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fromMarkdown } from "mdast-util-from-markdown";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const slug = process.argv[2];
function stop(message) {
  console.error(message);
  process.exit(1);
}

if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) stop("Contoh: npm run publish:post -- setup-proxmox");
if (git("branch", "--show-current") !== "main") stop("Jalankan dari branch main.");
if (git("diff", "--cached", "--name-only")) stop("Selesaikan perubahan Git yang sudah di-stage dulu.");
const dir = "src/content/posts";
const file = `${dir}/${slug}.md`;
if (!existsSync(file) || existsSync(`${dir}/${slug}.mdx`)) stop("Periksa nama file .md dan pastikan slug unik.");
const source = readFileSync(file, "utf8");
const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\s*$/m);
if (!frontmatter || !/^draft:[ \t]*false[ \t]*$/m.test(frontmatter[1])) stop("Ubah draft menjadi false saat siap terbit.");

const files = new Set([file]);
function collect(node) {
  if (node.type === "image" && !/^(https?:|\/)/.test(node.url)) {
    const path = decodeURIComponent(node.url).replace(/^\.\//, "");
    if (!/^assets\/[^/]+\.(png|jpe?g|webp|gif|avif|svg)$/i.test(path)) stop(`Gunakan gambar dari posts/assets: ${path}`);
    files.add(`${dir}/${path}`);
  }
  node.children?.forEach(collect);
}
collect(fromMarkdown(source.slice(frontmatter[0].length)));
execFileSync("npm", ["run", "build"], { stdio: "inherit" });
if (!existsSync(`dist/posts/${slug}/index.html`)) stop("Artikel tidak ditemukan di hasil build.");
console.log([...files].join("\n"));
if (process.argv.includes("--dry-run")) process.exit(0);
git("add", "--", ...files);
if (git("diff", "--cached", "--name-only")) git("commit", "-m", `Publish ${slug}`, "--", ...files);
execFileSync("git", ["push", "origin", "main"], { stdio: "inherit" });

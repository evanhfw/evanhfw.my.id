import { existsSync, readFileSync, writeFileSync } from "node:fs";

const [slug, category = "homelab"] = process.argv.slice(2);
if (existsSync(`src/content/posts/${slug}.mdx`)) throw new Error("Slug sudah dipakai artikel MDX.");
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !["apps", "cv", "homelab"].includes(category)) {
  console.error("Contoh: npm run new:post -- setup-proxmox homelab");
  process.exit(1);
}

const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
const file = `src/content/posts/${slug}.md`;
const body = readFileSync("src/content/templates/Artikel.md", "utf8")
  .replace("{{title}}", slug.replaceAll("-", " "))
  .replace("{{date}}", date)
  .replace("category: homelab", `category: ${category}`);
writeFileSync(file, body, { flag: "wx" });
console.log(`Draft: ${file}\nPreview dengan npm run dev di /posts/${slug}`);

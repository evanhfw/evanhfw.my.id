# Evan Hanif Widiatama — Personal Portfolio

Minimalist personal portfolio and engineering notes built with **Astro**, **Tailwind CSS v4**, **MDX**, and **Umami** analytics.

## Local Development

```bash
npm install
npm run dev
```

Build static output into `dist/`:

```bash
npm run build
npm run preview
```

## Customization

- **Profile, social links & photo:** edit `src/data/site.ts`. Drop your portrait into `public/images/avatar.jpg` and set `avatar: "/images/avatar.jpg"`.
- **Projects:** edit `src/data/projects.ts`.
- **Homelab overview:** edit `src/data/homelab.ts` and `public/images/homelab-topology.svg`.
- **New articles:** add a `.md` or `.mdx` file in `src/content/posts/`.

## Umami Analytics

Configure `PUBLIC_UMAMI_SCRIPT_URL` and `PUBLIC_UMAMI_WEBSITE_ID` in your hosting environment variables (e.g. Cloudflare). Tracking is skipped automatically during local development (`npm run dev`).

## Menulis di Obsidian

Buka folder `src/content` sebagai vault. Gunakan Markdown biasa untuk artikel baru. Tiga artikel lama memakai komponen MDX dan tetap bisa diedit di editor kode.

1. Jalankan `npm run new:post -- setup-proxmox homelab` dari root proyek. Ganti slug dan kategori sesuai kebutuhan (`homelab`, `apps`, atau `cv`). Alternatif di Obsidian, buat catatan di root vault, beri nama slug, pilih **Templates → Insert template → Artikel**, lalu pindahkan ke `posts` sebelum memasukkan gambar.
2. Buka `posts/setup-proxmox.md`. Isi judul, ringkasan, tanggal, tag, dan waktu baca. Mulai isi dengan heading level dua karena judul sudah ditampilkan otomatis.
3. Tempel gambar di dalam catatan. Obsidian menyimpan lampiran di `posts/assets`. Gunakan format `![Deskripsi](assets/foto.png)`. Hindari wikilink dan gambar referensi.
4. Jalankan `npm run dev` dan buka /writing. Draft tampil di server pengembangan saja. Simpan `draft: true` selama menulis. Draft tidak tersalin ke GitHub melalui perintah publish, jadi cadangkan catatan lokal secara terpisah.
5. Saat siap, isi `draft: false`. Dari branch main, jalankan `npm run publish:post -- setup-proxmox --dry-run` untuk memeriksa build dan daftar file. Jalankan tanpa `--dry-run` untuk commit artikel dan gambar lokal yang disisipkan, lalu push main ke origin. Push juga mengirim commit lokal sebelumnya yang belum terkirim. File lain seperti cover di public perlu di-commit terpisah.

## Cloudflare Pages

Hubungkan repo GitHub melalui Git integration, pilih branch `main`, build command `npm run build` dan output `dist`. Setiap push ke main memicu build setelah integrasi aktif. Periksa hasil deployment sebelum menghubungkan domain.

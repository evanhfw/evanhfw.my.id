<h1 align="center">Evan Hanif Widiatama</h1>
<p align="center">
  <strong>Portofolio &amp; catatan teknis</strong><br>
  Backend · Computer Vision · Homelab
</p>

<p align="center">
  <a href="#mulai-lokal">Mulai lokal</a> ·
  <a href="#menulis-di-obsidian">Menulis di Obsidian</a> ·
  <a href="#mengatur-konten">Mengatur konten</a> ·
  <a href="#cloudflare-workers">Cloudflare Workers</a>
</p>

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Desktop · Dark</strong><br>
      <a href="docs/screenshots/desktop-dark.png"><img src="docs/screenshots/desktop-dark.png" width="480" alt="Beranda Desktop · Dark dengan proyek contoh"></a>
    </td>
    <td align="center" width="50%">
      <strong>Desktop · Light</strong><br>
      <a href="docs/screenshots/desktop-light.png"><img src="docs/screenshots/desktop-light.png" width="480" alt="Beranda Desktop · Light dengan proyek contoh"></a>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>Mobile · Dark</strong><br>
      <a href="docs/screenshots/mobile-dark.png"><img src="docs/screenshots/mobile-dark.png" width="245" alt="Beranda Mobile · Dark dengan proyek contoh"></a>
    </td>
    <td align="center" width="50%">
      <strong>Mobile · Light</strong><br>
      <a href="docs/screenshots/mobile-light.png"><img src="docs/screenshots/mobile-light.png" width="245" alt="Beranda Mobile · Light dengan proyek contoh"></a>
    </td>
  </tr>
</table>

<p align="center"><sub>Proyek dalam pratinjau ini hanya contoh. Klik gambar untuk melihat ukuran penuh.</sub></p>

Aku menulis di **Obsidian** dan menyimpan artikel sebagai Markdown di repo ini. **Astro** membangun halaman statis, RSS, dan sitemap dari sumber yang sama. Tampilan memakai **Tailwind CSS v4** dan mengikuti tema perangkat sampai pengunjung memilih tema sendiri.

## Mulai lokal

Dari direktori utama proyek, jalankan dengan Node.js dan npm.

```bash
npm ci
npm run dev
```

Buka [beranda lokal](http://localhost:4321/) atau [Writing](http://localhost:4321/writing) untuk melihat perubahan saat menyimpan file.

| Perintah | Hasil |
| --- | --- |
| `npm run dev` | Server lokal dengan pratinjau draft di Writing |
| `npm run build` | Situs statis di `dist/` tanpa halaman draft |
| `npm run preview` | Pratinjau hasil build terakhir |

## Menulis di Obsidian

Buka [src/content](src/content) sebagai vault di Obsidian. Contoh berikut memakai slug `setup-proxmox`, yang juga menentukan alamat artikel di `/posts/setup-proxmox/`.

### 1. Buat draft

```bash
npm run new:post -- setup-proxmox homelab
```

Pilih kategori `cv` untuk AI & Vision, `apps` untuk Apps, atau `homelab` untuk Homelab. Buka `posts/setup-proxmox.md` di Obsidian.

<details>
<summary>Membuat draft langsung dari Obsidian</summary>

Buat catatan di direktori utama vault dan beri nama sesuai slug. Pilih **Templates → Insert template → Artikel**, lalu pindahkan catatan ke `posts/` sebelum menambahkan gambar. [Template artikel](src/content/templates/Artikel.md) sudah mengatur `draft: true`.

</details>

### 2. Tulis dan periksa

- Isi judul, ringkasan, tanggal, kategori, tag, dan waktu baca di bagian atas file.
- Mulai isi artikel dengan `##` karena halaman sudah menampilkan judul utama.
- Tempel gambar ke catatan. Obsidian menyimpan gambar di `posts/assets/`. Gunakan format Markdown seperti `![Dashboard Proxmox](assets/dashboard.png)` agar skrip publikasi mengenali lampirannya.
- Biarkan `draft: true` selama menulis. Periksa hasilnya di [Writing lokal](http://localhost:4321/writing).

### 3. Publikasikan

Ubah `draft` menjadi `false`, lalu periksa hasil build dan daftar file yang akan dikirim.

```bash
npm run publish:post -- setup-proxmox --dry-run
```

Jika daftar file sudah sesuai, jalankan perintah berikut dari branch `main` dengan staging area kosong.

```bash
npm run publish:post -- setup-proxmox
```

Skrip membuat commit berisi artikel dan gambar lokal yang disisipkan, lalu menjalankan `git push origin main`. Commit sampul di `public/` secara terpisah jika diperlukan.

> [!NOTE]
> Push juga mengirim commit lokal sebelumnya di `main`. Penanda `draft: true` menyembunyikan artikel dari situs publik, tetapi Git tetap bisa melacak file tersebut. Cadangkan draft lokal yang belum masuk Git.

## Mengatur konten

| Bagian | Lokasi |
| --- | --- |
| Nama, peran, tautan sosial, dan navigasi | [site.ts](src/data/site.ts) |
| Foto profil dan bio | [avatar.jpg](public/images/avatar.jpg) · [Intro.astro](src/components/Intro.astro) |
| AI & Vision dan Apps | [projects.ts](src/data/projects.ts) |
| Deskripsi, perangkat, dan layanan Homelab | [homelab.ts](src/data/homelab.ts) |
| Artikel Markdown atau MDX | [posts/](src/content/posts) · [Skema konten](src/content.config.ts) |
| Warna dan tipografi | [global.css](src/styles/global.css) |

Tandai proyek dengan `featured: true` untuk menampilkannya di beranda. Bagian proyek dan tulisan terbaru muncul otomatis saat ada konten yang sesuai.

## Cloudflare Workers

Repo ini menggunakan **Cloudflare Workers (Static Assets)** melalui konfigurasi [wrangler.jsonc](wrangler.jsonc). Hubungkan repo GitHub di **Workers & Pages** dan gunakan pengaturan berikut.

| Pengaturan | Nilai |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Setelah integrasi aktif, setiap push ke `main` memicu deployment produksi. Periksa situs di alamat `workers.dev` sebelum menghubungkan domain `evanhfw.my.id`.

<details>
<summary>Analitik opsional dengan Umami</summary>

Tambahkan kedua variabel berikut ke **Build variables** di pengaturan Cloudflare Workers, lalu jalankan deployment baru.

| Variabel | Isi |
| --- | --- |
| `PUBLIC_UMAMI_SCRIPT_URL` | URL skrip pelacakan Umami |
| `PUBLIC_UMAMI_WEBSITE_ID` | ID situs dari dasbor Umami |

Situs hanya memuat skrip analitik pada build produksi jika kedua variabel tersedia. Mode `npm run dev` melewati pelacakan.

</details>

## Lisensi

Kode sumber situs, dasbor homelab, dan sistem monitoring tersedia di bawah [Lisensi MIT](LICENSE). Jika kamu menggunakan kode ini, sertakan pemberitahuan hak cipta dan teks lisensinya.

Artikel, teks portofolio, foto, avatar, dan materi identitas pribadi milik Evan Hanif Widiatama dikecualikan dari lisensi MIT, termasuk yang tertanam dalam berkas kode. © 2026 Evan Hanif Widiatama. All rights reserved.

Aset pihak ketiga mengikuti ketentuan pemilik masing-masing. Ikon layanan dari Dashboard Icons menggunakan [Apache License 2.0](public/images/services/LICENSE.txt). Lihat [kredit ikon](public/images/services/CREDITS.txt).

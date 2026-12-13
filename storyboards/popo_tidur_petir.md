# Popo Terbangun karena Petir

**Storyboard · 8 detik · 30 fps · 16:9 · Tiga shot, enam panel**

**INT. RUANG TAMU — SORE MENDUNG.** Popo tidur di ujung kanan sofa. Kilat dari arah jendela menyapu dudukan. Sepersekian detik kemudian, suara guntur membuat Popo menyangga tubuhnya dengan telapak depan dan menatap ke kanan. Saat bunyinya menjauh, bahunya turun. Ia tetap terjaga.

![Enam panel storyboard Popo tidur, kilat, terbangun, dan kembali tenang](popo_tidur_petir.jpg)

## Shot list

| Panel | Waktu | Kamera dan staging | Gerak dan suara | Frame kunci |
| --- | --- | --- | --- | --- |
| **01 · Tidur pulas** | 0,00–1,80 dtk | **S01 · Wide tetap.** Sofa dan meja terlihat. Popo di dudukan kanan. Kepala bertumpu pada telapak, dengan bantal di belakang. | Punggung naik-turun pelan. Panggul dan telapak tetap bertumpu. Ambience hujan tipis dari kanan. | 34 |
| **02 · Tarik napas** | 1,80–2,90 dtk | **S02 · Close-up tetap.** Wajah, telinga, dan telapak depan masuk bingkai. | Lanjutkan fase napas dari shot lebar. Mata tertutup, telapak rileks. | 74 |
| **03 · Kilat** | 2,90–3,20 dtk | **S02 · Framing yang sama.** Cahaya putih kebiruan menyapu dari kanan layar dan surut. | Satu kilat singkat. Mata masih tertutup. Sisakan jeda sebelum guntur. | 89 |
| **04 · Guntur dan kaget** | 3,20–4,10 dtk | **S03 · Medium tetap.** Mulai dari pose yang sama di dudukan. Bingkai memberi ruang saat kepala terangkat. | Guntur masuk di 3,23 dtk. Telinga menegang lebih dulu, mata terbuka, lalu telapak depan menekan dudukan dan dada terangkat. Bagian belakang tubuh masih bertumpu. | 108 |
| **05 · Mencari sumber** | 4,10–6,30 dtk | **S03 · Framing yang sama.** Sisakan ruang pandang di kanan. | Mata bergerak ke kanan atas, kepala menyusul sedikit. Telapak tetap menopang dada. Ekor guntur memudar. | 145 |
| **06 · Tenang kembali** | 6,30–8,00 dtk | **S03 · Tahan.** Bantal dan tepi sofa tetap terlihat. | Bahu turun, embusan napas terdengar pelan, lalu satu kedipan. Popo masih terjaga. Hujan berlanjut. | 226 |

## Kontinuitas untuk animatic

- **Cahaya dan suara.** Kilat mulai pada frame 88, mencapai puncak pada frame 89, lalu surut dalam beberapa frame. Cut ke medium pada frame 97 saat Popo masih rebahan. Guntur masuk pada frame 98, sekitar sepertiga detik setelah awal kilat.
- **Sumbu dan kontak.** Sumber cahaya dan tatapan berada di kanan layar. Pertahankan dudukan, bantal, dan posisi panggul saat cut. Saat bangun, dorongan datang dari telapak depan sebelum dada bergerak.
- **Palet.** Gunakan palet ruang tamu yang sudah dipakai demo. Warna dingin muncul sesaat pada sisi yang menghadap jendela, kemudian warna sofa dan bulu kembali ke kondisi mendung.
- **Aset pembanding.** Panel memakai latar dan pose tidur dari demo serta ilustrasi `pose_bangun` untuk blocking. Panah pada panel bangun menunjukkan arah dada, tatapan, dan bahu untuk panduan saat menganimasikan rig.
- **Frame untuk QA.** Cek frame 54/55 dan 96/97 untuk kontinuitas, 88–91 untuk kilat, 98–108 untuk urutan reaksi, serta 145 dan 240 untuk tatapan, tumpuan, dan pose akhir.

Referensi visual proyek. [Demo Popo tidur](https://studio.bbliong.io/demo-popo) · [Palet Depth Ruang Tamu](https://studio.bbliong.io/backgrounds/palettes/living-room.html)

## Versi animasi

- Pilih **Putar dengan suara**. Audio mulai dari frame pertama supaya kilat, guntur, dan reaksi bisa ditinjau dalam satu putaran. [Popo Terbangun karena Petir di Puppet Studio](https://studio.bbliong.io/studio/index.html?scene=scenes/popo_tidur_petir.json)
- Pilih **Impor proyek** di Editor Rig dan buka `scenes/popo_tidur_petir.json`. Timeline editor menampilkan frame 0–239. Tarik titik kepala, telinga, atau telapak untuk mengubah pose di keyframe terpilih. Kamera, cahaya, dan audio ada di JSON adegan. [Editor Rig](https://studio.bbliong.io/studio/rig.html)
- Render 240 frame dengan trek stereo dari adegan.

  ```bash
  npm run render:chrome -- --scene scenes/popo_tidur_petir.json
  ```

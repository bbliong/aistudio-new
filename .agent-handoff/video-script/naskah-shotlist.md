# BENTENG AWAN — Kurir Kecil, Bantal Besar

**Episode orisinal keluarga · 138 detik · 17 shot · 16:9 · 30 fps (4.140 frame) · animasi 2D rigged**

> **Logline:** Saat hujan membuat semua orang stay di rumah, Belang mengajak keluarga bermain *Benteng Awan*: setiap kurir harus tiba di benteng bersama-sama, melewati "Raksasa Ngantuk" yang berpura-pura tidur di sofa. Popo nekat membawa Bantal Raja yang lebih besar dari tubuhnya, dan belajar bahwa menang bukan soal datang pertama — tapi datang bareng.

**Tema:** bermain keluarga. **Nada:** hangat, jenaka, ritme Bluey-style family slice-of-life; dialog dan lelucon orisinal (bukan saduran).

---

## 1. Karakter & Kanon

| Karakter | Pack | Skala & kanon | Peran dalam episode |
| --- | --- | --- | --- |
| **Popo** | `shared/characters/popo/character-full.json` | Female · small `0.70` · eyelashes + blush | Kurir kecil, pembawa **Bantal Raja**; nekat, bangga, mudah kewalahan |
| **Cupi** | `shared/characters/cupi/character-full.json` | Female · medium `0.96` · eyelashes + blush | Kakak; awalnya mengejek santai, lalu **minta izin** membantu alih-alih mengambil alih |
| **Bambang** | `shared/characters/bambang/character-full.json` | Male · large `1.18` | Ayah; jadi **Raksasa Ngantuk** di sofa. Tidurnya "setengah", hidungnya peka mangga |
| **Belang** | `shared/characters/belang/character-full.json` | Female · medium `0.98` · eyelashes + blush | Ibu; wasit + penjaga aturan + pembuka gerbang benteng |
| **Bobol** | `shared/characters/bobol/character-full.json` | Female · small `0.72` · eyelashes + blush | Kurir kedua; pembisik strategi, ekor Ido jadi masalah |
| **Ido** | `shared/characters/ido/character-full.json` | Female · small `0.70` · eyelashes + blush | Kurir pembawa mangkuk mangga; ekornya bergoyang tiap melangkah |
| **Naoki** | `shared/characters/naoki/character-full.json` | Male · small `0.68` · bayi manusia ber-hoodie biru · tanpa eyelashes/blush | **Penjaga Gerbang**; hanya bisa bilang "Awa!" dan bertepuk tangan untuk membuka benteng |

**Catatan pack:**
- Bobol tidak punya sprite `head_surprised`, `head_angry`, atau `head_blink`. Reaksi kaget/malu Bobol dibangun dari `head_base_blank` + brows `surprised`/`worried` + trigger tubuh.
- Naoki tidak berbahasa penuh; dialognya hanya "Awa!" (singkatan "Awan") + tawa/tepuk. Jangan beri kalimat verbal.
- Gerak kucing memakai `rendering.meshSkinning: true`; shading keluarga memakai palet pastel hangat (`contrast 0.95`, `saturation 0.96`, `brightness 1.02`, `sepia 0.04`, `edgeSoftnessPx 0.30`).
- Warna kostum/latar: interior sore hujan — kayu hangat, karpet krem, selimut biru langit, bantal oranye lembut, lampu tidur kuning hangat. Hoodie biru Naoki menjadi aksen warna di dalam benteng.

---

## 2. Set, Geografi, dan Sumbu 180°

**Set utama:** ruang tamu (`shared/backgrounds/naoki_sofa_bluey.png`), hujan pelan di jendela sepanjang episode. Tidak ada perpindahan lokasi.

```
  JENDELA HUJAN (kiri-belakang)                         JENDELA HUJAN
                                                            |
  [PINTU DAPUR]        [SOFA — pos Raksasa Ngantuk]     [BENTENG AWAN]
   layar KIRI           (Bambang rebah, tengah-belakang)    layar KANAN
       |                              |                        |
   GARIS MULAI ==== jalur kurir (KIRI → KANAN) ==== GERBANG BENTENG
                    (karpet + meja kopi rendah di tengah)

              KAMERA SELALU DARI SISI DEPAN (SELATAN)
```

- **Sumbu utama:** garis horizontal arah gerak kurir **kiri → kanan** (dari pintu dapur menuju benteng). Semua kamera tetap di sisi depan sofanya; penonton tidak pernah menyeberang ke belakang sofa.
- **Arah layar:** kurir selalu bergerak **kiri → kanan**; Bambang di sofa menghadap **kiri layar** saat menegur kurir; kurir menghadap **kanan layar** saat menghadap Bambang/benteng; Belang di layar kiri menghadap kanan saat memberi instruksi di awal, lalu menyeberang ke layar kanan (di luar frame) untuk menjadi pembuka gerbang di babak tengah–akhir.
- **Sumbu baru** hanya dipakai di dalam benteng (Shot 15–16), dibuka oleh insert netral **close-up Naoki** yang menghadap kiri layar ke arah pintu benteng. Shot 17 kembali ke **wide netral sumbu utama**.
- **SRS (shot-reverse-shot) dialog:**
  - **S02 ↔ S03 ↔ S04:** Belang (kiri, hadap kanan) ↔ Popo/Cupi (kanan, hadap kiri). Kamera tetap di depan.
  - **S12 (SRS-1/SRS-2):** Bambang (kanan, hadap kiri) ↔ Popo (kiri, hadap kanan). OTS Bambang dulu, lalu CU Popo di balik bantal.
  - **S13 (SRS-3):** Cupi (kiri, hadap kanan) dengan Popo di foreground kanan, kepada Bambang offscreen kanan. Tidak ada perpindahan sisi kamera.

---

## 3. Peta Awal–Tengah–Akhir

- **AWAL (0–41 dtk):** Hujan turun; Belang membuka permainan dan aturannya ("semua kurir harus sampai"). Popo memilih Bantal Raja. Cupi menggodanya. Bambang mengambil posisi sebagai Raksasa Ngantuk. Permainan dimulai.
- **TENGAH (41–110 dtk):** Bobol & Ido menyelinap dengan mangkuk mangga; Bambang setengah terbangun karena "bau mangga". Popo kewalahan dengan Bantal Raja, tersandung mainan bebek, dan Raksasa Ngantuk resmi bangun. Bambang menegur Popo; Cupi maju — bukan merebut bantal, tapi **minta izin memegang ujungnya**. Popo setuju dengan syarat ia tetap di depan. Semua kurir tiba di gerbang; Bambang ikut minta masuk.
- **AKHIR (110–138 dtk):** Naoki bertepuk dan mengangkat bendera kecil; gerbang dibuka, semua masuk benteng. Di dalam, berbagi mangga, tukar peran untuk besok, dan Belang bertanya, "Main lagi?" Serempak: "Lagi!"

---

## 4. Naskah Lengkap

### AWAL

**INT. RUANG TAMU — SORE HUJAN.** Hujan mengetuk jendela. Sofa penuh bantal dan selimut yang disusun jadi benteng kecil di kanan ruangan. Tumpukan bantal raksasa berwarna oranye duduk di sudut. BELANG berdiri di dekat pintu dapur, memegang sendok kayu seperti mikrofon. Di karpet: CUPI (bersila, tangan di pinggang), POPO (meloncat-loncat kecil), BOBOL dan IDO (miringkan kepala). Di sofa, BAMBANG rebah dengan bantal di perut, mata setengah terpejam, mengorok pelan dan lucu.

**BELANG** *(mengangkat sendok kayu)* — Hujan belum berhenti. Berarti…

**ANAK-ANAK** *(serempak, Popo paling kencang)* — Benteng Awan!

**BELANG** — Benteng Awan! Ayo, semua kurir siap.

Belang mencondong ke depan, menghitung dengan jari.

**BELANG** — Dengarkan. Benteng cuma terbuka kalau semua kurir sampai. Satu kurang, gerbangnya tidur.

**BOBOL** *(mengangkat tangan)* — Kalau aku paling akhir?

**BELANG** *(hangat)* — Ya kita tungguin.

Popo sudah berdiri di depan tumpukan bantal, dada membusung, menunjuk Bantal Raja yang ukurannya hampir sebesar dirinya.

**POPO** — Aku bawa Bantal Raja. Yang paling besar.

**POPO** *(menebalkan suara)* — Kurir kecil, bantal besar.

Cupi menoleh ke Popo, alis terangkat satu, senyum miring.

**CUPI** — Bantal Raja itu lebih besar dari badan kamu, Popo.

**POPO** — Justru itu. Kurir kecil, bantal besar.

**CUPI** *(nyengir)* — Nanti yang jadi bantal kamu.

Belang mengetuk sendok kayu satu kali.

**BAMBANG** *(dari sofa, mengatur posisi tidur)* — Raksasa Ngantuk siap. Tapi aku tidurnya setengah, ya.

**BELANG** — Mulai!

**POPO, BOBOL, IDO** *(berbisik)* — Ssst.

### TENGAH

Bobol dan Ido berjalan jinjit menyusuri karpet dari kiri ke kanan. Ido memeluk mangkuk berisi irisan mangga; ekornya bergoyang-goyang di tiap langkah.

**IDO** *(berbisik)* — Pelan-pelan. Mangga ini bukan maracas.

**BOBOL** *(melirik ekor Ido)* — Kamu yang ekornya jangan goyang.

**IDO** — Ekorku kalau jalan memang goyang.

Close-up Bambang: hidungnya bergerak, satu matanya membuka celah.

**BAMBANG** *(bergumam dalam tidur)* — Mmm… bau mangga.

Bobol dan Ido membeku di tempat, satu kaki terangkat, mangkuk menempel di dada. Mereka saling lirik.

**BOBOL** *(bisik)* — Dia mimpi mangga.

**IDO** *(lega)* — Bagus. Mimpiin terus.

**BOBOL** — Jalan.

Sekarang Popo. Ia berjalan kiri ke kanan dengan Bantal Raja menutupi separuh badannya; ia berjalan timpang, jinjit, dan tidak bisa melihat ke depan.

**POPO** *(tertahan bantal)* — Awas, kurir kecil lewat.

**CUPI** *(dari belakang, O.S.)* — Popo, Bantal Raja itu bukan pintu.

**POPO** — Aku bisa lihat kok. Sedikit.

Bantal melorot. Popo tersandung mainan bebek di lantai — *Kiiik!* Ia menangkap bantal tepat sebelum jatuh.

**POPO** — Ups. Bukan Popo. Itu bebek.

Di sofa, kedua mata Bambang terbuka penuh. Bantal di perutnya jatuh ke samping.

**BAMBANG** — Hah? Bebek?

Bambang menegur ke kiri layar, menunjuk Popo yang bersembunyi di balik Bantal Raja.

**BAMBANG** — Kurir! Berhenti di situ!

**POPO** *(suara teredam bantal)* — Bukan Popo. Ini bantal yang jalan.

**BAMBANG** — Bantal nggak punya kaki.

**POPO** — Yang ini punya.

Cupi melangkah masuk ke samping Popo, menghadap Raksasa Ngantuk.

**CUPI** — Raksasa, dia belum curang. Bantalnya aja yang kegedean.

Lalu ia menoleh ke Popo, membuka tangannya pelan.

**CUPI** — Boleh kakak pegang ujungnya?

Popo menunduk di balik bantal, ragu sebentar, lalu mengangguk kecil.

**POPO** — Boleh. Tapi aku bawa depan.

**CUPI** *(mengangguk, senyum)* — Deal.

Mereka berjalan beriringan, Popo di depan, Cupi memegang ujung bantal. Di depan gerbang benteng, Bobol dan Ido sudah menunggu; Ido masih memeluk mangkuk mangga. Bambang bangkit dari sofa dan mengangkat tangan seperti murid.

**BELANG** — Semua kurir sudah sampai?

**BOBOL** — Tinggal satu.

**IDO** — Dua. Mereka berdua.

**BELANG** *(mengangguk)* — Berdua tetap dihitung.

**BAMBANG** *(mengangkat tangan)* — Raksasa boleh ikut?

**BELANG** *(menahan senyum)* — Boleh. Jangan ngorok.

### AKHIR

Di dalam benteng, Naoki duduk memegang bendera kain kecil dari sendok kayu. Ia melihat ke kiri layar, lalu bertepuk tangan dua kali dan mengangkat bendera.

**BELANG** *(O.S.)* — Gerbang Benteng Awan… dibuka!

**NAOKI** *(bersemangat)* — Awa!

Selimut benteng tersingkap. Semua masuk dan tumpah ke bantal-bantal hangat di dalam. Popo rebah di atas Bantal Raja, terengah ringan. Ido meletakkan mangkuk mangga di tengah.

**POPO** — Ternyata berat juga, ya.

**CUPI** *(mengambil sepotong mangga untuk Popo)* — Makanya kita bawa berdua.

**POPO** *(mengunyah, mulut penuh)* — Tapi aku yang bawa depan.

**CUPI** — Iya. Kurir kecil paling kuat.

Bambang menunduk masuk lewat celah selimut, kepalanya hampir menyentuh langit-langit benteng.

**BAMBANG** — Besok aku jadi kurir. Kalian jadi raksasa.

**BOBOL** *(mengangkat tangan)* — Aku mau jadi raksasa yang baik.

Semua tertawa. Naoki bertepuk lagi; bantal-bantal bergetar pelan. Lampu tidur di dalam benteng menyala hangat.

**POPO** *(O.S.)* — Besok Bantal Raja lagi, ya?

**CUPI** *(O.S.)* — Besok kamu jadi raksasa.

**POPO** *(O.S., jeda)* — …Aku mau jadi bantal.

**BELANG** *(O.S.)* — Main lagi?

**SEMUA** *(O.S., serempak)* — Lagi!

Layar perlahan menghangat, hujan di jendela, benteng bergetar oleh tawa. **END CARD: BENTENG AWAN.**

---

## 5. Shot List (17 Shot · 138 Detik)

> Kode katalog gerak mengikuti trigger resmi `acting.triggers`: `alert_look`, `lean_in`, `point_gesture`, `nod_ack`, `offer_present`, `open_explain`, `hop_settle`, `warm_laugh`, `weight_shift`, `chest_tuck`, `hands_on_hips`, `turn_greet`, `sofa_vault`, `sofa_climb`, `tumble_flop`. Plus pose/dinamika rig: jinjit (`leg_crouch`/tiptoe), rebahan sofa (`choreography.lounges`), blik (`head_blink`). Preset brows: `happy`, `excited`, `curious`, `surprised`, `worried`, `skeptical`, `cheeky`, `smug`, `warm`, `relaxed`, `focused`, `laugh`, `shy`, `neutral`.

| # | Durasi & Timecode | Framing | Angle & Kamera | Sumbu 180° & Arah Layar | Aksi / Gerakan (Katalog) | Ekspresi | Dialog | Subtitle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **S01** | **8 dtk** · 00:00–00:08 · F1–240 | **Wide shot** (establishing seluruh ruang tamu + benteng) | Eye-level, statis; sedikit high-angle agar karpet, sofa, benteng terbaca | Netral. Belang layar kiri hadap kanan; anak-anak tengah hadap kiri; pintu dapur offscreen kiri; benteng kanan; jalur kurir kiri→kanan terpasang | Belang: `weight_shift` → `offer_present` (angkat sendok kayu); Popo: `hop_settle` ×2 di karpet; Bobol & Ido: `nod_ack`; Cupi: `hands_on_hips`; Bambang: rebah `lounges -38°`, napas pelan | Belang `happy` (torso_smile); Popo `excited` (torso_smile); Cupi `skeptical` (torso_side); Bobol `happy`; Ido `curious`; Bambang `relaxed` (torso_side, mata setengah) | **Belang:** "Hujan belum berhenti. Berarti…" **Anak-anak:** "Benteng Awan!" **Belang:** "Benteng Awan! Ayo, semua kurir siap." | #1–#3 (1,2–7,6 dtk) |
| **S02** | **9 dtk** · 00:08–00:17 · F241–510 | **Medium shot** Belang (SRS-1; pundak anak-anak di tepi kanan) | Eye-level, sedikit low angle (wibawa wasit), statis | SRS Belang: Belang layar kiri hadap kanan; anak-anak offscreen kanan. Kamera sisi depan, tidak menyeberang | Belang: `lean_in` → `point_gesture` (hitung aturan) → `open_explain`; Bobol: `lean_in` (angkat tangan); Ido: `nod_ack`; Popo: `hop_settle` ×2 (tidak sabar); Cupi: `weight_shift` | Belang `warm` → `focused` (torso_smile → torso_body); Bobol `curious`; Ido `happy`; Popo `excited`; Cupi `cheeky` (tipis) | **Belang:** "Dengarkan. Benteng cuma terbuka kalau semua kurir sampai. Satu kurang, gerbangnya tidur." **Bobol:** "Kalau aku paling akhir?" **Belang:** "Ya kita tungguin." | #4–#7 (8,5–16,6 dtk) |
| **S03** | **7 dtk** · 00:17–00:24 · F511–720 | **Close-up** Popo | Low angle setinggi lutut Popo, push-in halus 4% ke wajah | SRS Popo: Popo layar kanan hadap kiri (ke Belang). Pandangan sesaat ke kanan layar saat menunjuk bantal | Popo: `hop_settle` (mendarat, dada membusung) → `hands_on_hips` → `point_gesture` ke kanan layar (Bantal Raja offscreen) → `open_explain` | `excited` (torso_smile, mata lebar, brows naik, `head_blink` cepat) → `smug` di akhir | **Popo:** "Aku bawa Bantal Raja. Yang paling besar." **Popo:** "Kurir kecil, bantal besar." | #8–#9 (17,6–23,4 dtk) |
| **S04** | **8 dtk** · 00:24–00:32 · F721–960 | **Medium two-shot** Cupi (kiri) + Popo (kanan) | Eye-level, statis | SRS lanjutan: keduanya di sisi kanan sumbu; Cupi menoleh kanan ke Popo, Popo menoleh kiri ke Cupi; latar Belang offscreen kiri | Cupi: `hands_on_hips` → `lean_in` → `point_gesture` (bantal lalu Popo) → `weight_shift`; Popo: `weight_shift` → `point_gesture` balik → `hop_settle` kecil; Cupi `warm_laugh` tipis di akhir | Cupi `smug`/`cheeky` (torso_smile); Popo `smug` → `cheeky` (tidak gentar) | **Cupi:** "Bantal Raja itu lebih besar dari badan kamu, Popo." **Popo:** "Justru itu. Kurir kecil, bantal besar." **Cupi:** "Nanti yang jadi bantal kamu." | #10–#12 (24,4–31,4 dtk) |
| **S05** | **9 dtk** · 00:32–00:41 · F961–1230 | **Wide shot** (re-establish geografi permainan) | Eye-level, sedikit high angle, statis; seluruh jalur kiri→kanan terlihat | Wide netral sumbu utama. Bambang sofa tengah-belakang hadap kiri; kurir start kiri-tengah; gerbang benteng kanan | Bambang: rebah `lounges -38°`, `weight_shift` cari posisi → diam "tidur"; Belang: `point_gesture` (isyarat mulai) + `open_explain`; Popo: `hop_settle` → krouch; Bobol: `weight_shift`; Ido: `lean_in` (pegang mangkuk); Cupi: `hands_on_hips` → krouch | Bambang `relaxed` (torso_side); Belang `cheeky`; Popo `focused`; Bobol `excited`; Ido `curious`; Cupi `skeptical` → `focused` | **Bambang:** "Raksasa Ngantuk siap. Tapi aku tidurnya setengah, ya." **Belang:** "Mulai!" **Anak-anak:** "Ssst." | #13–#16 (32,6–40,6 dtk) |
| **S06** | **9 dtk** · 00:41–00:50 · F1231–1500 | **Medium shot** (Bobol & Ido, lateral tracking) | Eye-level, tracking kanan mengikuti langkah jinjit; tetap di depan sofa | Jalur kiri→kanan; Bobol & Ido hadap kanan layar, melirik kanan-depan (Bambang offscreen). Kamera tidak melewati garis | Ido: jinjit `weight_shift` berirama, `lean_in` membawa mangkuk (`carries`), `alert_look` ke ekornya sendiri; Bobol: `lean_in` (bisik) → `point_gesture` (ke ekor Ido) → `nod_ack`; keduanya langkah jinjit pendek | Bobol `focused` (torso_side, serius komik) → `cheeky`; Ido `worried` (mata melirik ekor, alis naik) → `happy` | **Ido** *(bisik)*: "Pelan-pelan. Mangga ini bukan maracas." **Bobol:** "Kamu yang ekornya jangan goyang." **Ido:** "Ekorku kalau jalan memang goyang." | #17–#19 (41,6–49,4 dtk) |
| **S07** | **7 dtk** · 00:50–00:57 · F1501–1710 | **Close-up** Bambang (mata, hidung, bantal di tepi bawah) | Eye-level dari ujung sofa, sedikit low angle, push-in halus 4% | Sumbu utama; Bambang layar kanan-tengah hadap kiri, mata melirik kiri layar | Bambang: `alert_look` (satu mata terbuka celah) → `lean_in` kecil (kepala terangkat, hidung mengendus) → `weight_shift` kembali rebah | `relaxed` (torso_side, mata tertutup) → `curious` (satu mata terbuka, alis miring) | **Bambang** *(bergumam setengah tidur)*: "Mmm… bau mangga." | #20 (51,4–53,6 dtk) |
| **S08** | **7 dtk** · 00:57–01:04 · F1711–1920 | **Medium two-shot** Bobol & Ido membeku, mangkuk di tengah | Eye-level, statis; komposisi beku komikal | Bobol & Ido layar kiri-tengah hadap kanan; melirik kanan layar ke Bambang offscreen kanan | Keduanya freeze mid-step (hold 1,2 dtk): Bobol satu kaki terangkat (`leg_crouch`/tiptoe), Ido `chest_tuck` merangkul mangkuk; Ido `alert_look` melirik; Bobol `nod_ack` pelan → keduanya `lean_in` dan lanjut jinjit saat aman | `surprised` (mata membulat) → `worried` (komik, alis naik) → `happy`/`relaxed` | **Bobol** *(bisik)*: "Dia mimpi mangga." **Ido** *(lega)*: "Bagus. Mimpiin terus." **Bobol:** "Jalan." | #21–#23 (57,4–63,6 dtk) |
| **S09** | **9 dtk** · 01:04–01:13 · F1921–2190 | **Medium shot** Popo + Bantal Raja (lateral tracking) | Eye-level, tracking kanan mengikuti Popo; sedikit low angle agar bantal terasa besar | Jalur kiri→kanan; Popo hadap kanan layar; bantal menutupi separuh badan; Bambang/sofa offscreen kanan-belakang | Popo: `weight_shift` timpang berulang (jinjit berat), `chest_tuck` memeluk bantal, `lean_in` menyeimbangkan, `hop_settle` saat hampir jatuh; Cupi O.S. | `focused` (mata menyipit di atas bantal, torso_body) → `smug` | **Popo** *(tertahan bantal)*: "Awas, kurir kecil lewat." **Cupi** *(O.S.)*: "Popo, Bantal Raja itu bukan pintu." **Popo:** "Aku bisa lihat kok. Sedikit." | #24–#26 (64,6–72,4 dtk) |
| **S10** | **6 dtk** · 01:13–01:19 · F2191–2370 | **Close-up** Popo + bantal, mainan bebek di foreground | Low angle, statis (snap komedi) | Popo layar kiri-tengah hadap kanan; jatuh condong ke kanan layar; bebek di foreground kanan-bawah | Popo: `lean_in` (bantal melorot) → tersandung (`weight_shift` mendadak + `hop_settle` menangkap bantal) → `alert_look` ke bawah; bebek mainan terinjak berbunyi "Kiiik!" | `surprised` (mata melebar, `head_blink`) → `worried` (alis naik, mulut kecil) | **Popo:** "Ups." *(SFX bebek: Kiiik!)* **Popo:** "Bukan Popo. Itu bebek." | #27–#29 (73,2–77,8 dtk) |
| **S11** | **4 dtk** · 01:19–01:23 · F2371–2490 | **Close-up** Bambang (mata terbuka penuh) | Eye-level, statis; reaksi "snap" 2 frame | Sumbu utama; Bambang hadap kiri layar (ke sumber suara) | Bambang: `alert_look` kuat (dada terangkat, bantal perut jatuh ke samping) → `lean_in` ke depan sofa | `surprised` (mata membuka penuh, pupil mengecil, alis naik; torso_body/side) | **Bambang:** "Hah? Bebek?" | #30 (79,4–82,0 dtk) |
| **S12** | **8 dtk** · 01:23–01:31 · F2491–2730 | **SRS-1:** Medium OTS Bambang → **SRS-2:** Close-up Popo di balik bantal | SRS-1 eye-level OTS statis; SRS-2 eye-level CU statis; tetap di depan garis | Bambang layar kanan hadap kiri; Popo layar kiri hadap kanan. Kamera sisi depan sumbu yang sama, tanpa cross | Bambang: `point_gesture` (menunjuk Popo) + `lean_in`; Popo: `chest_tuck` erat, `weight_shift` mundur setengah langkah, bantal di atas kepala, kaki kecil terlihat; Bambang `weight_shift` | Bambang `smug`/`angry` palsu (alis turun, main-main) → `skeptical`; Popo `worried` (mata mengintip di atas bantal) → `cheeky` | **Bambang:** "Kurir! Berhenti di situ!" **Popo** *(teredam bantal)*: "Bukan Popo. Ini bantal yang jalan." **Bambang:** "Bantal nggak punya kaki." **Popo:** "Yang ini punya." | #31–#34 (83,4–90,4 dtk) |
| **S13** | **9 dtk** · 01:31–01:40 · F2731–3000 | **SRS-3:** Medium shot Cupi (Popo + bantal di foreground kanan) | Eye-level, statis, push-in halus 3% ke Cupi | Cupi layar kiri hadap kanan (ke Bambang offscreen kanan); Popo foreground kanan 3/4 membelakangi kamera. Sumbu sama dengan S12 | Cupi: `lean_in` → `open_explain` ke kanan → `offer_present` (buka tangan ke Popo/bantal) → `nod_ack` → `chest_tuck` menunduk ke Popo; Popo: `weight_shift` ragu → `nod_ack` → `hop_settle` kecil | Cupi `warm` (torso_smile, alis lembut) → `cheeky`; Popo `worried` → `shy` → `happy` | **Cupi:** "Raksasa, dia belum curang. Bantalnya aja yang kegedean." **Cupi:** "Boleh kakak pegang ujungnya?" **Popo:** "Boleh. Tapi aku bawa depan." **Cupi:** "Deal." | #35–#39 (91,2–99,6 dtk) |
| **S14** | **10 dtk** · 01:40–01:50 · F3001–3300 | **Wide shot** semua kurir di depan gerbang Benteng Awan | Eye-level wide, statis; staging grup | Sumbu utama, jalur kiri→kanan tuntas: benteng kanan, sofa tengah-belakang, Belang + Bobol + Ido di kanan hadap kiri; Popo & Cupi masuk dari kiri hadap kanan | Bobol & Ido menunggu (`weight_shift`, Ido `carries` mangkuk); Popo & Cupi berjalan bersama (`weight_shift` serempak, `lean_in` menahan bantal) → `hop_settle` saat tiba; Bambang: `hands_on_hips` → `offer_present` (angkat tangan minta ikut) → `hop_settle` bangkit dari sofa; Belang: `point_gesture` (menghitung) → `nod_ack` → `open_explain` | Belang `warm`; Bobol `happy`; Ido `excited`; Popo `excited` (capek); Cupi `happy`; Bambang `cheeky` | **Belang:** "Semua kurir sudah sampai?" **Bobol:** "Tinggal satu." **Ido:** "Dua. Mereka berdua." **Belang:** "Berdua tetap dihitung." **Bambang:** "Raksasa boleh ikut?" **Belang:** "Boleh. Jangan ngorok." | #40–#45 (100,4–109,8 dtk) |
| **S15** | **7 dtk** · 01:50–01:57 · F3301–3510 | **Close-up** Naoki di dalam benteng, bendera kain kecil | Eye-level low, framing dari dalam/tepi benteng; fokus tajam pada Naoki | **Insert netral (sumbu baru):** Naoki layar kanan-tengah hadap kiri ke arah pintu benteng; menetralkan sumbu untuk S16 | Naoki: `hop_settle` (bounce duduk) → tepuk tangan dua kali (`hop_settle` ×2) → `offer_present` (angkat bendera) → `warm_laugh`; selimut mulai tersingkap dari kiri layar | `happy` → `laugh` (torso_smile, head_laugh, mata berbinar) | **Belang** *(O.S.)*: "Gerbang Benteng Awan… dibuka!" **Naoki:** "Awa!" *(SFX: selimut tersingkap)* | #46–#49 (110,4–116,6 dtk; #49 SFX) |
| **S16** | **13 dtk** · 01:57–02:10 · F3511–3900 | **Medium shot** di dalam benteng (semua berdesakan hangat) | Eye-level, sedikit high angle (cozy), push-in lembut 4%, statis | Sumbu baru di dalam benteng (dari S15): setengah lingkaran menghadap kamera/saling silang — Popo+Cupi kiri, Ido+Bobol kanan, Bambang masuk dari kanan, Belang+Naoki kanan-belakang | Popo: `tumble_flop` rebah ke bantal → `chest_tuck` (lipat bantal jadi sandaran) → `lean_in` ambil mangga; Cupi: `offer_present` (serahkan mangga) → `nod_ack`; Bambang: `lean_in` masuk hati-hati → `hop_settle` duduk; Bobol: `warm_laugh` + `point_gesture` ke Bambang; Ido: `warm_laugh` (mangkuk bergoyang); Naoki: `hop_settle` + tepuk; semua `warm_laugh` di akhir | Popo `relaxed` → `happy`; Cupi `warm` → `laugh`; Bambang `shy` (torso_smile) → `laugh`; Bobol `laugh` (head_laugh); Ido `happy` → `laugh`; Belang `warm` → `laugh`; Naoki `laugh` | **Popo:** "Ternyata berat juga, ya." **Cupi:** "Makanya kita bawa berdua." **Popo:** "Tapi aku yang bawa depan." **Cupi:** "Iya. Kurir kecil paling kuat." **Bambang:** "Besok aku jadi kurir. Kalian jadi raksasa." **Bobol:** "Aku mau jadi raksasa yang baik." | #50–#56 (117,6–129,8 dtk) |
| **S17** | **8 dtk** · 02:10–02:18 · F3901–4140 | **Wide shot** ruang tamu meredup; benteng menyala hangat | Eye-level wide, pull-back/dolly-out 5% perlahan; hold 1,5 dtk untuk end card | Kembali ke wide netral sumbu utama: benteng kanan, sofa kosong tengah-belakang, pintu dapur kiri; semua di dalam benteng (O.S.) | Tidak ada aksi besar: selimut benteng bergetar pelan oleh tawa (`warm_laugh` O.S.), Bantal Raja mental sedikit di tepi benteng lalu settle, lampu tidur berkedip lembut, Naoki bertepuk (terdengar) | Suasana gembira; siluet/selimut bergerak gembira (`laugh` O.S.) | **Popo** *(O.S.)*: "Besok Bantal Raja lagi, ya?" **Cupi** *(O.S.)*: "Besok kamu jadi raksasa." **Popo** *(O.S.)*: "…Aku mau jadi bantal." **Belang** *(O.S.)*: "Main lagi?" **Semua** *(O.S.)*: "Lagi!" | #57–#61 (130,4–137,9 dtk) + end card #62 |

**Total durasi: 138 detik = 4.140 frame @30 fps.** (8+9+7+8+9+9+7+7+9+6+4+8+9+10+7+13+8)

---

## 6. Subtitle (SRT — Bahasa Indonesia)

```srt
1
00:00:01,200 --> 00:00:03,400
Hujan belum berhenti. Berarti…

2
00:00:03,600 --> 00:00:04,800
Benteng Awan!

3
00:00:05,200 --> 00:00:07,600
Benteng Awan! Ayo, semua kurir siap.

4
00:00:08,500 --> 00:00:12,000
Dengarkan. Benteng cuma terbuka kalau semua kurir sampai.

5
00:00:12,200 --> 00:00:14,000
Satu kurang, gerbangnya tidur.

6
00:00:14,300 --> 00:00:15,500
Kalau aku paling akhir?

7
00:00:15,700 --> 00:00:16,600
Ya kita tungguin.

8
00:00:17,600 --> 00:00:20,400
Aku bawa Bantal Raja. Yang paling besar.

9
00:00:21,000 --> 00:00:23,400
Kurir kecil, bantal besar.

10
00:00:24,400 --> 00:00:27,200
Bantal Raja itu lebih besar dari badan kamu, Popo.

11
00:00:27,400 --> 00:00:29,400
Justru itu. Kurir kecil, bantal besar.

12
00:00:29,600 --> 00:00:31,400
Nanti yang jadi bantal kamu.

13
00:00:32,600 --> 00:00:34,800
Raksasa Ngantuk siap.

14
00:00:35,000 --> 00:00:37,600
Tapi aku tidurnya setengah, ya.

15
00:00:38,000 --> 00:00:39,200
Mulai!

16
00:00:39,400 --> 00:00:40,600
Ssst.

17
00:00:41,600 --> 00:00:44,600
Pelan-pelan. Mangga ini bukan maracas.

18
00:00:44,800 --> 00:00:47,400
Kamu yang ekornya jangan goyang.

19
00:00:47,600 --> 00:00:49,400
Ekorku kalau jalan memang goyang.

20
00:00:51,400 --> 00:00:53,600
Mmm… bau mangga.

21
00:00:57,400 --> 00:00:59,600
Dia mimpi mangga.

22
00:00:59,800 --> 00:01:02,200
Bagus. Mimpiin terus.

23
00:01:02,600 --> 00:01:03,600
Jalan.

24
00:01:04,600 --> 00:01:07,200
Awas, kurir kecil lewat.

25
00:01:07,600 --> 00:01:09,800
Popo, Bantal Raja itu bukan pintu.

26
00:01:10,000 --> 00:01:12,400
Aku bisa lihat kok. Sedikit.

27
00:01:13,200 --> 00:01:14,200
Ups.

28
00:01:14,400 --> 00:01:15,400
[SFX bebek: Kiiik!]

29
00:01:15,800 --> 00:01:17,800
Bukan Popo. Itu bebek.

30
00:01:19,400 --> 00:01:22,000
Hah? Bebek?

31
00:01:23,400 --> 00:01:25,200
Kurir! Berhenti di situ!

32
00:01:25,400 --> 00:01:27,600
Bukan Popo. Ini bantal yang jalan.

33
00:01:27,800 --> 00:01:29,000
Bantal nggak punya kaki.

34
00:01:29,200 --> 00:01:30,400
Yang ini punya.

35
00:01:31,200 --> 00:01:33,600
Raksasa, dia belum curang.

36
00:01:33,800 --> 00:01:35,600
Bantalnya aja yang kegedean.

37
00:01:35,800 --> 00:01:37,200
Boleh kakak pegang ujungnya?

38
00:01:37,400 --> 00:01:38,600
Boleh. Tapi aku bawa depan.

39
00:01:38,800 --> 00:01:39,600
Deal.

40
00:01:40,400 --> 00:01:42,000
Semua kurir sudah sampai?

41
00:01:42,200 --> 00:01:43,200
Tinggal satu.

42
00:01:43,400 --> 00:01:44,800
Dua. Mereka berdua.

43
00:01:45,000 --> 00:01:46,800
Berdua tetap dihitung.

44
00:01:47,000 --> 00:01:48,200
Raksasa boleh ikut?

45
00:01:48,400 --> 00:01:49,800
Boleh. Jangan ngorok.

46
00:01:50,400 --> 00:01:52,200
Gerbang Benteng Awan…

47
00:01:52,400 --> 00:01:53,400
…dibuka!

48
00:01:54,400 --> 00:01:55,400
Awa!

49
00:01:55,600 --> 00:01:56,600
[SFX: selimut tersingkap]

50
00:01:57,600 --> 00:01:59,200
Ternyata berat juga, ya.

51
00:01:59,400 --> 00:02:00,900
Makanya kita bawa berdua.

52
00:02:01,100 --> 00:02:02,500
Tapi aku yang bawa depan.

53
00:02:02,700 --> 00:02:04,100
Iya. Kurir kecil paling kuat.

54
00:02:04,500 --> 00:02:06,400
Besok aku jadi kurir.

55
00:02:06,600 --> 00:02:08,000
Kalian jadi raksasa.

56
00:02:08,200 --> 00:02:09,800
Aku mau jadi raksasa yang baik.

57
00:02:10,400 --> 00:02:12,200
Besok Bantal Raja lagi, ya?

58
00:02:12,400 --> 00:02:14,000
Besok kamu jadi raksasa.

59
00:02:14,200 --> 00:02:15,600
…Aku mau jadi bantal.

60
00:02:15,800 --> 00:02:16,800
Main lagi?

61
00:02:17,000 --> 00:02:17,900
Lagi!

62
00:02:17,900 --> 00:02:19,000
BENTENG AWAN
```

> Catatan penomoran: di kolom Subtitle tabel shot list, nomor merujuk urutan blok SRT di atas. Blok #28 (SFX bebek) dan #49 (SFX selimut) adalah subtitle aksesibilitas; blok #62 adalah end card (bukan dialog). Dialog S15 "Awa!" berada di blok #48; tiga baris terakhir S16 (Bambang, Bobol) ada di blok #54–#56.

---

## 7. Catatan Kontinuitas, Akting, dan QA

**Kontinuitas state antar-shot**
- **Popo → Bantal Raja:** S05 mulai dari garis start; S09 bantal menutupi separuh badan; S10 melorot lalu tersandung bebek; S12 bantal di atas kepala; S13 tetap dipegang berdua (Cupi di ujung belakang); S14 tiba di gerbang; S16 dilipat jadi sandaran; S17 tepi bantal mental keluar benteng.
- **Mangkuk mangga (Ido):** dipegang dua tangan sepanjang S06–S08, S14; diletakkan di tengah benteng di S16; di S17 sudah kosong di dalam benteng. Jangan pernah berpindah tangan tanpa aksi.
- **Bebek mainan:** muncul di foreground S10, terinjak tepat saat bantal Popo melorot; bunyi "Kiiik!" adalah pemicu S11. Jangan letakkan bebek di jalur S06/S09 sebelum S10.
- **Bambang:** rebah `lounges -38°` (S01, S05), satu mata terbuka (S07), bangun penuh di S11, duduk/tegak di S12–S14, masuk benteng di S16. Bantal perut jatuh ke samping di S11 dan tidak kembali.
- **Belang:** di kiri (S01–S05), lalu sudah berada di sisi gerbang kanan mulai S14 (berjalan offscreen setelah S05). Sendok kayu tetap di tangan kirinya sepanjang S01–S05 dan dipakai Naoki sebagai tiang bendera di S15 (bendera kain kecil).
- **Naoki:** hanya di dalam benteng (kanan) sepanjang S14–S17; tidak terlihat di wide S05–S14 kecuali siluet kecil di balik selimut benteng bila framing memungkinkan.
- **Hujan:** loop hujan pelan di semua shot luar benteng; di S16–S17 suara hujan teredam (low-pass), digantikan tawa dan gemerisik selimut. Jangan hilangkan hujan di S17 — hujan adalah alasan keluarga bermain di dalam.

**Aturan akting**
- Setiap dialog memakai `acting.gaze` ke lawan bicara (`actor:bambang`, `actor:popo`, dst.) dan `eyeLeadSec: 0.10`; saat Popo di balik bantal, gaze tetap ke kanan layar walau mata terhalang.
- Kalimat panjang Belang (S02) dipecah dengan `point_gesture` pada "semua kurir sampai" dan `open_explain` pada "gerbangnya tidur".
- Jeda komedi: setelah "Mmm… bau mangga" (S07) beri 0,25 dtk hening sebelum cut ke freeze S08; setelah "Kiiik!" beri 0,4 dtk hening sebelum Popo mengoreksi.
- `warm_laugh` di S16 dipicu bergantian (Popo → Cupi → Bobol → Ido → Bambang → Belang), bukan serempak, agar tawa terasa menjalar.
- Popo tetap menjadi pembawa depan saat berdua dengan Cupi (S13–S14): posisikan Popo di depan-kanan, Cupi di belakang-kiri memegang ujung bantal, keduanya bergerak satu ritme.
- SRS S12–S13 tidak boleh menampilkan Bambang dan Popo/Cupi dalam satu frame frontal yang melanggar arah layar; gunakan OTS atau cut murni.

**Suara & musik**
- Ambience: hujan + tetesan jendela; SFX sendok kayu diketuk (S01, S05), langkah jinjit lembut (S06, S09), ekor bergesek (S06), bebek "Kiiik!" (S10), bantal jatuh (S11), selimut tersingkap (S15), tepuk tangan Naoki (S15–S16).
- Musik: pizzicato/ukulele ringan sejak S05, menebal hangat di S14, melunak jadi nada piano hangat di S16–S17, berhenti tepat di end card.

**Rencana QA (Contact Sheet)**
- `qaFrames` minimum: S01 F60, F200; S02 F300, F400; S03 F590, F690; S04 F800, F920; S05 F1040, F1170; S06 F1350, F1470; S07 F1545, F1640; S08 F1760, F1860; S09 F2010, F2150; S10 F2235, F2300; S11 F2400; S12 F2540, F2650; S13 F2810, F2920; S14 F3110, F3230; S15 F3350, F3450; S16 F3580, F3700, F3840; S17 F3990, F4080, F4130.
- Periksa khusus: kaki Popo tetap di lantai/karpet saat membawa bantal (S09–S10), bayangan kontak di karpet & sofa, ujung bantal di tangan Cupi saat berjalan berdua (S13–S14), posisi Naoki di dalam benteng dengan hoodie biru terbaca (S15–S16), dan penurunan intensitas hujan/hangat di S17.

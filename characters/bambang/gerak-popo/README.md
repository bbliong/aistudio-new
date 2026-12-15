# Bambang — Paket Adaptasi Pustaka Gerak Popo (71 Action + Rig Bicara)

- **Karakter:** `bambang` (male, ukuran `large`, skala `1.18`)
- **Sumber rig (tidak diubah):** `characters/bambang/halo-mata-hitam/Bambang_Halo.blend` (`ARM_Bambang`, 38/38 tulang identik `ARM_Popo`)
- **File produksi:** `Bambang_Gerak_Popo.blend` (tekstur ter-pack, kelopak `BingoLid_*` + `Kelopak Senyum`, tangan 4 jari berartikulasi, rig bicara 21 shape key `SM_Rongga mulut`, dan 71 Action `AN_Popo_*` di NLA track `Gerak Popo`)
- **Total frame NLA:** `1–4388` (4388 frame @ 24 fps, 71 Action dari 7 paket Popo)
- **Lembar QA Visual:** `Ringkas.png` (`4×4` = 16 pose: 14 sampel dari 7 paket gerak + 2 close-up viseme bicara `Mouth A` & `Mouth O`)

## Rig Bicara & Viseme (`SM_Rongga mulut`)

- Atur `Head["Mulut Manual"] = 1.0` untuk memakai 10 viseme (`Mouth A`, `Mouth I`, `Mouth U`, `Mouth E`, `Mouth O`, `Mouth MBP`, `Mouth FV`, `Mouth SZ`, `Mouth L`, `Mouth TD`) dan 8 ekspresi (`Smile`, `Grin`, `Laugh`, `Frown`, `Quiver`, `Snarl`, `Smirk.L`, `Smirk.R`).
- Atur `Head["Mulut Manual"] = 0.0` (bawaan saat memutar 71 Action Popo) agar `Head["Jaw Open"]` menggerakkan `Jaw Mid` / `Jaw Open` otomatis.

## Catatan Penggunaan Action (Solo vs Membutuhkan Properti / Partner)

Seluruh **71/71 Action** terpasang dan berjalan bersih di `ARM_Bambang` (0 tulang hilang, 0 constraint eksternal, skala `1.18` di `Bambang • Skala` menjaga kaki tidak amblas). Untuk menjaga ukuran `.blend` tetap ramping, mesh properti adegan dan rig partner sekunder tidak ikut di-bundle di file solo ini:

- **Siap pakai solo langsung (25 Action):** seluruh `studi-gerak` (8), `AN_Popo_leap`, `AN_Popo_feline`, `AN_Popo_wake`, `AN_Popo_stretch`, `AN_Popo_wash`, 9 Action lari/akrobatik/putar solo, serta 3 Action akting solo (`AN_Popo_hold_doubt_gaze`, `AN_Popo_explain_to_hip`, `AN_Popo_plead_hands_cheek`).
- **Membutuhkan properti adegan saat dipentaskan (27 Action):** gerak tubuh/IK bersih, namun membutuhkan properti agar kontak tangan/kaki terbaca kontekstual:
  - `AN_Popo_pickup` (`gerak-fisik`, F455–520): butuh properti **Bintang / benda kecil lantai**.
  - `AN_Popo_catch` (`gerak-fisik`, F521–596): butuh properti **Bola**.
  - `AN_Popo_chair` (`gerak-fisik`, F597–676): butuh properti **Kursi**.
  - `AN_Popo_pounce` (`gerak-kucing`, F1147–1236): butuh properti **Bola mini**.
  - `AN_Popo_run_chase` (`gerak-lari`, F1237–1284): butuh properti **Bola pengejar**.
  - `AN_Popo_stairs_hesitate` (`gerak-lari`, F1285–1356): butuh properti **Tangga**.
  - `AN_Popo_side_dodge` (`gerak-lari`, F1665–1708): butuh properti **Bola melintas**.
  - `AN_Popo_bed_glide` (`gerak-lari`, F1709–1756): butuh properti **Kasur**.
  - `AN_Popo_prone_land` (`gerak-lari`, F1797–1832): butuh properti **Kasur**.
  - `AN_Popo_walk_to_crawl` (`gerak-lari`, F2045–2112): butuh properti **Meja / kolong rendah**.
  - `AN_Popo_crawl_to_stand` (`gerak-lari`, F2113–2160): butuh properti **Meja / kolong rendah**.
  - `AN_Popo_ball_stand` (`gerak-benda`, F2161–2208): butuh properti **Bola yoga**.
  - `AN_Popo_table_peek` (`gerak-benda`, F2209–2296): butuh properti **Meja**.
  - `AN_Popo_ball_balance` (`gerak-benda`, F2297–2356): butuh properti **Bola yoga**.
  - `AN_Popo_chair_ride` (`gerak-benda`, F2357–2404): butuh properti **Kursi bergerak**.
  - `AN_Popo_cheek_talk` (`gerak-benda`, F2405–2476): butuh properti **Meja / tumpuan pipi**.
  - `AN_Popo_low_rise_cross` (`gerak-benda`, F2477–2524): butuh properti **Meja / kolong rendah**.
  - `AN_Popo_ball_bounce_duo` (`gerak-benda`, F2525–2572): butuh properti **Bola yoga**.
  - `AN_Popo_ball_push` (`gerak-benda`, F2573–2612): butuh properti **Bola yoga**.
  - `AN_Popo_ball_stairs` (`gerak-benda`, F2613–2696): butuh properti **Tangga + bola**.
  - `AN_Popo_ball_peek` (`gerak-benda`, F2697–2748): butuh properti **Bola yoga**.
  - `AN_Popo_table_hold_talk` (`gerak-benda`, F2749–2800): butuh properti **Meja + benda kecil**.
  - `AN_Popo_book_release` (`gerak-benda`, F2801–2864): butuh properti **Buku bacaan**.
  - `AN_Popo_push_chair_board` (`gerak-benda`, F2865–2972): butuh properti **Kursi + papan**.
  - `AN_Popo_prone_follow_ball` (`gerak-akting`, F3833–3888): butuh properti **Bola + karpet**.
  - `AN_Popo_balustrade_turn` (`gerak-akting`, F4029–4100): butuh properti **Pagar tangga (balustrade)**.
  - `AN_Popo_seated_answer` (`gerak-akting`, F4317–4388): butuh properti **Kasur (mattress)**.
- **Membutuhkan rig partner sekunder saat dipentaskan (19 Action):** gerak tubuh/eyeline bersih, namun membutuhkan karakter partner (dan properti bila tercantum) di adegan:
  - `AN_Popo_cradle` (`gerak-fisik`, F677–780): butuh **Partner kucing kecil (pola Popo memakai Ido skala 0,417)**.
  - `AN_Popo_delayed_chase` (`gerak-lari`, F1357–1420): butuh **Partner pelari pengejar (pola Popo memakai Ido)**.
  - `AN_Popo_hallway_duo` (`gerak-lari`, F1473–1524): butuh **Partner pelari lorong (pola Popo memakai Ido)**.
  - `AN_Popo_carry_to_prone` (`gerak-interaksi`, F2973–3036): butuh **Partner kucing kecil digendong (Ido 0,48)** + properti **Bola yoga**.
  - `AN_Popo_swing_child` (`gerak-interaksi`, F3037–3100): butuh **Partner kucing kecil diayun (Ido 0,48)** + properti **Bola yoga**.
  - `AN_Popo_lift_from_ball` (`gerak-interaksi`, F3101–3160): butuh **Partner kucing kecil diangkat dari bola (Ido 0,48)** + properti **Bola yoga**.
  - `AN_Popo_chair_to_hug` (`gerak-interaksi`, F3161–3208): butuh **Partner kucing kecil dipeluk (Ido 0,48)** + properti **Kursi**.
  - `AN_Popo_eye_level_talk` (`gerak-interaksi`, F3209–3272): butuh **Partner anak sejajar mata (Ido 0,76)**.
  - `AN_Popo_wait_left_behind` (`gerak-interaksi`, F3273–3336): butuh **Partner dewasa berjalan pergi (Belang 1,16)**.
  - `AN_Popo_laugh_together` (`gerak-interaksi`, F3337–3400): butuh **Partner tertawa bersahutan (Bobol 0,92)**.
  - `AN_Popo_kneel_touch_shoulder` (`gerak-interaksi`, F3401–3472): butuh **Partner anak disentuh bahunya (Ido 0,68)**.
  - `AN_Popo_head_pat_receive` (`gerak-interaksi`, F3473–3544): butuh **Partner dewasa menepuk kepala (Belang 1,32)**.
  - `AN_Popo_door_peek_turns` (`gerak-interaksi`, F3545–3596): butuh **Partner mengintip bergiliran (Ido 0,62)** + properti **Kusen & daun pintu berengsel**.
  - `AN_Popo_palms_respond` (`gerak-interaksi`, F3597–3660): butuh **Partner lawan bicara (Bobol 0,92)**.
  - `AN_Popo_let_runner_pass` (`gerak-interaksi`, F3661–3720): butuh **Partner pelari melintas (Ido 0,78)** + properti **Bola yoga**.
  - `AN_Popo_hug_two_stairs` (`gerak-interaksi`, F3721–3776): butuh **Dua partner anak di tangga (Ido 0,62 + Bobol 0,62)** + properti **Tangga**.
  - `AN_Popo_join_group_huddle` (`gerak-interaksi`, F3777–3832): butuh **Dua partner kelompok (Bobol 0,90 + Ido 0,78)**.
  - `AN_Popo_focus_art_and_person` (`gerak-akting`, F4101–4172): butuh **Partner lawan bicara di meja gambar (Bobol 0,94)** + properti **Meja gambar (drawing_sheet)**.
  - `AN_Popo_redirect_invite_lr` (`gerak-akting`, F4241–4316): butuh **Dua partner di kiri & kanan (Ido 0,78 + Bobol 0,86)**.

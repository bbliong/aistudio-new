# Uji pose tangan CUPI (r003)
Status: eksperimen opt-in, belum production. Kandidat mesh belum dipromosikan; lipatan ketiak CUPI masih terlihat.
Preview: http://127.0.0.1:4175/tools/production/popo-kungfu.html?character=cupi_tekstur&costume=off&wideElbow=1
Ganti character menjadi popo atau bambang. Tanpa wideElbow=1, pole siku tetap nilai awal.
Implementasi: project/showcase/tools/production/kungfu-pose.js mengekspor measure dan evaluate.
Opsi evaluate(scene,t,rest,{wideElbow:true}) memilih pole siku lebih keluar. Ini pose prosedural untuk rig yang dipetakan, bukan klip GLB universal.
Model lain memerlukan profil pemetaan joint, rest pose dan skala yang sesuai; cek deformasi dan tabrakan tangan-badan.
Cuplikan Cupi, Popo dan Bambang tidak menunjukkan loncatan tangan besar yang jelas; belum seluruh timeline.
A/B close-up cupifix3 pada 5.94 dan 43.06 detik belum menunjukkan perbaikan lipatan yang jelas. cupifix4 juga belum layak dipromosikan.
Sebelum produksi: uji seluruh timeline, kedua sisi, pose ekstrem dan skinning tiap rig; driver morph ElbowBend.L masih tahap uji.
Uji numerik wideElbow gagal: Hand.R Popo pada 32.633 detik melonjak sekitar 0.80 rad/frame (batas 0.1). Jangan pakai opsi ini untuk produksi; tes disimpan sebagai skip sampai diperbaiki. Baseline 6/6 lulus, bukan bukti kualitas mesh.
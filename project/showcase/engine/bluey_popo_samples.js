/**
 * Pure DOM-free catalog and blender evaluator for 5 Bluey expression references
 * mapped onto Popo's 54-bone rig, 20 mouth morph targets, v3-paw finger rig,
 * and expressive shader eye controls.
 */

export const BLUEY_POPO_NEUTRAL = Object.freeze({
  face: Object.freeze({
    eyeLookX: 0,
    eyeLookY: 0,
    eyesClosed: 0,
    blinkTopL: 1,
    blinkTopR: 1,
    blinkBotL: 0.9,
    blinkBotR: 0.9,
    squntL: 0,
    squntR: 0,
    pupilScale: 1.0,
    sparkle: 0,
    watery: 0,
    lidTilt: 0,
    lidTiltL: 0,
    lidTiltR: 0,
    browHappy: 0,
    browHappyL: 0,
    browHappyR: 0,
    browSad: 0,
    browSadL: 0,
    browSadR: 0,
    browMad: 0,
    browMadL: 0,
    browMadR: 0,
    mouthA: 0,
    mouthO: 0,
  }),
  mouth: Object.freeze({
    "Jaw Mid": 0,
    "Jaw Open": 0,
    "Mouth A": 0,
    "Mouth I": 0,
    "Mouth U": 0,
    "Mouth E": 0,
    "Mouth O": 0,
    "Mouth MBP": 0,
    "Mouth FV": 0,
    "Mouth SZ": 0,
    "Mouth L": 0,
    "Mouth TD": 0,
    Smile: 0.15,
    Grin: 0,
    Laugh: 0,
    Frown: 0,
    Quiver: 0,
    Snarl: 0,
    "Smirk.L": 0,
    "Smirk.R": 0,
  }),
  hand: Object.freeze({
    Kepal: 0,
    Buka: 0,
    Tunjuk: 0,
    Genggam: 0,
  }),
  bones: Object.freeze({}),
});

export const BLUEY_POPO_SAMPLES = Object.freeze([
  {
    id: "please_face",
    title: 'Muka "Please" (Mata Anak Anjing Memelas)',
    category: "Membela-belah",
    refImage: "/references/bluey-reference/expressions/pins/pin_1028861477384808447.jpg",
    refLabel: "Pinterest #1028861477384808447 · Membela-belah",
    expr: "mata besar berbinar memohon, mulut tertutup, tangan menyatu",
    gesture: "kedua tangan saling menggenggam di depan dada",
    moment: "saat memohon minta tambah waktu main, mata berbinar sambil tangan dikatup",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.0,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.64,
      blinkBotR: 0.64,
      pupilScale: 1.55,
      sparkle: 1.0,
      browSad: 1.0,
      browSadL: 1.0,
      browSadR: 1.0,
    },
    mouth: {
      "Mouth MBP": 0.45,
      Smile: 0.04,
      Frown: 0.32,
    },
    hand: {
      Buka: 0.15,
      Genggam: 0.85,
    },
    bones: {
      Chest: [8, 0, 0],
      Head: [11, 0, -6],
      "Ear.L": [10, 0, 14],
      "Ear.R": [10, 0, -14],
      "Shoulder.L": [0, 0, -8],
      "Shoulder.R": [0, 0, 8],
      "UpperArm.L": [-46, 26, -30],
      "Forearm.L": [-66, -24, -30],
      "Hand.L": [6, 10, -22],
      "UpperArm.R": [-46, -26, 30],
      "Forearm.R": [-66, 24, 30],
      "Hand.R": [6, -10, 22],
    },
  },
  {
    id: "smug_sly",
    title: "Nyengir Licik / Smug",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/bluey_sly_render.png",
    refLabel: "Kurasi #3 · smug/cheeky · torso_grin_ee",
    expr: "Serem / nyengir licik — kelopak atas turun separuh, kelopak bawah naik lembut, tatapan melirik samping, alis asimetris, senyum miring licik",
    gesture: "duduk/condong santai, kepala menoleh samping, tangan rileks",
    moment: "saat punya rencana jahil atau menyeringai penuh percaya diri",
    defaultCamera: "closeup",
    face: {
      eyeLookX: 0.28,
      eyeLookY: -0.02,
      blinkTopL: 0.50,
      blinkTopR: 0.54,
      blinkBotL: 0.64,
      blinkBotR: 0.64,
      squntL: 0.35,
      squntR: 0.35,
      pupilScale: 1.0,
      lidTilt: 0.24,
      lidTiltL: 0.24,
      lidTiltR: 0.24,
      browHappyL: 0.72,
      browHappyR: 0.15,
      browMadR: 0.58,
      browMadL: 0.0,
    },
    mouth: {
      Smile: 0.62,
      "Smirk.L": 0.95,
    },
    hand: {
      Buka: 0.4,
      Tunjuk: 0.35,
    },
    bones: {
      Spine: [4, -12, 3],
      Chest: [4, -10, 4],
      Head: [-4, 22, -7],
      "Ear.L": [0, 0, 5],
      "Ear.R": [6, 0, -9],
      "UpperArm.L": [-16, 0, 10],
      "Forearm.L": [-28, 0, 10],
      "UpperArm.R": [-22, -8, -14],
      "Forearm.R": [-42, 0, -18],
    },
  },
  {
    id: "cynical_bored",
    title: "Lirik Sinis & Cemberut (Ngambek)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_900790362951810885.jpg",
    refLabel: "Pinterest #900790362951810885 · Bosan",
    expr: "mata melirik sinis, bibir cemberut datar",
    gesture: "kedua tangan di pinggul, kaki berdiri lurus",
    moment: "saat ngambek sambil manyun dan lirik sebel dari samping",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.32,
      eyeLookY: -0.02,
      blinkTopL: 0.44,
      blinkTopR: 0.44,
      blinkBotL: 0.78,
      blinkBotR: 0.78,
      pupilScale: 0.88,
      lidTilt: -0.18,
      lidTiltL: -0.18,
      lidTiltR: -0.18,
      browMad: 0.65,
      browMadL: 0.68,
      browMadR: 0.38,
    },
    mouth: {
      Smile: 0,
      Frown: 0.82,
      "Mouth MBP": 0.30,
    },
    hand: {
      Kepal: 0.85,
    },
    bones: {
      Hips: [0, 6, -3],
      Chest: [-4, 8, 4],
      Head: [4, -18, 4],
      "Ear.L": [4, 0, 8],
      "Ear.R": [4, 0, -8],
      "UpperArm.L": [8, 0, 40],
      "Forearm.L": [-14, 0, -78],
      "Hand.L": [0, 0, -16],
      "UpperArm.R": [8, 0, -40],
      "Forearm.R": [-14, 0, 78],
      "Hand.R": [0, 0, 16],
    },
  },
  {
    id: "nervous_grin",
    title: "Nyengir Gugup (Ketahuan Bohong)",
    category: "Menyeringai",
    refImage: "/references/bluey-reference/expressions/pins/pin_774759942165161928.jpg",
    refLabel: "Pinterest #774759942165161928 · Menyeringai",
    expr: "menyeringai lebar, mata melirik samping, alis terangkat",
    gesture: "kedua tangan di depan perut bawah, dikepal rendah",
    moment: "pas ketahuan bohong sambil nyengir kaku dan tangan ngepal",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.3,
      eyeLookY: 0.05,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.56,
      blinkBotR: 0.56,
      squntL: 0.4,
      squntR: 0.4,
      pupilScale: 0.88,
      browHappy: 0.68,
      browHappyL: 0.68,
      browHappyR: 0.68,
      browSad: 0.35,
      browSadL: 0.35,
      browSadR: 0.35,
    },
    mouth: {
      Smile: 0.85,
      "Mouth I": 0.78,
      "Mouth E": 0.35,
      "Mouth SZ": 0.45,
      Grin: 0.08,
    },
    hand: {
      Kepal: 1.0,
    },
    bones: {
      Spine: [6, 0, 0],
      Chest: [7, 4, 0],
      Head: [-6, -12, 6],
      "Shoulder.L": [0, 0, -4],
      "Shoulder.R": [0, 0, 4],
      "UpperArm.L": [-32, 8, -14],
      "Forearm.L": [-48, -6, -12],
      "UpperArm.R": [-32, -8, 14],
      "Forearm.R": [-48, 6, 12],
    },
  },
  {
    id: "panicked_shock",
    title: "Kaget Panik & Mulut Menganga",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_946037465469321111.jpg",
    refLabel: "Pinterest #946037465469321111 · Kaget",
    expr: "mata membelalak, mulut menganga, alis terangkat panik",
    gesture: "tangan turun rapat di samping badan, kaki berdiri lurus (terpotong bawah)",
    moment: "pas kaget ketahuan lalu mulut menganga",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.0,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.95,
      blinkBotR: 0.95,
      pupilScale: 0.54,
      browHappy: 1.0,
      browHappyL: 1.0,
      browHappyR: 1.0,
      browSad: 0.42,
      browSadL: 0.42,
      browSadR: 0.42,
      mouthA: 0.72,
      mouthO: 0.48,
    },
    mouth: {
      Smile: 0,
      "Jaw Open": 0.95,
      "Jaw Mid": 0.28,
      "Mouth A": 0.62,
      "Mouth O": 0.52,
      Quiver: 0.35,
    },
    hand: {
      Buka: 1.0,
    },
    bones: {
      Chest: [-8, 0, 0],
      Head: [-10, 0, 0],
      "Ear.L": [-12, 0, -10],
      "Ear.R": [-12, 0, 10],
      "Shoulder.L": [0, 0, 12],
      "Shoulder.R": [0, 0, -12],
      "UpperArm.L": [4, 0, -3],
      "Forearm.L": [-4, 0, -2],
      "UpperArm.R": [4, 0, 3],
      "Forearm.R": [-4, 0, 2],
    },
  },
  {
    id: "angry_crossed",
    title: "Marah & Tangan Menyilang",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/bluey_angry.png",
    refLabel: "Kurasi #2 · Marah · Tangan Menyilang",
    expr: "alis menukik tajam ke tengah, kelopak atas turun miring, mata melirik menyudut, mulut cemberut keras",
    gesture: "kedua tangan menyilang erat di depan dada, badan sedikit condong",
    moment: "saat marah kesal lalu melipat tangan sambil melirik tajam",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.28,
      eyeLookY: 0.04,
      blinkTopL: 0.42,
      blinkTopR: 0.42,
      blinkBotL: 0.85,
      blinkBotR: 0.85,
      pupilScale: 0.88,
      lidTilt: -0.28,
      lidTiltL: -0.28,
      lidTiltR: -0.28,
      browMad: 1.0,
      browMadL: 1.0,
      browMadR: 1.0,
    },
    mouth: {
      Smile: 0,
      Frown: 0.92,
      Snarl: 0.22,
      "Mouth MBP": 0.25,
    },
    hand: {
      Kepal: 0.7,
    },
    bones: {
      Hips: [0, -10, 0],
      Chest: [-5, -8, 0],
      Head: [5, 16, 4],
      "Ear.L": [10, 0, 12],
      "Ear.R": [10, 0, -12],
      "Shoulder.L": [0, 0, 6],
      "Shoulder.R": [0, 0, -6],
      "UpperArm.L": [-32, 0, 32],
      "Forearm.L": [-10, 0, 68],
      "UpperArm.R": [-38, 0, -32],
      "Forearm.R": [-14, 0, -68],
    },
  },
  {
    id: "laugh_belly",
    title: "Tertawa Terbahak (Mata Merem)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/bluey_laughing.png",
    refLabel: "Kurasi #1 · Tertawa Terbahak · Mata Merem Bahagia",
    expr: "kelopak mata menutup melengkung bahagia, mulut terbuka lebar tertawa, alis naik gembira",
    gesture: "kepala menengadah tertawa, kedua tangan memegang perut",
    moment: "saat ketawa terbahak-bahak sampai mata merem sambil pegang perut",
    defaultCamera: "medium",
    face: {
      eyesClosed: 1,
      browHappy: 1.0,
      browHappyL: 1.0,
      browHappyR: 1.0,
      mouthA: 0.75,
    },
    mouth: {
      Smile: 0.35,
      Laugh: 0.95,
      "Jaw Open": 0.80,
      "Jaw Mid": 0.25,
      "Mouth A": 0.55,
    },
    hand: {
      Buka: 0.55,
      Genggam: 0.45,
    },
    bones: {
      Spine: [-8, 0, 0],
      Chest: [-10, 0, 0],
      Head: [-15, 0, -6],
      "Ear.L": [-6, 0, -10],
      "Ear.R": [-6, 0, 10],
      "UpperArm.L": [-32, 14, -18],
      "Forearm.L": [-60, -12, -32],
      "UpperArm.R": [-32, -14, 18],
      "Forearm.R": [-60, 12, 32],
    },
  },
  {
    id: "excited_cheer",
    title: "Girang Bersorak (Tangan Ke Atas)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1097963584203469269.jpg",
    refLabel: "Pinterest #1097963584203469269 · Gembira",
    expr: "mata menyipit gembira, mulut terbuka tertawa, alis naik ceria",
    gesture: "kedua tangan terangkat tinggi ke atas sambil megar gembira",
    moment: "pas girang banget sambil angkat dua tangan tinggi-tinggi",
    defaultCamera: "medium",
    face: {
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.52,
      blinkBotR: 0.52,
      squntL: 0.45,
      squntR: 0.45,
      pupilScale: 1.0,
      browHappy: 1.0,
      browHappyL: 1.0,
      browHappyR: 1.0,
      mouthA: 0.80,
    },
    mouth: {
      Smile: 0.50,
      Laugh: 0.85,
      "Jaw Open": 0.82,
      "Mouth A": 0.62,
    },
    hand: {
      Buka: 1.0,
    },
    bones: {
      Chest: [-6, 0, 0],
      Head: [-8, 0, 0],
      "Ear.L": [-6, 0, -12],
      "Ear.R": [-6, 0, 12],
      "Shoulder.L": [0, 0, -10],
      "Shoulder.R": [0, 0, 10],
      "UpperArm.L": [-15, 0, -135],
      "Forearm.L": [-15, 0, -10],
      "UpperArm.R": [-15, 0, 135],
      "Forearm.R": [-15, 0, 10],
    },
  },
  {
    id: "crying_tears",
    title: "Menangis Sesenggukan (Berair)",
    category: "Menangis",
    refImage: "/references/bluey-reference/expressions/pins/pin_910923462142415761.jpg",
    refLabel: "Pinterest #910923462142415761 · Menangis",
    expr: "menangis, air mata menetes menggenang di kelopak bawah, mulut cemberut sedih",
    gesture: "kedua tangan saling menggenggam di depan perut, kepala tertunduk",
    moment: "saat sedih nangis pelan sambil air mata berlinang dan remas tangan",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.14,
      eyeLookY: -0.10,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.66,
      blinkBotR: 0.66,
      pupilScale: 1.25,
      watery: 1.0,
      browSad: 1.0,
      browSadL: 1.0,
      browSadR: 1.0,
    },
    mouth: {
      Smile: 0,
      Frown: 1.0,
      Quiver: 0.55,
      "Mouth MBP": 0.18,
    },
    hand: {
      Genggam: 0.9,
    },
    bones: {
      Spine: [10, 0, 0],
      Chest: [12, 0, 0],
      Head: [16, 10, -6],
      "Ear.L": [16, 0, 20],
      "Ear.R": [16, 0, -20],
      "UpperArm.L": [-28, 0, 24],
      "Forearm.L": [-15, 0, 48],
      "UpperArm.R": [-28, 0, -24],
      "Forearm.R": [-15, 0, -48],
    },
  },
  {
    id: "sad_slump",
    title: "Murung Tertunduk (Sedih)",
    category: "Sedih",
    refImage: "/references/bluey-reference/expressions/pins/pin_910923462142415612.jpg",
    refLabel: "Pinterest #910923462142415612 · Sedih",
    expr: "mata sayu setengah tertutup melihat ke bawah, mulut cemberut sedih",
    gesture: "kedua tangan menggenggam rendah di depan paha, bahu turun lemas",
    moment: "saat sungkan dan murung, merunduk sedih sambil remas tangan",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.08,
      eyeLookY: -0.15,
      blinkTopL: 0.58,
      blinkTopR: 0.58,
      blinkBotL: 0.78,
      blinkBotR: 0.78,
      pupilScale: 0.95,
      watery: 0.45,
      browSad: 0.95,
      browSadL: 0.95,
      browSadR: 0.95,
    },
    mouth: {
      Smile: 0,
      Frown: 0.76,
      "Mouth MBP": 0.35,
    },
    hand: {
      Genggam: 0.75,
    },
    bones: {
      Chest: [12, 0, 0],
      Head: [18, 6, 0],
      "Ear.L": [14, 0, 18],
      "Ear.R": [14, 0, -18],
      "Shoulder.L": [4, 0, -8],
      "Shoulder.R": [4, 0, 8],
      "UpperArm.L": [-24, 0, 24],
      "Forearm.L": [-12, 0, 48],
      "UpperArm.R": [-24, 0, -24],
      "Forearm.R": [-12, 0, -48],
    },
  },
  {
    id: "fear_clenched",
    title: "Takut Tegang & Meringis",
    category: "Takut",
    refImage: "/references/bluey-reference/expressions/pins/pin_626704104425099372.jpg",
    refLabel: "Pinterest #626704104425099372 · Takut",
    expr: "mata melirik ketakutan, gigi menggigit cemas, alis mengkerut tegang",
    gesture: "kedua tangan terkepal tinggi di depan bahu, siku ditekuk tegang",
    moment: "pas nonton adegan tegang sambil ngepalin kedua tangan di depan bahu",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.24,
      eyeLookY: 0.06,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.60,
      blinkBotR: 0.60,
      pupilScale: 0.68,
      browSad: 0.92,
      browSadL: 0.92,
      browSadR: 0.92,
      browHappy: 0.45,
      browHappyL: 0.45,
      browHappyR: 0.45,
    },
    mouth: {
      Smile: 0.35,
      "Mouth I": 0.92,
      "Mouth SZ": 0.65,
      Quiver: 0.48,
      Frown: 0.18,
    },
    hand: {
      Kepal: 1.0,
    },
    bones: {
      Chest: [-5, 0, 0],
      Head: [-4, -8, 4],
      "Ear.L": [-6, 0, 14],
      "Ear.R": [-6, 0, -14],
      "Shoulder.L": [0, 0, 8],
      "Shoulder.R": [0, 0, -8],
      "UpperArm.L": [-38, 10, 12],
      "Forearm.L": [-92, 0, -14],
      "UpperArm.R": [-38, -10, -12],
      "Forearm.R": [-92, 0, 14],
    },
  },
  {
    id: "bored_chinrest",
    title: "Bosan Menopang Dagu",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_1136314549740187005.jpg",
    refLabel: "Pinterest #1136314549740187005 · Bosan / Berpikir",
    expr: "mata sayu setengah terpejam, mulut datar bosan, tangan menopang dagu",
    gesture: "tangan kanan menyangga dagu di bawah wajah, kepala miring malas",
    moment: "pas bosan nungguin giliran sambil nopang dagu malas",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.22,
      eyeLookY: 0.0,
      blinkTopL: 0.48,
      blinkTopR: 0.48,
      blinkBotL: 0.68,
      blinkBotR: 0.68,
      pupilScale: 0.90,
      browMad: 0.35,
      browMadL: 0.35,
      browMadR: 0.20,
      browSad: 0.25,
      browSadL: 0.25,
      browSadR: 0.25,
    },
    mouth: {
      Smile: 0,
      Frown: 0.48,
      "Mouth MBP": 0.45,
    },
    hand: {
      Kepal: 0.5,
      Genggam: 0.4,
    },
    bones: {
      Head: [6, 10, 8],
      "UpperArm.L": [8, 0, 26],
      "Forearm.L": [-20, 0, -56],
      "UpperArm.R": [-64, -14, 16],
      "Forearm.R": [-92, 18, 22],
      "Hand.R": [10, 0, -14],
    },
  },
  {
    id: "hush_secret",
    title: "Sssst! Telunjuk di Bibir",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_1129910994045830432.jpg",
    refLabel: "Pinterest #1129910994045830432 · Kaget / Rahasia",
    expr: "mata membelalak waspada melirik samping, jari telunjuk di depan mulut",
    gesture: "satu tangan terangkat di depan bibir menunjuk ke atas, tangan lain turun rileks",
    moment: "pas disuruh diam, jari di bibir sambil melirik takut ketahuan",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.26,
      eyeLookY: 0.02,
      blinkTopL: 0.98,
      blinkTopR: 0.98,
      blinkBotL: 0.92,
      blinkBotR: 0.92,
      pupilScale: 0.78,
      browHappy: 0.58,
      browHappyL: 0.58,
      browHappyR: 0.58,
      browSad: 0.35,
      browSadL: 0.35,
      browSadR: 0.35,
    },
    mouth: {
      Smile: 0,
      "Mouth MBP": 0.60,
      "Mouth U": 0.48,
      "Mouth O": 0.22,
    },
    hand: {
      Tunjuk: 1.0,
    },
    bones: {
      Head: [2, -10, 4],
      "UpperArm.L": [-70, 0, 46],
      "Forearm.L": [-26, 0, 52],
      "Hand.L": [0, 0, 12],
      "UpperArm.R": [4, 0, -4],
      "Forearm.R": [-4, 0, -2],
    },
  },
  {
    id: "shy_apology",
    title: "Malu-Malu & Minta Maaf",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_1000643610942793462.jpg",
    refLabel: "Pinterest #1000643610942793462 · Tersenyum / Malu",
    expr: "tersenyum tipis malu, mata melirik naik lembut, alis memelas",
    gesture: "kedua tangan menyilang saling menggenggam di depan perut, kepala miring",
    moment: "saat malu-malu minta maaf sambil tangan saling menggenggam",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.18,
      eyeLookY: 0.10,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.54,
      blinkBotR: 0.54,
      pupilScale: 1.0,
      browSad: 0.78,
      browSadL: 0.78,
      browSadR: 0.78,
    },
    mouth: {
      Smile: 0.56,
      "Mouth MBP": 0.25,
    },
    hand: {
      Genggam: 0.85,
    },
    bones: {
      Chest: [5, 8, 4],
      Head: [8, 12, 12],
      "Ear.L": [6, 0, 10],
      "Ear.R": [6, 0, -10],
      "UpperArm.L": [-36, 0, 26],
      "Forearm.L": [-16, 0, 52],
      "UpperArm.R": [-36, 0, -26],
      "Forearm.R": [-16, 0, -52],
    },
  },
  {
    id: "dizzy_dazed",
    title: "Pusing Keliyengan",
    category: "Pusing",
    refImage: "/references/bluey-reference/expressions/pins/pin_1141310730594846289.jpg",
    refLabel: "Pinterest #1141310730594846289 · Pusing",
    expr: "kelopak mata kiri/kanan asimetris sayu, tatapan melayang pusing, mulut meringis miring",
    gesture: "kepala miring limbung, tangan terangkat menjaga keseimbangan",
    moment: "pas pusing kepentok sambil terhuyung dan nyengir kaku",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.14,
      eyeLookY: 0.14,
      blinkTopL: 0.44,
      blinkTopR: 0.76,
      blinkBotL: 0.60,
      blinkBotR: 0.84,
      pupilScale: 0.76,
      lidTiltL: 0.24,
      lidTiltR: -0.16,
      browMadL: 0.65,
      browHappyR: 0.85,
      browSadR: 0.25,
    },
    mouth: {
      Smile: 0,
      "Smirk.R": 0.78,
      Quiver: 0.48,
      "Mouth I": 0.42,
    },
    hand: {
      Buka: 0.8,
    },
    bones: {
      Spine: [5, 0, -10],
      Chest: [-4, 8, -12],
      Head: [10, -10, 18],
      "Ear.L": [14, 0, 20],
      "Ear.R": [-8, 0, 12],
      "UpperArm.L": [0, 0, -76],
      "Forearm.L": [-15, 0, -12],
      "UpperArm.R": [0, 0, 62],
      "Forearm.R": [-18, 0, 12],
    },
  },
  {
    id: "proud_crossed",
    title: "Bangga & Tangan Menyilang",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_1148277236255917630.jpg",
    refLabel: "Pinterest #1148277236255917630 · Tersenyum / Bangga",
    expr: "tersenyum tipis mata berbinar penuh percaya diri, kelopak bawah naik ramah",
    gesture: "kedua tangan menyilang rapi di depan dada, berdiri tegak bangga",
    moment: "saat nyilangin tangan sambil senyum bangga pas dipuji",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.14,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.64,
      blinkBotR: 0.64,
      pupilScale: 1.25,
      sparkle: 0.85,
      browHappy: 0.65,
      browHappyL: 0.65,
      browHappyR: 0.65,
    },
    mouth: {
      Smile: 0.82,
    },
    hand: {
      Kepal: 0.4,
      Genggam: 0.5,
    },
    bones: {
      Chest: [-5, -6, 0],
      Head: [-4, 10, 4],
      "UpperArm.L": [-32, 0, 32],
      "Forearm.L": [-10, 0, 68],
      "UpperArm.R": [-38, 0, -32],
      "Forearm.R": [-14, 0, -68],
    },
  },
  {
    id: "facepalm_cringe",
    title: "Tepok Jidat / Cringe",
    category: "Lain-lain",
    refImage: "/references/bluey-reference/expressions/pins/pin_448248969177322169.jpg",
    refLabel: "Pinterest #448248969177322169 · Lain-lain",
    expr: "meringis malu, kelopak sayu miring, mata melirik samping",
    gesture: "satu tangan terangkat menutup sisi wajah/dahi, tangan lain turun rileks",
    moment: "pas kesel sendiri, tepok jidat sambil nyengir kaku",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.26,
      eyeLookY: 0.02,
      blinkTopL: 0.52,
      blinkTopR: 0.52,
      blinkBotL: 0.78,
      blinkBotR: 0.78,
      pupilScale: 0.90,
      browSad: 0.75,
      browSadL: 0.75,
      browSadR: 0.75,
    },
    mouth: {
      Smile: 0.25,
      "Mouth I": 0.75,
      "Mouth SZ": 0.50,
      Quiver: 0.30,
    },
    hand: {
      Buka: 0.85,
    },
    bones: {
      Spine: [6, 0, 0],
      Chest: [8, 8, -4],
      Head: [16, -8, -8],
      "Ear.L": [10, 0, 12],
      "Ear.R": [10, 0, -12],
      "UpperArm.R": [-84, -16, 20],
      "Forearm.R": [-96, 12, 18],
      "UpperArm.L": [6, 0, -4],
      "Forearm.L": [-6, 0, -2],
    },
  },
  {
    id: "hide_eyes",
    title: "Tutup Wajah Kedua Tangan",
    category: "Menangis",
    refImage: "/references/bluey-reference/expressions/pins/pin_871446596650599115.jpg",
    refLabel: "Pinterest #871446596650599115 · Menangis / Malu",
    expr: "kelopak mata tertutup rapat cemas, mulut cemberut datar",
    gesture: "kedua tangan terangkat ke depan wajah menutupi mata",
    moment: "saat ngumpet atau malu sambil tutup mata dengan kedua tangan",
    defaultCamera: "medium",
    face: {
      eyesClosed: 1,
      browSad: 1.0,
      browSadL: 1.0,
      browSadR: 1.0,
    },
    mouth: {
      Smile: 0,
      Frown: 0.72,
      "Mouth MBP": 0.30,
    },
    hand: {
      Buka: 0.9,
    },
    bones: {
      Chest: [10, 0, 0],
      Head: [18, 0, 0],
      "Ear.L": [14, 0, 16],
      "Ear.R": [14, 0, -16],
      "UpperArm.L": [-84, 16, -20],
      "Forearm.L": [-96, -12, -16],
      "UpperArm.R": [-84, -16, 20],
      "Forearm.R": [-96, 12, 16],
    },
  },
  {
    id: "cheeks_hopeful",
    title: "Ngarep Antusias (Tangan di Pipi)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1141803311808631862.jpg",
    refLabel: "Pinterest #1141803311808631862 · Antusias",
    expr: "mata mendongak berbinar, kelopak bawah naik ceria, mulut menganga antusias",
    gesture: "kedua tangan terangkat di samping pipi kiri dan kanan",
    moment: "pas ngarep hadiah sambil kedua tangan menempel di pipi dan mata mendongak",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.0,
      eyeLookY: 0.14,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.60,
      blinkBotR: 0.60,
      pupilScale: 1.35,
      sparkle: 1.0,
      browHappy: 1.0,
      browHappyL: 1.0,
      browHappyR: 1.0,
    },
    mouth: {
      Smile: 0.40,
      Laugh: 0.72,
      "Jaw Open": 0.62,
      "Mouth A": 0.48,
    },
    hand: {
      Buka: 0.75,
    },
    bones: {
      Chest: [-4, 0, 0],
      Head: [-8, 0, 0],
      "Ear.L": [-8, 0, -10],
      "Ear.R": [-8, 0, 10],
      "UpperArm.L": [-68, 12, -14],
      "Forearm.L": [-94, -14, -18],
      "UpperArm.R": [-68, -12, 14],
      "Forearm.R": [-94, 14, 18],
    },
  },
  {
    id: "wave_hello",
    title: "Menyapa Ramah (Melambai + Pinggul)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1105352302331332943.jpg",
    refLabel: "Pinterest #1105352302331332943 · Gembira / Menyapa",
    expr: "mata terbuka ceria, kelopak bawah naik lembut, mulut tersenyum lebar menyapa",
    gesture: "satu tangan terangkat tinggi melambai terbuka, tangan lain bertumpu di pinggul",
    moment: "pas nyapa teman dengan lambaian ceria, tangan satu di pinggang",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.06,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.62,
      blinkBotR: 0.62,
      pupilScale: 1.08,
      browHappy: 0.85,
      browHappyL: 0.85,
      browHappyR: 0.85,
    },
    mouth: {
      Smile: 0.55,
      Laugh: 0.82,
      "Jaw Open": 0.68,
      "Mouth A": 0.50,
    },
    hand: {
      Buka: 1.0,
    },
    bones: {
      Chest: [0, -6, 3],
      Head: [-4, 6, 4],
      "UpperArm.L": [-12, 0, -122],
      "Forearm.L": [-12, 0, 18],
      "UpperArm.R": [8, 0, -40],
      "Forearm.R": [-14, 0, 78],
      "Hand.R": [0, 0, 16],
    },
  },
  {
    id: "shrug_awkward",
    title: "Pura-Pura Oke (Buka Tangan)",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_1047931407053818574.jpg",
    refLabel: "Pinterest #1047931407053818574 · Khawatir / Canggung",
    expr: "menyeringai canggung, mata melirik samping, kelopak bawah terangkat sedikit",
    gesture: "kedua lengan terbuka ke samping dengan telapak terbuka seperti mengangkat bahu",
    moment: "pas ketahuan salah tapi pura-pura santai angkat bahu sambil nyengir",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.28,
      eyeLookY: 0.02,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.64,
      blinkBotR: 0.64,
      pupilScale: 0.90,
      browHappy: 0.55,
      browHappyL: 0.55,
      browHappyR: 0.55,
      browSad: 0.35,
      browSadL: 0.35,
      browSadR: 0.35,
    },
    mouth: {
      Smile: 0.75,
      "Mouth I": 0.72,
      "Mouth SZ": 0.35,
    },
    hand: {
      Buka: 0.95,
    },
    bones: {
      Chest: [-4, 4, -4],
      Head: [4, -10, 8],
      "Shoulder.L": [0, 0, -14],
      "Shoulder.R": [0, 0, 14],
      "UpperArm.L": [-22, 0, -56],
      "Forearm.L": [-42, 0, -24],
      "UpperArm.R": [-22, 0, 56],
      "Forearm.R": [-42, 0, 24],
    },
  },
  {
    id: "innocent_smile",
    title: "Senyum Polos Lembut",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_953989133556201575.jpg",
    refLabel: "Pinterest #953989133556201575 · Polos",
    expr: "mata bulat polos, alis naik hangat, senyum tipis lembut manis",
    gesture: "berdiri rapi dengan kedua tangan turun santai di samping badan",
    moment: "pas menatap polos dengan senyum lembut tanpa dosa",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.0,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.80,
      blinkBotR: 0.80,
      pupilScale: 1.12,
      browHappy: 0.65,
      browHappyL: 0.65,
      browHappyR: 0.65,
    },
    mouth: {
      Smile: 0.92,
    },
    hand: {
      Buka: 0.3,
    },
    bones: {
      Head: [-3, 0, -5],
      "Ear.L": [0, 0, -6],
      "Ear.R": [0, 0, 6],
      "UpperArm.L": [4, 0, -4],
      "Forearm.L": [-6, 0, -2],
      "UpperArm.R": [4, 0, 4],
      "Forearm.R": [-6, 0, 2],
    },
  },
  {
    id: "sleepy_dreamy",
    title: "Tidur Nyenyak Tersenyum",
    category: "Mengantuk",
    refImage: "/references/bluey-reference/expressions/bluey_sleeping.png",
    refLabel: "Kurasi #4 · Mengantuk / Tidur Damai",
    expr: "mata terpejam rapat damai, alis rileks, senyum hangat tenang saat tidur",
    gesture: "kepala miring bersandar santai, kedua lengan terlipat rileks di dada",
    moment: "pas tidur pulas sambil tersenyum tenang memeluk guling",
    defaultCamera: "medium",
    face: {
      eyesClosed: 1,
      browHappy: 0.25,
      browHappyL: 0.25,
      browHappyR: 0.25,
    },
    mouth: {
      Smile: 0.78,
      "Mouth MBP": 0.15,
    },
    hand: {
      Buka: 0.35,
      Genggam: 0.45,
    },
    bones: {
      Chest: [6, 0, 8],
      Head: [12, 8, 16],
      "Ear.L": [8, 0, 14],
      "Ear.R": [4, 0, 6],
      "UpperArm.L": [-32, 0, 24],
      "Forearm.L": [-16, 0, 56],
      "UpperArm.R": [-32, 0, -24],
      "Forearm.R": [-16, 0, -56],
    },
  },
  {
    id: "panicked_hands_up",
    title: "Kaget Heboh (Tangan Ke Atas)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_924082417294823613.jpg",
    refLabel: "Pinterest #924082417294823613 · Kaget Heboh",
    expr: "mata membelalak, pupil mengecil, alis terangkat tinggi, mulut menganga teriak",
    gesture: "kedua tangan terangkat tinggi terbuka di samping kepala",
    moment: "pas kaget heboh langsung angkat kedua tangan ke atas sambil teriak",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.12,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.92,
      blinkBotR: 0.92,
      pupilScale: 0.56,
      browHappy: 1.0,
      browHappyL: 1.0,
      browHappyR: 1.0,
      browSad: 0.40,
      browSadL: 0.40,
      browSadR: 0.40,
    },
    mouth: {
      Smile: 0,
      "Jaw Open": 0.96,
      "Mouth A": 0.72,
      "Mouth O": 0.40,
      Quiver: 0.28,
    },
    hand: {
      Buka: 1.0,
    },
    bones: {
      Chest: [-8, 6, 0],
      Head: [-10, -10, -6],
      "Ear.L": [-10, 0, -14],
      "Ear.R": [-10, 0, 14],
      "UpperArm.L": [-20, 0, -128],
      "Forearm.L": [-12, 0, -8],
      "UpperArm.R": [-20, 0, 128],
      "Forearm.R": [-12, 0, 8],
    },
  },
  {
    id: "yawn_exhausted",
    title: "Menguap Lelah / Capek",
    category: "Mengantuk",
    refImage: "/references/bluey-reference/expressions/pins/pin_1145603224001363282.jpg",
    refLabel: "Pinterest #1145603224001363282 · Menguap / Lelah",
    expr: "mata sayu hampir terpejam, alis memelas lesu, mulut menganga lebar menguap",
    gesture: "bahu dan badan merunduk capek, kedua lengan terkulai lemas ke depan",
    moment: "pas kecapekan banget habis main lalu menguap lesu",
    defaultCamera: "medium",
    face: {
      eyeLookY: -0.06,
      blinkTopL: 0.34,
      blinkTopR: 0.34,
      blinkBotL: 0.60,
      blinkBotR: 0.60,
      pupilScale: 0.95,
      browSad: 0.85,
      browSadL: 0.85,
      browSadR: 0.85,
    },
    mouth: {
      Smile: 0,
      "Jaw Open": 0.90,
      "Mouth O": 0.72,
      "Mouth A": 0.35,
    },
    hand: {
      Buka: 0.5,
    },
    bones: {
      Spine: [10, 0, 0],
      Chest: [12, 0, 0],
      Head: [-4, 6, -6],
      "Ear.L": [16, 0, 20],
      "Ear.R": [16, 0, -20],
      "Shoulder.L": [6, 0, -12],
      "Shoulder.R": [6, 0, 12],
      "UpperArm.L": [-16, 0, -14],
      "Forearm.L": [-12, 0, -6],
      "UpperArm.R": [-16, 0, 14],
      "Forearm.R": [-12, 0, 6],
    },
  },
  {
    id: "accuse_point",
    title: "Menunjuk Sinis & Nyengir",
    category: "Menyeringai",
    refImage: "/references/bluey-reference/expressions/pins/pin_327285097935242765.jpg",
    refLabel: "Pinterest #327285097935242765 · Menunjuk / Menuduh",
    expr: "mata sinis setengah terpejam, alis turun curiga, menyeringai gigi terlihat",
    gesture: "satu tangan menunjuk ke samping dengan jari telunjuk terarah tegas",
    moment: "saat nunjuk sinis sambil nyengir pas nuduh temen",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.24,
      eyeLookY: 0.02,
      blinkTopL: 0.44,
      blinkTopR: 0.44,
      blinkBotL: 0.72,
      blinkBotR: 0.72,
      lidTilt: -0.22,
      lidTiltL: -0.22,
      lidTiltR: -0.22,
      browMad: 0.55,
      browMadL: 0.72,
      browMadR: 0.32,
      browHappyR: 0.25,
    },
    mouth: {
      Smile: 0.55,
      "Mouth I": 0.76,
      Grin: 0.42,
      "Smirk.L": 0.45,
    },
    hand: {
      Tunjuk: 1.0,
    },
    bones: {
      Spine: [0, -8, -4],
      Chest: [2, -10, -4],
      Head: [-4, 18, 6],
      "Ear.L": [6, 0, 6],
      "Ear.R": [-4, 0, -8],
      "Shoulder.L": [0, 0, -8],
      "UpperArm.L": [-18, 0, -90],
      "Forearm.L": [-12, 0, -10],
      "Hand.L": [0, 0, -10],
      "UpperArm.R": [6, 0, 14],
      "Forearm.R": [-12, 0, 8],
    },
  },
  {
    id: "thinking_chin",
    title: "Berpikir Keras (Tangan di Dagu)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_784752303863083434.jpg",
    refLabel: "Pinterest #784752303863083434 · Berpikir / Mikir",
    expr: "mata melirik ke samping atas sambil mikir, alis terangkat asimetris, mulut datar",
    gesture: "tangan kiri menyentuh/mengusap bawah dagu, tangan kanan turun santai",
    moment: "pas lagi mikir keras sambil ngelus dagu ragu mau jawab apa",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.22,
      eyeLookY: 0.14,
      blinkBotL: 0.66,
      blinkBotR: 0.66,
      browHappyR: 0.62,
      browSadL: 0.45,
    },
    mouth: {
      Smile: 0.02,
      "Mouth MBP": 0.42,
      Frown: 0.18,
    },
    hand: {
      Kepal: 0.45,
      Genggam: 0.55,
    },
    bones: {
      Spine: [2, -6, 0],
      Chest: [4, -8, 2],
      Head: [-6, 14, -7],
      "Ear.L": [6, 0, 6],
      "Ear.R": [4, 0, -6],
      "UpperArm.L": [-64, 0, 26],
      "Forearm.L": [-42, 0, 48],
      "Hand.L": [6, 0, 14],
      "UpperArm.R": [6, 0, 12],
      "Forearm.R": [-12, 0, 6],
    },
  },
  {
    id: "splash_flinch",
    title: "Kaget Merem Kena Semprot",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_929711916797941866.jpg",
    refLabel: "Pinterest #929711916797941866 · Kaget Merem",
    expr: "mata menyipit merem rapat, alis mengernyit, mulut menganga kaget kesal",
    gesture: "kepala menghindar mundur, satu tangan naik melindungi dekat pipi",
    moment: "pas tiba-tiba kena cipratan air sambil merem kaget",
    defaultCamera: "medium",
    face: {
      blinkTopL: 0.12,
      blinkTopR: 0.12,
      blinkBotL: 0.32,
      blinkBotR: 0.32,
      squint: 0.85,
      squntL: 0.85,
      squntR: 0.85,
      lidTilt: 0.22,
      browMad: 0.65,
      browMadL: 0.65,
      browMadR: 0.65,
      browSad: 0.45,
    },
    mouth: {
      Smile: 0,
      "Jaw Open": 0.78,
      "Mouth A": 0.55,
      Frown: 0.42,
    },
    hand: {
      Buka: 0.9,
    },
    bones: {
      Spine: [-8, 10, 4],
      Chest: [-12, 10, 6],
      Head: [-16, 16, 14],
      "Ear.L": [16, 0, 22],
      "Ear.R": [16, 0, -22],
      "UpperArm.L": [-56, 8, 56],
      "Forearm.L": [-72, 0, 16],
      "Hand.L": [10, 0, 0],
      "UpperArm.R": [-22, -26, -68],
      "Forearm.R": [-22, 0, -14],
    },
  },
  {
    id: "hold_tears",
    title: "Menahan Tangis (Setetes Air Mata)",
    category: "Menangis",
    refImage: "/references/bluey-reference/expressions/pins/pin_910923462142415765.jpg",
    refLabel: "Pinterest #910923462142415765 · Nahan Tangis",
    expr: "mata terpejam rapat berair, alis melengkung memelas sedih, mulut cemberut bergetar",
    gesture: "kepala tertunduk murung, kedua tangan mengepal rapat di depan dada",
    moment: "saat menahan tangis sedih sambil menunduk dan mengepal tangan",
    defaultCamera: "medium",
    face: {
      eyesClosed: false,
      blinkTopL: 0.0,
      blinkTopR: 0.0,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      wateryEye: 1.0,
      browSad: 0.95,
      browSadL: 0.95,
      browSadR: 0.95,
    },
    mouth: {
      Smile: 0,
      Frown: 0.88,
      Quiver: 0.42,
      "Mouth MBP": 0.2,
    },
    hand: {
      Kepal: 0.95,
    },
    bones: {
      Spine: [10, 0, 0],
      Chest: [14, 0, 4],
      Head: [22, 8, 8],
      "Ear.L": [-20, 0, 26],
      "Ear.R": [-20, 0, -26],
      "UpperArm.L": [-44, 16, 36],
      "Forearm.L": [-62, -10, 48],
      "Hand.L": [0, 0, 12],
      "UpperArm.R": [-44, -16, -36],
      "Forearm.R": [-62, 10, -48],
      "Hand.R": [0, 0, -12],
    },
  },
  {
    id: "peek_grin",
    title: "Mengintip Nyengir Canggung",
    category: "Lain-lain",
    refImage: "/references/bluey-reference/expressions/pins/pin_995084480151232793.jpg",
    refLabel: "Pinterest #995084480151232793 · Mengintip / Canggung",
    expr: "telinga satu terlipat, mata melirik samping waspada, gigi nyengir canggung",
    gesture: "tubuh condong mengintip ke depan dengan kedua telapak bertumpu rendah",
    moment: "pas ngintip diam-diam dari balik meja sambil nyengir ketahuan",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.22,
      eyeLookY: -0.02,
      blinkBotL: 0.72,
      blinkBotR: 0.72,
      browHappyL: 0.42,
      browSadR: 0.35,
    },
    mouth: {
      Smile: 0.7,
      "Mouth I": 0.68,
      Grin: 0.3,
    },
    hand: {
      Buka: 0.75,
    },
    bones: {
      Spine: [10, 0, 0],
      Chest: [12, -8, -4],
      Head: [4, -14, -6],
      "Ear.L": [-4, 0, -4],
      "Ear.R": [26, 16, -34],
      "EarTip.R": [24, 0, -18],
      "UpperArm.L": [-44, 0, 16],
      "Forearm.L": [-48, 0, 10],
      "UpperArm.R": [-44, 0, -16],
      "Forearm.R": [-48, 0, -10],
    },
  },
  {
    id: "cringe_teeth",
    title: "Meringis Maksa Senyum (Merem)",
    category: "Menyeringai",
    refImage: "/references/bluey-reference/expressions/pins/pin_1116189088935766439.jpg",
    refLabel: "Pinterest #1116189088935766439 · Ngeringis Maksa",
    expr: "mata terpejam menyipit rapat, alis naik tegang, gigi katup meringis miring",
    gesture: "bahu terangkat kaku menahan canggung, kepala miring ke samping",
    moment: "pas ngeringis tahan malu atau maksa senyum sambil merem",
    defaultCamera: "closeup",
    face: {
      blinkTopL: 0.1,
      blinkTopR: 0.1,
      blinkBotL: 0.28,
      blinkBotR: 0.28,
      squint: 0.78,
      squntL: 0.78,
      squntR: 0.78,
      lidTilt: 0.2,
      browSad: 0.52,
      browHappy: 0.4,
    },
    mouth: {
      Smile: 0.45,
      "Mouth I": 0.85,
      "Mouth SZ": 0.55,
      Grin: 0.45,
      "Smirk.L": 0.28,
    },
    hand: {
      Kepal: 0.75,
    },
    bones: {
      Chest: [2, -6, 4],
      Head: [-4, 16, 12],
      "Ear.L": [12, 0, 14],
      "Ear.R": [12, 0, -14],
      "Shoulder.L": [12, 0, 10],
      "Shoulder.R": [12, 0, -10],
      "UpperArm.L": [-18, 0, 20],
      "Forearm.L": [-42, 0, 10],
      "UpperArm.R": [-18, 0, -20],
      "Forearm.R": [-42, 0, -10],
    },
  },
  {
    id: "snore_asleep",
    title: "Ketiduran Mangap (Mendengkur)",
    category: "Mulut menganga",
    refImage: "/references/bluey-reference/expressions/pins/pin_790452172115054179.jpg",
    refLabel: "Pinterest #790452172115054179 · Tidur Mangap",
    expr: "mata terpejam pulas, kepala mendongak miring, mulut menganga mendengkur",
    gesture: "tubuh bersandar rebah miring santai dengan kedua lengan terkulai lemas",
    moment: "pas ketiduran nyenyak di sofa sampai mangap mendengkur",
    defaultCamera: "medium",
    face: {
      eyesClosed: false,
      blinkTopL: 0.05,
      blinkTopR: 0.05,
      blinkBotL: 0.46,
      blinkBotR: 0.46,
      browHappy: 0.35,
      browSad: 0.15,
    },
    mouth: {
      Smile: 0,
      "Jaw Open": 0.84,
      "Mouth O": 0.72,
      "Mouth A": 0.28,
    },
    hand: {
      Buka: 0.35,
    },
    bones: {
      Spine: [-12, 0, -10],
      Chest: [-14, 0, -8],
      Head: [-22, 12, -14],
      "Ear.L": [12, 0, 16],
      "Ear.R": [12, 0, -16],
      "UpperArm.L": [12, 0, -14],
      "Forearm.L": [-8, 0, -4],
      "UpperArm.R": [12, 0, 14],
      "Forearm.R": [-8, 0, 4],
    },
  },
  {
    id: "starstruck_awe",
    title: "Takjub Berbinar Penuh Harap",
    category: "Membela-belah",
    refImage: "/references/bluey-reference/expressions/pins/pin_1083749097810471277.jpg",
    refLabel: "Pinterest #1083749097810471277 · Kagum Berbinar",
    expr: "pupil membesar penuh kilau bintang, alis terangkat penuh harap, senyum mungil takjub",
    gesture: "kedua tangan tertaut manis di bawah dagu dengan kepala menoleh berbinar",
    moment: "saat kagum lihat sesuatu yang keren banget sambil mata penuh bintang",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.04,
      eyeLookY: 0.12,
      pupilScale: 1.56,
      eyeSparkle: 1.0,
      wateryEye: 0.6,
      blinkBotL: 0.82,
      blinkBotR: 0.82,
      browSad: 0.55,
      browHappy: 0.82,
    },
    mouth: {
      Smile: 0.52,
      "Mouth O": 0.24,
      "Jaw Mid": 0.18,
    },
    hand: {
      Kepal: 0.4,
      Genggam: 0.8,
    },
    bones: {
      Chest: [2, -8, 0],
      Head: [-8, 16, 8],
      "Ear.L": [-6, 0, -6],
      "Ear.R": [-6, 0, 6],
      "UpperArm.L": [-56, 12, 34],
      "Forearm.L": [-58, -10, 48],
      "UpperArm.R": [-56, -12, -34],
      "Forearm.R": [-58, 10, -48],
    },
  },
  {
    id: "peek_surprise_grin",
    title: "Mengintip Senyum Ceria (Satu Tangan di Kepala)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_1087619378773063802.jpg",
    refLabel: "Pinterest #1087619378773063802 · Kaget / Mengintip Ceria",
    expr: "mata bulat berbinar melirik samping, alis terangkat gembira, senyum manis tertutup",
    gesture: "satu tangan melambai di atas telinga, tangan lain menempel lembut di bawah dagu",
    moment: "saat mengintip dari balik pintu atau sofa sambil menyapa dengan senyum ceria",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.14,
      eyeLookY: 0.06,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.86,
      blinkBotR: 0.86,
      pupilScale: 1.24,
      sparkle: 0.65,
      browHappy: 0.85,
      browHappyL: 0.85,
      browHappyR: 0.85,
    },
    mouth: {
      Smile: 0.88,
      Laugh: 0.14,
    },
    hand: {
      Buka: 0.85,
    },
    bones: {
      Chest: [4, -10, -6],
      Head: [-4, 14, -8],
      "Ear.L": [-5, 0, -4],
      "Ear.R": [-8, 0, 10],
      "UpperArm.L": [-52, 18, 36],
      "Forearm.L": [-68, -16, 46],
      "Hand.L": [6, 0, -10],
      "UpperArm.R": [-16, 0, 140],
      "Forearm.R": [-24, 0, 26],
      "Hand.R": [0, 8, -14],
    },
  },
  {
    id: "pinch_nose_tease",
    title: "Pencet Hidung & Melet Jahil (Angkat Kaki)",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/pins/pin_713328028512231093.jpg",
    refLabel: "Pinterest #713328028512231093 · Jahil / Menggoda",
    expr: "mata lebar melirik usil ke samping, mulut terbuka jahil memperlihatkan lidah merah muda",
    gesture: "tangan kanan mencubit hidung, tangan kiri memeluk perut, kaki kiri terangkat",
    moment: "saat mengejek teman dengan gaya lucu sambil menjaga keseimbangan satu kaki",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.22,
      eyeLookY: 0.04,
      blinkTopL: 0.98,
      blinkTopR: 0.98,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 1.06,
      browHappy: 0.55,
      browHappyL: 0.65,
      browHappyR: 0.45,
    },
    mouth: {
      "Jaw Open": 0.42,
      "Mouth A": 0.60,
      Smile: 0.65,
      Laugh: 0.62,
    },
    hand: {
      Kepal: 0.45,
      Tunjuk: 0.35,
      Buka: 0.25,
    },
    bones: {
      Hips: [-4, 8, 6],
      Chest: [6, -10, 6],
      Head: [4, 14, -8],
      "Ear.L": [0, 0, -4],
      "Ear.R": [-4, 0, 6],
      "UpperArm.L": [-34, 16, 44],
      "Forearm.L": [-82, 0, 62],
      "UpperArm.R": [-72, -14, 18],
      "Forearm.R": [-88, 12, 22],
      "Hand.R": [10, 0, 18],
      "Thigh.L": [-62, 0, -6],
      "Shin.L": [74, 0, 0],
    },
  },
  {
    id: "jump_open_arms",
    title: "Melompat Rentangkan Tangan (Super Girang)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_845128686356015960.jpg",
    refLabel: "Pinterest #845128686356015960 · Gembira / Lompat Bebas",
    expr: "mata terbuka lebar berbinar, alis terangkat penuh antusias, mulut menganga tertawa",
    gesture: "melompat ke samping dengan kedua lengan dan kaki terentang lebar penuh semangat",
    moment: "saat permainan dimulai atau baru mendapat kabar yang sangat menyenangkan",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.16,
      eyeLookY: 0.08,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 1.24,
      sparkle: 0.72,
      browHappy: 1.0,
      browHappyL: 1.0,
      browHappyR: 1.0,
    },
    mouth: {
      "Jaw Open": 0.78,
      "Mouth A": 0.72,
      Smile: 0.90,
      Laugh: 0.85,
    },
    hand: {
      Buka: 1.0,
    },
    bones: {
      Hips: [-8, 10, -10],
      Spine: [-6, 0, -6],
      Chest: [-10, 0, -6],
      Head: [-14, -12, 8],
      "Ear.L": [-10, 0, -14],
      "Ear.R": [-10, 0, 14],
      "UpperArm.L": [-18, -12, -112],
      "Forearm.L": [-12, 0, -12],
      "Hand.L": [0, 0, -10],
      "UpperArm.R": [-14, 12, 92],
      "Forearm.R": [-12, 0, 14],
      "Hand.R": [0, 0, 10],
      "Thigh.L": [-24, 0, -18],
      "Shin.L": [18, 0, 0],
      "Thigh.R": [16, 0, 16],
    },
  },
  {
    id: "beg_palms_grin",
    title: "Nyengir Lebar & Tangan Terbuka Memohon",
    category: "Membela-belah",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079118058123.jpg",
    refLabel: "Pinterest #781656079118058123 · Membela-belah / Memelas",
    expr: "alis bagian dalam terangkat memelas, mata berbinar penuh harap, nyengir gigi rapat lebar",
    gesture: "kedua siku menekuk di samping badan dengan telapak tangan terbuka menghadap depan",
    moment: "saat memohon persetujuan sambil berusaha tersenyum selebar mungkin agar diizinkan",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.04,
      eyeLookY: 0.05,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.80,
      blinkBotR: 0.80,
      pupilScale: 1.22,
      sparkle: 0.85,
      browSad: 0.92,
      browSadL: 0.92,
      browSadR: 0.92,
    },
    mouth: {
      "Mouth I": 0.84,
      Grin: 0.88,
      Smile: 0.72,
    },
    hand: {
      Buka: 0.92,
    },
    bones: {
      Chest: [5, -6, 0],
      Head: [6, 8, -4],
      "Ear.L": [4, 0, -8],
      "Ear.R": [4, 0, 8],
      "UpperArm.L": [-28, 12, -48],
      "Forearm.L": [-78, 0, 18],
      "Hand.L": [-14, 0, -10],
      "UpperArm.R": [-28, -12, 48],
      "Forearm.R": [-78, 0, -18],
      "Hand.R": [-14, 0, 10],
    },
  },
  {
    id: "sneak_salute",
    title: "Hormat Santai & Melirik Atas (Siap Bos!)",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/pins/pin_1041738957548556099.jpg",
    refLabel: "Pinterest #1041738957548556099 · Smug / Hormat Jail",
    expr: "mata melirik ke atas penuh ide jahil, alis terangkat santai, senyum percaya diri manis",
    gesture: "tangan kiri memberi hormat di pelipis kepala, tangan kanan bertolak pinggang",
    moment: "saat menyanggupi misi rahasia atau berjanji dengan penuh rasa percaya diri",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.14,
      eyeLookY: 0.20,
      blinkTopL: 0.98,
      blinkTopR: 0.98,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 1.05,
      browHappy: 0.55,
      browHappyL: 0.68,
      browHappyR: 0.44,
    },
    mouth: {
      Smile: 0.88,
      "Smirk.R": 0.45,
    },
    hand: {
      Buka: 0.65,
      Kepal: 0.25,
    },
    bones: {
      Chest: [-4, 12, -3],
      Head: [-6, -14, 5],
      "Ear.L": [-4, 0, -4],
      "Ear.R": [-2, 0, 6],
      "UpperArm.L": [-28, -10, -122],
      "Forearm.L": [-24, 0, -64],
      "Hand.L": [10, 0, 18],
      "UpperArm.R": [-8, -14, 48],
      "Forearm.R": [-66, 12, -52],
      "Hand.R": [0, 0, 12],
    },
  },
  {
    id: "clueless_caught",
    title: "Kaget Polos & Mengangkat Tangan (Lho, Aku?!)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_1046524032171265169.jpg",
    refLabel: "Pinterest #1046524032171265169 · Kaget / Tak Bersalah",
    expr: "mata terbuka kaget melihat ke atas, alis terangkat cemas, bibir kecil mengatup bingung",
    gesture: "tubuh sedikit condong mundur dengan kedua telapak tangan terbuka di depan dada",
    moment: "saat tiba-tiba dipanggil atau dicurigai padahal sedang tidak sadar berbuat salah",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.10,
      eyeLookY: 0.10,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      pupilScale: 1.15,
      browSad: 0.68,
      browSadL: 0.68,
      browSadR: 0.68,
      browHappy: 0.25,
    },
    mouth: {
      "Mouth MBP": 0.38,
      Frown: 0.48,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.78,
    },
    bones: {
      Chest: [-6, -12, 0],
      Head: [-8, 10, 4],
      "Ear.L": [-6, 0, -6],
      "Ear.R": [-6, 0, 6],
      "UpperArm.L": [-26, 12, -46],
      "Forearm.L": [-64, 0, -24],
      "Hand.L": [-8, 0, -10],
      "UpperArm.R": [-26, -12, 46],
      "Forearm.R": [-64, 0, 24],
      "Hand.R": [-8, 0, 10],
    },
  },
  {
    id: "poker_deadpan",
    title: "Tatapan Datar Tanpa Ekspresi (Serius Nih?)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_947233734158403197.jpg",
    refLabel: "Pinterest #947233734158403197 · Bosan / Poker Face",
    expr: "kelopak atas lurus mendatar separuh mata, tatapan lurus melirik samping, mulut datar rapat",
    gesture: "berdiri tegak diam tanpa gerakan berlebih menatap dingin ke lawan bicara",
    moment: "saat mendengar lelucon garing atau aturan aneh yang membuat Popo kehabisan kata",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.14,
      eyeLookY: 0.0,
      blinkTopL: 0.55,
      blinkTopR: 0.55,
      blinkBotL: 0.92,
      blinkBotR: 0.92,
      lidTilt: 0.0,
      pupilScale: 0.96,
      browMad: 0.0,
      browMadL: 0.0,
      browMadR: 0.0,
    },
    mouth: {
      "Mouth MBP": 0.78,
      "Mouth U": 0.24,
      Smile: 0.0,
      Frown: 0.08,
    },
    hand: {
      Buka: 0.25,
    },
    bones: {
      Chest: [0, -6, 0],
      Head: [2, -8, 0],
      "Ear.L": [0, 0, 2],
      "Ear.R": [0, 0, -2],
    },
  },
  {
    id: "awkward_wink_grin",
    title: "Kedip Satu Mata & Nyengir Canggung",
    category: "Menyeringai",
    refImage: "/references/bluey-reference/expressions/pins/pin_1020628334288723842.jpg",
    refLabel: "Pinterest #1020628334288723842 · Menyeringai / Kedip Canggung",
    expr: "satu mata merem mengedip erat, mata satunya melirik samping, gigi meringis lebar",
    gesture: "tangan kiri menunjuk ke samping memberi alasan, tangan kanan menekuk di depan perut",
    moment: "saat mencoba meyakinkan semuanya beres padahal makanan sudah berantakan",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.18,
      eyeLookY: 0.08,
      blinkTopL: 0.06,
      blinkBotL: 0.08,
      squntL: 0.90,
      blinkTopR: 0.98,
      blinkBotR: 0.85,
      browMadL: 0.45,
      browHappyR: 0.78,
    },
    mouth: {
      Grin: 0.92,
      "Mouth I": 0.78,
      Smile: 0.42,
    },
    hand: {
      Tunjuk: 0.85,
      Genggam: 0.25,
    },
    bones: {
      Chest: [4, -12, -3],
      Head: [-4, 16, -6],
      "Ear.L": [4, 0, -4],
      "Ear.R": [-6, 0, 8],
      "UpperArm.L": [-24, 0, -82],
      "Forearm.L": [-38, 0, -14],
      "Hand.L": [0, 0, -12],
      "UpperArm.R": [-38, 12, 34],
      "Forearm.R": [-66, -12, 44],
    },
  },
  {
    id: "splat_exhausted",
    title: "Tumbang Tengkurap di Karpet (Habis Tenaga)",
    category: "Mengantuk",
    refImage: "/references/bluey-reference/expressions/pins/pin_658651514270843217.jpg",
    refLabel: "Pinterest #658651514270843217 · Mengantuk / Tumbang Total",
    expr: "kelopak mata terpejam berat ke bawah, wajah menyandar lemas di karpet, mulut rileks",
    gesture: "seluruh badan tengkurap datar di lantai dengan kedua tangan menjulur ke depan",
    moment: "saat kelelahan total setelah seharian berlari dan langsung ambruk di karpet",
    defaultCamera: "full",
    face: {
      eyesClosed: 0,
      blinkTopL: 0.06,
      blinkTopR: 0.06,
      blinkBotL: 0.08,
      blinkBotR: 0.08,
      browSad: 0.28,
      browSadL: 0.28,
      browSadR: 0.28,
    },
    mouth: {
      "Mouth MBP": 0.35,
      Smile: 0.0,
      Frown: 0.18,
    },
    hand: {
      Buka: 0.55,
    },
    bones: {
      Root: [78, 0, -10],
      Hips: [10, 16, 0],
      Spine: [6, 0, 0],
      Chest: [4, 0, 0],
      Head: [-56, 36, 12],
      "Ear.L": [12, 0, 10],
      "Ear.R": [12, 0, -10],
      "UpperArm.L": [-78, 8, 12],
      "Forearm.L": [-12, 0, 0],
      "UpperArm.R": [-78, -8, -12],
      "Forearm.R": [-12, 0, 0],
    },
  },
  {
    id: "reluctant_slump",
    title: "Lesu Menunduk & Mata Berat (Malas Bergerak)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_912893786949070316.jpg",
    refLabel: "Pinterest #912893786949070316 · Bosan / Lesu Terpaksa",
    expr: "kelopak atas turun berat melihat ke bawah, alis lesu, sudut bibir turun cemberut",
    gesture: "bahu membungkuk lemas ke depan sambil menunduk melihat kedua tangan di depan",
    moment: "saat terpaksa mengerjakan tugas rumah atau mencuci tangan padahal masih mengantuk",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.12,
      eyeLookY: -0.18,
      blinkTopL: 0.46,
      blinkTopR: 0.46,
      blinkBotL: 0.82,
      blinkBotR: 0.82,
      pupilScale: 0.94,
      browSad: 0.38,
      browSadL: 0.38,
      browSadR: 0.38,
      browMad: 0.25,
      browMadL: 0.25,
      browMadR: 0.25,
    },
    mouth: {
      "Mouth MBP": 0.25,
      Frown: 0.72,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.50,
    },
    bones: {
      Spine: [4, 8, 0],
      Chest: [8, 4, 0],
      Head: [10, 6, 0],
      "Ear.L": [10, 0, 10],
      "Ear.R": [10, 0, -10],
      "UpperArm.L": [-54, 14, 20],
      "Forearm.L": [-42, 0, 12],
      "UpperArm.R": [-54, -14, -20],
      "Forearm.R": [-42, 0, -12],
    },
  },
  {
    id: "suspicious_glare",
    title: "Menyipit Curiga & Sinis (Celah Mata Sempit)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079110212957.jpg",
    refLabel: "Pinterest #781656079110212957 · Bosan / Curiga Menyipit",
    expr: "kelopak atas dan bawah menyempit jadi celah mendatar tajam, melirik curiga, bibir cemberut tipis",
    gesture: "kepala sedikit maju mengamati dengan tatapan menyelidik dan lengan rileks siaga",
    moment: "saat curiga ada yang menyembunyikan rahasia atau makanan favoritnya",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.22,
      eyeLookY: 0.0,
      blinkTopL: 0.44,
      blinkTopR: 0.44,
      blinkBotL: 0.42,
      blinkBotR: 0.42,
      squntL: 0.28,
      squntR: 0.28,
      lidTilt: 0.0,
      pupilScale: 0.94,
      browMad: 0.26,
      browMadL: 0.26,
      browMadR: 0.26,
    },
    mouth: {
      "Mouth MBP": 0.48,
      Frown: 0.56,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.25,
    },
    bones: {
      Chest: [5, -8, 0],
      Head: [4, 12, -2],
      "Ear.L": [4, 0, 6],
      "Ear.R": [4, 0, -6],
    },
  },
  {
    id: "gasp_look_up",
    title: "Tercengang Melongo ke Atas (Terkejut)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_1095289571906202902.jpg",
    refLabel: "Pinterest #1095289571906202902 · Kaget / Melongo ke Atas",
    expr: "mata terbuka lebar mendongak ke atas dengan pupil mengecil, alis terangkat tinggi, mulut menganga O",
    gesture: "tubuh sedikit condong ke belakang dengan kedua lengan merentang terbuka kaget",
    moment: "saat melihat kejadian mengejutkan dari kejauhan atau mendengar berita tak terduga",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.08,
      eyeLookY: 0.20,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.92,
      blinkBotR: 0.92,
      pupilScale: 0.84,
      browHappy: 0.82,
      browHappyL: 0.82,
      browHappyR: 0.82,
      browSad: 0.25,
      browSadL: 0.25,
      browSadR: 0.25,
    },
    mouth: {
      "Jaw Open": 0.56,
      "Mouth O": 0.62,
      "Mouth A": 0.28,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.85,
    },
    bones: {
      Chest: [-6, 6, 0],
      Head: [-10, -8, 2],
      "Ear.L": [-8, 0, -10],
      "Ear.R": [-8, 0, 10],
      "UpperArm.L": [-12, 0, -56],
      "Forearm.L": [-14, 0, -10],
      "UpperArm.R": [-12, 0, 56],
      "Forearm.R": [-14, 0, 10],
    },
  },
  {
    id: "chaos_meltdown",
    title: "Teriak Mengamuk Penuh Drama (Tangan Ke Atas)",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_921338036248633628.jpg",
    refLabel: "Pinterest #921338036248633628 · Marah / Chaos Tantrum",
    expr: "alis menukik tajam marah sekali, mata melotot lebar, mulut menganga lebar berteriak heboh",
    gesture: "kedua lengan terangkat tinggi ke udara dengan kepalan tegas sambil mengguncang bahu",
    moment: "saat kelepasan emosi atau berteriak dramatis di puncak kekacauan permainan",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.06,
      eyeLookY: 0.06,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.92,
      blinkBotR: 0.92,
      pupilScale: 0.82,
      browMad: 1.0,
      browMadL: 1.0,
      browMadR: 1.0,
    },
    mouth: {
      "Jaw Open": 0.94,
      "Mouth A": 0.82,
      Frown: 0.42,
      Snarl: 0.35,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.90,
    },
    bones: {
      Chest: [-8, 6, 0],
      Head: [-14, -8, -4],
      "Ear.L": [-12, 0, -14],
      "Ear.R": [-12, 0, 14],
      "UpperArm.L": [-20, 0, -132],
      "Forearm.L": [-14, 0, -12],
      "UpperArm.R": [-20, 0, 132],
      "Forearm.R": [-14, 0, 12],
    },
  },
  {
    id: "sleepy_groggy_mumble",
    title: "Masih Mengantuk Berat & Bergumam (Setengah Sadar)",
    category: "Mengantuk",
    refImage: "/references/bluey-reference/expressions/pins/pin_869194796811560680.jpg",
    refLabel: "Pinterest #869194796811560680 · Mengantuk / Baru Bangun",
    expr: "kelopak atas turun berat hampir terpejam, pandangan sayu ke bawah, mulut terbuka sedikit bergumam",
    gesture: "kepala miring berat dengan satu telinga lunglai ke samping karena belum sadar penuh",
    moment: "saat baru dibangunkan pagi hari dan hanya bisa menggumam setengah tidur",
    defaultCamera: "closeup",
    face: {
      eyeLookX: 0.14,
      eyeLookY: -0.08,
      blinkTopL: 0.34,
      blinkTopR: 0.34,
      blinkBotL: 0.74,
      blinkBotR: 0.74,
      pupilScale: 0.92,
      browSad: 0.52,
      browSadL: 0.52,
      browSadR: 0.52,
    },
    mouth: {
      "Jaw Open": 0.24,
      "Mouth O": 0.72,
      "Mouth U": 0.36,
      Frown: 0.32,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.35,
    },
    bones: {
      Chest: [8, 4, -4],
      Head: [12, 8, -10],
      "Ear.L": [28, 0, 44],
      "Ear.R": [10, 0, -8],
    },
  },
  {
    id: "howl_dramatic",
    title: "Dongak Penuh Drama & Mengaum Ke Langit",
    category: "Mulut menganga",
    refImage: "/references/bluey-reference/expressions/pins/pin_1012184085023640966.jpg",
    refLabel: "Pinterest #1012184085023640966 · Menganga / Drama Melolong",
    expr: "kepala mendongak ekstrem ke belakang, mata melirik ke samping penuh drama, mulut menganga lebar",
    gesture: "dada membusung mundur sambil merentangkan kedua lengan lebar ke belakang",
    moment: "saat kecewa secara teatrikal atau merayakan kemenangan sambil melolong ke atas",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.18,
      eyeLookY: 0.16,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      browSad: 0.45,
      browHappy: 0.45,
    },
    mouth: {
      "Jaw Open": 0.98,
      "Mouth O": 0.86,
      "Mouth A": 0.42,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.95,
    },
    bones: {
      Spine: [-10, 0, 0],
      Chest: [-16, 0, 0],
      Head: [-42, 0, 0],
      "Ear.L": [14, 0, 12],
      "Ear.R": [14, 0, -12],
      "UpperArm.L": [-20, -24, -108],
      "Forearm.L": [-12, 0, -10],
      "UpperArm.R": [-20, 24, 108],
      "Forearm.R": [-12, 0, 10],
    },
  },
  {
    id: "snarl_growl",
    title: "Menggeram Galak & Gigi Rapat (Siap Menerkam)",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_226798531231869465.jpg",
    refLabel: "Pinterest #226798531231869465 · Marah / Geram Galak",
    expr: "alis berkerut tajam penuh tekad, tatapan fokus menyelidik, gigi menggeram rapat berkerut",
    gesture: "bahu membungkuk maju bersiap dengan kedua siku menekuk dan cakar sedikit mengepal",
    moment: "saat bermain jadi singa galak atau bersiap menyergap lawan main",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.16,
      eyeLookY: 0.02,
      blinkTopL: 0.94,
      blinkTopR: 0.94,
      blinkBotL: 0.86,
      blinkBotR: 0.86,
      pupilScale: 0.86,
      browMad: 1.0,
      browMadL: 1.0,
      browMadR: 1.0,
    },
    mouth: {
      Snarl: 1.0,
      Frown: 0.56,
      "Mouth I": 0.64,
      Grin: 0.0,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.78,
    },
    bones: {
      Spine: [8, -8, 0],
      Chest: [14, -12, 0],
      Head: [-10, 18, 4],
      "Ear.L": [-6, 0, -10],
      "Ear.R": [-6, 0, 10],
      "UpperArm.L": [-42, 16, -24],
      "Forearm.L": [-72, 0, 16],
      "UpperArm.R": [-42, -16, 24],
      "Forearm.R": [-72, 0, -16],
    },
  },
  {
    id: "hands_on_hips_glare",
    title: "Bertolak Pinggang & Menatap Kesal (Tak Sabar)",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_1001628773368109127.jpg",
    refLabel: "Pinterest #1001628773368109127 · Marah / Bertolak Pinggang",
    expr: "kelopak atas turun kesal menatap tajam ke samping, alis mengerut ke bawah, bibir cemberut tegas",
    gesture: "berdiri tegas sambil menaruh kedua telapak tangan bertolak di pinggang",
    moment: "saat menunggu lama tanpa jawaban atau memberi peringatan dengan nada tegas",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.20,
      eyeLookY: -0.04,
      blinkTopL: 0.44,
      blinkTopR: 0.44,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 0.96,
      browMad: 0.84,
      browMadL: 0.84,
      browMadR: 0.84,
    },
    mouth: {
      Frown: 0.78,
      "Mouth MBP": 0.52,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.55,
      Buka: 0.25,
    },
    bones: {
      Chest: [-4, -10, 0],
      Head: [4, 16, -3],
      "Ear.L": [4, 0, 6],
      "Ear.R": [4, 0, -6],
      "UpperArm.L": [-6, 14, -44],
      "Forearm.L": [-74, -22, 66],
      "Hand.L": [0, 0, -10],
      "UpperArm.R": [-6, -14, 44],
      "Forearm.R": [-74, 22, -66],
      "Hand.R": [0, 0, 10],
    },
  },
  {
    id: "hand_ear_listen",
    title: "Tangan di Telinga & Penasaran (Ha, Apa?!)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_1046524032171234811.jpg",
    refLabel: "Pinterest #1046524032171234811 · Kaget / Mendengarkan Dekat",
    expr: "mata terbuka fokus penuh tanda tanya, satu alis lebih tinggi bingung, bibir mengatup rapat",
    gesture: "tangan kanan diangkat menangkup dekat telinga untuk mendengar lebih jelas, tangan kiri di pinggang",
    moment: "saat mendengar suara aneh dari ruangan sebelah atau menguping rencana rahasia",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.16,
      eyeLookY: 0.06,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      browSadL: 0.48,
      browHappyR: 0.62,
    },
    mouth: {
      "Mouth MBP": 0.48,
      Frown: 0.24,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.72,
      Genggam: 0.20,
    },
    bones: {
      Chest: [4, 10, 4],
      Head: [4, -12, 8],
      "Ear.L": [0, 0, -4],
      "Ear.R": [-8, 0, 12],
      "UpperArm.L": [-8, 14, -46],
      "Forearm.L": [-66, -12, 52],
      "Hand.L": [0, 0, -12],
      "UpperArm.R": [-22, -10, 126],
      "Forearm.R": [-28, 0, 62],
      "Hand.R": [10, 0, -16],
    },
  },
  {
    id: "hug_knees_sad",
    title: "Merunduk Memeluk Lutut (Kecewa Berkaca-kaca)",
    category: "Sedih",
    refImage: "/references/bluey-reference/expressions/pins/pin_910923462142415658.jpg",
    refLabel: "Pinterest #910923462142415658 · Sedih / Memeluk Diri",
    expr: "alis turun memelas berair mata, tatapan sendu ke bawah, bibir terkatup sedih bergetar",
    gesture: "tubuh membungkuk merunduk sambil memeluk erat kedua lengan di depan dada",
    moment: "saat kecewa sendirian meratapi tanaman atau mainan kesayangan yang rusak",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.10,
      eyeLookY: -0.16,
      blinkTopL: 0.88,
      blinkTopR: 0.88,
      blinkBotL: 0.72,
      blinkBotR: 0.72,
      pupilScale: 1.18,
      watery: 1.0,
      browSad: 0.96,
      browSadL: 0.96,
      browSadR: 0.96,
    },
    mouth: {
      "Mouth MBP": 0.34,
      Frown: 0.84,
      Quiver: 0.25,
      Smile: 0.0,
    },
    hand: {
      Genggam: 0.85,
    },
    bones: {
      Hips: [6, -12, 0],
      Spine: [10, 0, 0],
      Chest: [12, 0, 0],
      Head: [12, 10, 6],
      "Ear.L": [14, 0, 12],
      "Ear.R": [14, 0, -12],
      "UpperArm.L": [-56, 20, 38],
      "Forearm.L": [-72, -16, 52],
      "UpperArm.R": [-56, -20, -38],
      "Forearm.R": [-72, 16, -52],
      "Thigh.L": [-22, 0, 0],
      "Shin.L": [26, 0, 0],
      "Thigh.R": [-22, 0, 0],
      "Shin.R": [26, 0, 0],
    },
  },
  {
    id: "shy_lap_wait",
    title: "Duduk Malu & Gugup Menunggu (Tangan di Lutut)",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_653796070936025808.jpg",
    refLabel: "Pinterest #653796070936025808 · Khawatir / Duduk Cemas",
    expr: "alis bagian dalam terangkat cemas, mata melirik ragu ke samping, bibir cemberut tipis tertutup",
    gesture: "duduk sedikit menunduk dengan kedua telapak tangan ditaruh sopan di atas lutut",
    moment: "saat menunggu giliran dengan perasaan gugup atau canggung di acara resmi",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.14,
      eyeLookY: -0.04,
      blinkTopL: 0.96,
      blinkTopR: 0.96,
      blinkBotL: 0.86,
      blinkBotR: 0.86,
      pupilScale: 1.06,
      browSad: 0.72,
      browSadL: 0.72,
      browSadR: 0.72,
    },
    mouth: {
      "Mouth MBP": 0.42,
      Frown: 0.54,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.45,
    },
    bones: {
      Spine: [6, 0, 0],
      Chest: [8, -8, 0],
      Head: [8, 12, 0],
      "Ear.L": [6, 0, 8],
      "Ear.R": [6, 0, -8],
      "UpperArm.L": [-32, 8, 16],
      "Forearm.L": [-26, 0, 12],
      "UpperArm.R": [-32, -8, -16],
      "Forearm.R": [-26, 0, -12],
      "Thigh.L": [-28, 0, 0],
      "Shin.L": [34, 0, 0],
      "Thigh.R": [-28, 0, 0],
      "Shin.R": [34, 0, 0],
    },
  },
  {
    id: "crouch_rain_wonder",
    title: "Berjongkok Takjub Menatap Ke Atas",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_762163936950375494.jpg",
    refLabel: "Pinterest #762163936950375494 · Kaget / Takjub di Hujan",
    expr: "mata terbuka bulat mendongak terpesona ke atas, alis terangkat penasaran, mulut sedikit menganga",
    gesture: "badan merendah berjongkok mendekati tanah sambil condong menatap kejadian unik di atas",
    moment: "saat berjongkok di dekat genangan air hujan sambil mengagumi tetes air yang jatuh",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.14,
      eyeLookY: 0.16,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      pupilScale: 1.18,
      sparkle: 0.55,
      browHappy: 0.72,
      browHappyL: 0.72,
      browHappyR: 0.72,
    },
    mouth: {
      "Jaw Open": 0.36,
      "Mouth A": 0.34,
      "Mouth O": 0.24,
      Smile: 0.12,
    },
    hand: {
      Buka: 0.65,
    },
    bones: {
      Hips: [22, -14, 0],
      Spine: [10, 0, 0],
      Chest: [8, 0, 0],
      Head: [-26, 18, -4],
      "Ear.L": [-6, 0, -4],
      "Ear.R": [-6, 0, 4],
      "UpperArm.L": [-56, 12, 16],
      "Forearm.L": [-28, 0, 14],
      "UpperArm.R": [-46, -12, -18],
      "Forearm.R": [-44, 0, -18],
      "Thigh.L": [-72, 0, -6],
      "Shin.L": [82, 0, 0],
      "Thigh.R": [-72, 0, 6],
      "Shin.R": [82, 0, 0],
    },
  },
  {
    id: "four_legs_creep",
    title: "Merangkak Mengendap Empat Kaki (Cemas)",
    category: "Takut",
    refImage: "/references/bluey-reference/expressions/pins/pin_601300987774909140.jpg",
    refLabel: "Pinterest #601300987774909140 · Takut / Merangkak Mengendap",
    expr: "mata terbuka siaga melirik ke arah bahaya, alis agak turun tegang, gigi menggigit cemas",
    gesture: "merangkak rendah dengan keempat kaki di lantai mengendap maju hati-hati",
    moment: "saat mengendap-endap menyusuri lantai tanpa ingin terdengar oleh siapa pun",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.18,
      eyeLookY: 0.04,
      blinkTopL: 0.96,
      blinkTopR: 0.96,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 0.90,
      browSad: 0.62,
      browSadL: 0.62,
      browSadR: 0.62,
    },
    mouth: {
      "Mouth I": 0.66,
      Frown: 0.34,
      Grin: 0.25,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.80,
    },
    bones: {
      Root: [54, 24, 0],
      Hips: [6, 0, 0],
      Spine: [6, 0, 0],
      Chest: [6, 0, 0],
      Head: [-54, -22, 6],
      "Ear.L": [6, 0, 8],
      "Ear.R": [6, 0, -8],
      "UpperArm.L": [-76, 0, 12],
      "Forearm.L": [-12, 0, 0],
      "UpperArm.R": [-46, 0, -14],
      "Forearm.R": [-36, 0, 0],
      "Thigh.L": [-16, 0, 0],
      "Thigh.R": [14, 0, 0],
    },
  },
  {
    id: "groovy_dance_point",
    title: "Joget Asyik Tunjuk Langit (Mata Terpejam Bahagia)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_813673857696025820.jpg",
    refLabel: "Pinterest #813673857696025820 · Gembira / Joget Disko",
    expr: "kelopak mata melengkung tertutup damai penuh senyum, alis rileks gembira, senyum manis lebar",
    gesture: "bergoyang asyik dengan tangan kanan menunjuk tinggi ke atas dan tangan kiri mengayun bebas",
    moment: "saat menari mengikuti alunan musik favorit dengan penuh rasa gembira",
    defaultCamera: "full",
    face: {
      eyesClosed: 1,
      blinkTopL: 0.10,
      blinkTopR: 0.10,
      browHappy: 0.55,
      browHappyL: 0.55,
      browHappyR: 0.55,
    },
    mouth: {
      Smile: 0.92,
      Laugh: 0.15,
    },
    hand: {
      Tunjuk: 0.85,
      Buka: 0.25,
    },
    bones: {
      Hips: [-6, -12, 8],
      Spine: [-4, 0, 4],
      Chest: [-4, 12, -6],
      Head: [4, -10, -8],
      "Ear.L": [4, 0, 6],
      "Ear.R": [4, 0, -6],
      "UpperArm.L": [10, 0, -48],
      "Forearm.L": [-14, 0, -10],
      "UpperArm.R": [-16, 0, 134],
      "Forearm.R": [-14, 0, 10],
      "Thigh.L": [-28, 0, -8],
      "Shin.L": [36, 0, 0],
      "Thigh.R": [8, 0, 8],
    },
  },
  {
    id: "tiptoe_sneak",
    title: "Berjinjit Mengendap & Tangan Siaga (Hati-hati)",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079120613457.jpg",
    refLabel: "Pinterest #781656079120613457 · Khawatir / Mengendap Jinjit",
    expr: "alis mengerut tegang waspada, mata melirik ke samping memantau keadaan, mulut cemas terkatup",
    gesture: "kedua kepalan diangkat siaga di depan dada dengan satu lutut terangkat berjinjit pelan",
    moment: "saat melangkah pelan melewati ruangan tanpa ingin ketahuan siapa pun",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.20,
      eyeLookY: -0.02,
      blinkTopL: 0.96,
      blinkTopR: 0.96,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 0.94,
      browSad: 0.75,
      browSadL: 0.75,
      browSadR: 0.75,
    },
    mouth: {
      "Mouth MBP": 0.40,
      Frown: 0.48,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.85,
    },
    bones: {
      Chest: [8, -8, 0],
      Head: [4, 12, -4],
      "Ear.L": [0, 0, -4],
      "Ear.R": [0, 0, 4],
      "UpperArm.L": [-46, 16, -24],
      "Forearm.L": [-76, 0, 32],
      "UpperArm.R": [-46, -16, 24],
      "Forearm.R": [-76, 0, -32],
      "Thigh.L": [-62, 0, -6],
      "Shin.L": [74, 0, 0],
    },
  },
  {
    id: "ear_tug_scared",
    title: "Tarik Telinga Ketakutan & Meringis (Ngeri)",
    category: "Takut",
    refImage: "/references/bluey-reference/expressions/pins/pin_601300987775597984.jpg",
    refLabel: "Pinterest #601300987775597984 · Takut / Menarik Telinga",
    expr: "alis berkerut cemas penuh ketakutan, mata melirik tegang, gigi meringis ketakutan",
    gesture: "kedua telinga menjuntai ke depan sambil ditarik cemas oleh kedua tangan",
    moment: "saat menonton adegan menegangkan atau takut mendengar suara ledakan keras",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.06,
      eyeLookY: 0.08,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      pupilScale: 0.90,
      browSad: 0.92,
      browSadL: 0.92,
      browSadR: 0.92,
    },
    mouth: {
      "Mouth I": 0.74,
      Frown: 0.45,
      Grin: 0.48,
      Smile: 0.0,
    },
    hand: {
      Genggam: 0.90,
    },
    bones: {
      Chest: [6, 0, 0],
      Head: [4, 8, 0],
      "Ear.L": [-38, 0, -92],
      "EarTip.L": [-20, 0, -25],
      "Ear.R": [-38, 0, 92],
      "EarTip.R": [-20, 0, 25],
      "UpperArm.L": [-44, 0, -66],
      "Forearm.L": [-34, 0, -68],
      "UpperArm.R": [-44, 0, 66],
      "Forearm.R": [-34, 0, 68],
    },
  },
  {
    id: "grit_furious_glare",
    title: "Melirik Tajam Setengah Kelopak & Geram Tegas",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_84583299247202299.jpg",
    refLabel: "Pinterest #84583299247202299 · Marah / Geram Melirik",
    expr: "kelopak mata setengah tertutup menatap sinis tajam ke samping, alis menukik, gigi menggeram rapat",
    gesture: "kedua kepalan mengepal erat di depan dada dengan bahu tegang penuh kekesalan",
    moment: "saat menahan amarah sambil menatap tajam lawan yang baru saja berbuat curang",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.22,
      eyeLookY: 0.0,
      blinkTopL: 0.56,
      blinkTopR: 0.56,
      blinkBotL: 0.80,
      blinkBotR: 0.80,
      lidTilt: 0.16,
      lidTiltL: 0.16,
      lidTiltR: 0.16,
      pupilScale: 0.90,
      browMad: 0.94,
      browMadL: 0.94,
      browMadR: 0.94,
    },
    mouth: {
      "Mouth I": 0.68,
      Frown: 0.65,
      Snarl: 0.55,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.95,
    },
    bones: {
      Chest: [6, -12, 0],
      Head: [4, 18, -4],
      "Ear.L": [4, 0, 6],
      "Ear.R": [4, 0, -6],
      "UpperArm.L": [-32, 12, -16],
      "Forearm.L": [-72, 0, 20],
      "UpperArm.R": [-32, -12, 16],
      "Forearm.R": [-72, 0, -20],
    },
  },
  {
    id: "diamond_squint_scowl",
    title: "Menyipit Tajam Mengintimidasi (Tatap Curiga)",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_700098704603920971.jpg",
    refLabel: "Pinterest #700098704603920971 · Marah / Menyipit Tajam",
    expr: "kedua kelopak menyipit membentuk sudut mata lancip penuh kecurigaan, alis menukik, mulut cemberut",
    gesture: "kepala sedikit miring memfokuskan pandangan tajam lurus ke depan",
    moment: "saat menatap tajam curiga seolah sedang menginterogasi langsung",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.04,
      eyeLookY: 0.0,
      blinkTopL: 0.44,
      blinkTopR: 0.44,
      blinkBotL: 0.36,
      blinkBotR: 0.36,
      squntL: 0.65,
      squntR: 0.65,
      lidTilt: 0.10,
      pupilScale: 0.92,
      browMad: 0.72,
      browMadL: 0.72,
      browMadR: 0.72,
    },
    mouth: {
      Frown: 0.72,
      "Mouth MBP": 0.45,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.45,
    },
    bones: {
      Chest: [2, -6, 0],
      Head: [4, 8, -4],
    },
  },
  {
    id: "spit_shock_recoil",
    title: "Tersedak Kaget & Bibir Monyong (Hampir Nyembur!)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_223702306483961743.jpg",
    refLabel: "Pinterest #223702306483961743 · Kaget / Nyembur Air",
    expr: "mata membelalak besar melihat ke bawah kaget, pupil mengecil, bibir mencucu rapat terkejut",
    gesture: "badan membungkuk kaget sambil melempar kedua lengan terbuka lebar ke belakang",
    moment: "saat mendadak tertawa atau kaget ketika mulut penuh minum hingga hampir nyembur",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.12,
      eyeLookY: -0.12,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.94,
      blinkBotR: 0.94,
      pupilScale: 0.82,
      browHappy: 0.85,
      browHappyL: 0.85,
      browHappyR: 0.85,
    },
    mouth: {
      "Mouth U": 0.94,
      "Mouth O": 0.36,
      "Jaw Open": 0.16,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.95,
    },
    bones: {
      Spine: [10, -8, 0],
      Chest: [14, -10, 0],
      Head: [-4, 16, 4],
      "Ear.L": [-8, 0, -10],
      "Ear.R": [-8, 0, 10],
      "UpperArm.L": [40, -10, -54],
      "Forearm.L": [-18, 0, -12],
      "UpperArm.R": [40, 10, 54],
      "Forearm.R": [-18, 0, 12],
    },
  },
  {
    id: "proud_eager_fists",
    title: "Berdiri Bangga & Kepalan Antusias (Siap Main!)",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_974325700639404693.jpg",
    refLabel: "Pinterest #974325700639404693 · Tersenyum / Antusias Siap",
    expr: "mata terbuka cerah berbinar, alis terangkat penuh semangat, senyum manis polos penuh antusias",
    gesture: "berdiri tegap dengan kedua tangan mengepal mungil sejajar di depan perut",
    moment: "saat bersemangat mendengar ajakan bermain dan sudah siap sedia beraksi",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.0,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.84,
      blinkBotR: 0.84,
      pupilScale: 1.18,
      sparkle: 0.65,
      browHappy: 0.72,
      browHappyL: 0.72,
      browHappyR: 0.72,
    },
    mouth: {
      Smile: 0.86,
    },
    hand: {
      Kepal: 0.92,
    },
    bones: {
      Chest: [-2, 0, 0],
      Head: [0, 0, 2],
      "UpperArm.L": [-34, 14, 24],
      "Forearm.L": [-66, 0, 48],
      "UpperArm.R": [-34, -14, -24],
      "Forearm.R": [-66, 0, -48],
    },
  },
  {
    id: "welcome_open_hug",
    title: "Menyambut Ramah & Buka Tangan (Ayo Peluk!)",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_1138003399601839106.jpg",
    refLabel: "Pinterest #1138003399601839106 · Tersenyum / Menyambut Pelukan",
    expr: "tatapan hangat lembut, alis terangkat ramah, senyum tulus terbuka penuh kasih",
    gesture: "kedua lengan terbuka menyamping mengundang pelukan hangat dengan jari terbuka",
    moment: "saat menyambut sahabat yang baru datang atau mengajak berbaikan",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.06,
      eyeLookY: 0.02,
      blinkTopL: 0.98,
      blinkTopR: 0.98,
      blinkBotL: 0.82,
      blinkBotR: 0.82,
      pupilScale: 1.14,
      browHappy: 0.65,
      browHappyL: 0.65,
      browHappyR: 0.65,
    },
    mouth: {
      Smile: 0.90,
    },
    hand: {
      Buka: 0.90,
    },
    bones: {
      Chest: [-2, -6, 0],
      Head: [2, 8, -3],
      "UpperArm.L": [-18, 12, -64],
      "Forearm.L": [-28, 0, -14],
      "UpperArm.R": [-18, -12, 64],
      "Forearm.R": [-28, 0, 14],
    },
  },
  {
    id: "skip_balance_cheer",
    title: "Melompat Satu Kaki & Rentang Sayap (Ceria)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079114236885.jpg",
    refLabel: "Pinterest #781656079114236885 · Gembira / Berlari Pesawat",
    expr: "mata bulat ceria berbinar ke depan, alis naik antusias, senyum gembira yang lepas",
    gesture: "berdiri satu kaki sambil menendang lutut kanan ke depan dan merentangkan lengan mendatar",
    moment: "saat bermain pesawat-pesawatan sambil berlari melompat-lompat riang",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.10,
      eyeLookY: 0.02,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.86,
      blinkBotR: 0.86,
      pupilScale: 1.12,
      browHappy: 0.68,
      browHappyL: 0.68,
      browHappyR: 0.68,
    },
    mouth: {
      Smile: 0.86,
      Laugh: 0.22,
    },
    hand: {
      Buka: 0.96,
    },
    bones: {
      Hips: [-4, -8, -4],
      Chest: [4, 4, 4],
      Head: [0, 6, -4],
      "UpperArm.L": [-8, 0, -88],
      "Forearm.L": [-4, 0, -4],
      "UpperArm.R": [-8, 0, 88],
      "Forearm.R": [-4, 0, 4],
      "Thigh.R": [-48, 0, 0],
      "Shin.R": [24, 0, 0],
    },
  },
  {
    id: "cheeky_smirk_crouch",
    title: "Rebahan Nyengir Iseng ke Atas (Santai Di Sofa)",
    category: "Menyeringai",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079110189021.jpg",
    refLabel: "Pinterest #781656079110189021 · Menyeringai / Nyengir Rebahan",
    expr: "mata melirik ke atas penuh akal jahil, kelopak bawah agak naik, nyengir lebar penuh tawa",
    gesture: "menyandar santai ke belakang dengan lutut renggang dan kedua tangan memegangi perut",
    moment: "saat bersandar di sofa setelah mengerjai teman lalu tertawa kecil melihat ke atas",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.14,
      eyeLookY: 0.18,
      blinkTopL: 0.94,
      blinkTopR: 0.94,
      blinkBotL: 0.62,
      blinkBotR: 0.62,
      squntL: 0.35,
      squntR: 0.35,
      browHappy: 0.55,
      browHappyL: 0.55,
      browHappyR: 0.55,
    },
    mouth: {
      "Mouth I": 0.66,
      Grin: 0.78,
      Smile: 0.64,
    },
    hand: {
      Buka: 0.65,
    },
    bones: {
      Spine: [-8, 8, -4],
      Chest: [-10, 6, -4],
      Head: [-4, -12, 8],
      "UpperArm.L": [-30, 14, 18],
      "Forearm.L": [-56, 0, 38],
      "UpperArm.R": [-30, -14, -18],
      "Forearm.R": [-56, 0, -38],
      "Thigh.L": [-18, 0, -10],
      "Thigh.R": [-18, 0, 10],
    },
  },
  {
    id: "eye_roll_exhausted",
    title: "Putar Bola Mata Lelah & Pasrah (Huh!)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_1123014857099538002.jpg",
    refLabel: "Pinterest #1123014857099538002 · Bosan / Putar Mata Pasrah",
    expr: "kelopak atas berat dengan bola mata mendongak putar mata lelah ke atas, bibir cemberut pasrah",
    gesture: "berdiri tegak kaku dengan kedua lengan tergantung lemas pasrah di samping badan",
    moment: "saat menghela napas pasrah melihat kelakuan konyol atau aturan yang bertele-tele",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.08,
      eyeLookY: 0.22,
      blinkTopL: 0.58,
      blinkTopR: 0.58,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      lidTilt: 0.0,
      browSad: 0.35,
      browSadL: 0.35,
      browSadR: 0.35,
    },
    mouth: {
      Frown: 0.76,
      "Mouth MBP": 0.42,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.25,
    },
    bones: {
      Chest: [-4, 0, 0],
      Head: [-6, -6, 0],
      "Ear.L": [4, 0, 4],
      "Ear.R": [4, 0, -4],
    },
  },
  {
    id: "guilty_look_away",
    title: "Buang Muka Merasa Bersalah (Takut Ketahuan)",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_900790362951810766.jpg",
    refLabel: "Pinterest #900790362951810766 · Khawatir / Merasa Bersalah",
    expr: "alis berkerut sedih merasa bersalah, pandangan melirik tajam menghindar ke sudut bawah, bibir turun",
    gesture: "duduk sedikit membungkuk menoleh samping menjauhi tatapan dengan lengan terkatup di depan",
    moment: "saat tidak sengaja merusak kartu permainan dan takut menghadapi reaksi temannya",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.24,
      eyeLookY: -0.14,
      blinkTopL: 0.92,
      blinkTopR: 0.92,
      blinkBotL: 0.84,
      blinkBotR: 0.84,
      pupilScale: 1.04,
      browSad: 0.86,
      browSadL: 0.86,
      browSadR: 0.86,
    },
    mouth: {
      Frown: 0.62,
      "Mouth MBP": 0.38,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.35,
      Buka: 0.35,
    },
    bones: {
      Spine: [6, -12, 0],
      Chest: [8, -10, 0],
      Head: [6, 16, 4],
      "Ear.L": [10, 0, 10],
      "Ear.R": [10, 0, -10],
      "UpperArm.L": [-32, 10, 16],
      "Forearm.L": [-38, 0, 20],
      "UpperArm.R": [-32, -10, -16],
      "Forearm.R": [-38, 0, -20],
    },
  },
  {
    id: "laugh_reclined_relax",
    title: "Tertawa Puas Menyandar Santai (Mata Terpejam)",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1002965779541285740.jpg",
    refLabel: "Pinterest #1002965779541285740 · Gembira / Santai Tertawa",
    expr: "kedua mata melengkung terpejam tertawa nyaman, alis santai terangkat, mulut terbuka tertawa lepas",
    gesture: "tubuh condong menyandar ke belakang santai dengan kedua tangan rileks ditaruh di atas perut",
    moment: "saat duduk empuk menikmati waktu santai sambil tertawa lepas tanpa beban",
    defaultCamera: "full",
    face: {
      eyesClosed: 1,
      blinkTopL: 0.08,
      blinkTopR: 0.08,
      browHappy: 0.68,
      browHappyL: 0.68,
      browHappyR: 0.68,
    },
    mouth: {
      "Jaw Open": 0.66,
      "Mouth A": 0.54,
      Laugh: 0.88,
      Smile: 0.78,
    },
    hand: {
      Buka: 0.60,
    },
    bones: {
      Hips: [-10, -12, 0],
      Spine: [-14, 0, 0],
      Chest: [-16, 0, 0],
      Head: [-14, 14, -6],
      "Ear.L": [4, 0, 6],
      "Ear.R": [4, 0, -6],
      "UpperArm.L": [-34, 16, 26],
      "Forearm.L": [-68, 0, 46],
      "UpperArm.R": [-34, -16, -26],
      "Forearm.R": [-68, 0, -46],
      "Thigh.L": [-28, 0, -8],
      "Thigh.R": [-28, 0, 8],
    },
  },
  {
    id: "hands_under_eyes_worried",
    title: "Pegang Pipi Bawah Mata Cemas (Deg-degan!)",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/bluey_worried.png",
    refLabel: "Kurasi Root · bluey_worried.png · Khawatir / Tegang Cemas",
    expr: "mata terbuka lebar tegang menatap depan, alis cemas naik, mulut kecil cemberut khawatir",
    gesture: "kedua telapak menempel rapat tepat di bawah mata menahan rasa gugup",
    moment: "saat menyaksikan hal menegangkan dan menahan napas karena cemas",
    defaultCamera: "closeup",
    face: {
      eyeLookX: -0.04,
      eyeLookY: 0.02,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.90,
      blinkBotR: 0.90,
      pupilScale: 1.06,
      browSad: 0.72,
      browSadL: 0.72,
      browSadR: 0.72,
    },
    mouth: {
      "Mouth MBP": 0.42,
      Frown: 0.56,
      Smile: 0.0,
    },
    hand: {
      Genggam: 0.45,
      Buka: 0.45,
    },
    bones: {
      Chest: [4, 0, 0],
      Head: [4, 6, 0],
      "Ear.L": [4, 0, 6],
      "Ear.R": [4, 0, -6],
      "UpperArm.L": [-54, 14, 24],
      "Forearm.L": [-76, -10, 32],
      "UpperArm.R": [-54, -14, -24],
      "Forearm.R": [-76, 10, -32],
    },
  },
  {
    id: "cry_shut_curl",
    title: "Menangis Terpejam Erat Memeluk Lutut",
    category: "Menangis",
    refImage: "/references/bluey-reference/expressions/bluey_crying_render.png",
    refLabel: "Kurasi Root · bluey_crying_render.png · Menangis / Terpejam Sesenggukan",
    expr: "kelopak mata terpejam rapat ke bawah basah air mata, alis menukik sedih, bibir bergetar sedih",
    gesture: "badan membungkuk merunduk sambil memeluk lutut erat dan menangis terisak",
    moment: "saat benar-benar sedih dan memejamkan mata rapat sambil menangis diam-diam",
    defaultCamera: "full",
    face: {
      eyesClosed: 0,
      blinkTopL: 0.06,
      blinkTopR: 0.06,
      blinkBotL: 0.08,
      blinkBotR: 0.08,
      watery: 1.0,
      browSad: 1.0,
      browSadL: 1.0,
      browSadR: 1.0,
    },
    mouth: {
      "Mouth MBP": 0.30,
      Frown: 0.86,
      Quiver: 0.38,
      Smile: 0.0,
    },
    hand: {
      Genggam: 0.88,
    },
    bones: {
      Hips: [10, -10, 0],
      Spine: [12, 0, 0],
      Chest: [16, 0, 0],
      Head: [16, 10, 4],
      "Ear.L": [18, 0, 14],
      "Ear.R": [18, 0, -14],
      "UpperArm.L": [-58, 22, 38],
      "Forearm.L": [-74, -14, 52],
      "UpperArm.R": [-58, -22, -38],
      "Forearm.R": [-74, 14, -52],
      "Thigh.L": [-28, 0, 0],
      "Shin.L": [32, 0, 0],
      "Thigh.R": [-28, 0, 0],
      "Shin.R": [32, 0, 0],
    },
  },
  {
    id: "scream_fists_chest",
    title: "Berteriak Kaget & Kepalan Di Dada (Gawat!)",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/bluey_scream.jpg",
    refLabel: "Kurasi Root · bluey_scream.jpg · Kaget / Teriak Panik",
    expr: "mata terbuka kaget pupil mengecil, alis terangkat tegang, mulut terbuka lebar berteriak kaget",
    gesture: "kedua kepalan ditarik rapat di atas dada sambil berseru panik",
    moment: "saat berteriak panik melihat kejadian mendadak di depan mata",
    defaultCamera: "medium",
    face: {
      eyeLookX: -0.06,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.92,
      blinkBotR: 0.92,
      pupilScale: 0.86,
      browSad: 0.65,
      browSadL: 0.65,
      browSadR: 0.65,
      browHappy: 0.35,
      browHappyL: 0.35,
      browHappyR: 0.35,
    },
    mouth: {
      "Jaw Open": 0.86,
      "Mouth A": 0.74,
      Frown: 0.28,
      Smile: 0.0,
    },
    hand: {
      Kepal: 0.90,
    },
    bones: {
      Chest: [-4, 4, 0],
      Head: [-8, -6, 0],
      "Ear.L": [-8, 0, -10],
      "Ear.R": [-8, 0, 10],
      "UpperArm.L": [-48, 18, 20],
      "Forearm.L": [-76, 0, 32],
      "UpperArm.R": [-48, -18, -20],
      "Forearm.R": [-76, 0, -32],
    },
  },
  {
    id: "sit_floor_v_happy",
    title: "Duduk Santai Kaki Terbuka & Tangan Menumpu (Ceria)",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/bluey_sitting_render.png",
    refLabel: "Kurasi Root · bluey_sitting_render.png · Tersenyum / Duduk Santai",
    expr: "mata terbuka ramah berbinar ke depan, alis santai ceria, senyum hangat lebar",
    gesture: "duduk santai di lantai dengan kedua kaki terentang huruf V dan kedua tangan bertumpu di samping",
    moment: "saat duduk santai di karpet ruang tamu mendengarkan cerita dengan penuh senyum",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.0,
      eyeLookY: 0.02,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.84,
      blinkBotR: 0.84,
      pupilScale: 1.10,
      browHappy: 0.55,
      browHappyL: 0.55,
      browHappyR: 0.55,
    },
    mouth: {
      Smile: 0.88,
    },
    hand: {
      Buka: 0.78,
    },
    bones: {
      Hips: [10, 0, 0],
      Spine: [-4, 0, 0],
      Chest: [-4, 0, 0],
      Head: [2, 4, 0],
      "UpperArm.L": [8, 0, -34],
      "Forearm.L": [-12, 0, -10],
      "UpperArm.R": [8, 0, 34],
      "Forearm.R": [-12, 0, 10],
      "Thigh.L": [-62, 0, -24],
      "Shin.L": [14, 0, 0],
      "Thigh.R": [-62, 0, 24],
      "Shin.R": [14, 0, 0],
    },
  },
  {
    id: "lie_awake_sulking",
    title: "Tengkurap Terjaga & Melirik Bosan (Mager!)",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/bluey_tired_render.png",
    refLabel: "Kurasi Root · bluey_tired_render.png · Bosan / Tengkurap Malas",
    expr: "kelopak atas turun berat setengah menutup mata, tatapan melirik lesu ke samping, bibir cemberut",
    gesture: "tengkurap datar di lantai dengan kedua lengan dilipat di bawah dagu tanpa semangat bergerak",
    moment: "saat malas bangun atau bosan menunggu hingga rebahan datar di karpet sambil melirik kesal",
    defaultCamera: "full",
    face: {
      eyeLookX: 0.20,
      eyeLookY: -0.02,
      blinkTopL: 0.44,
      blinkTopR: 0.44,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      lidTilt: 0.0,
      browMad: 0.24,
      browMadL: 0.24,
      browMadR: 0.24,
    },
    mouth: {
      Frown: 0.70,
      "Mouth MBP": 0.42,
      Smile: 0.0,
    },
    hand: {
      Buka: 0.60,
    },
    bones: {
      Root: [76, 18, -8],
      Hips: [8, 12, 0],
      Spine: [6, 0, 0],
      Chest: [4, 0, 0],
      Head: [-54, 24, 6],
      "Ear.L": [10, 0, 8],
      "Ear.R": [10, 0, -8],
      "UpperArm.L": [-78, 10, 18],
      "Forearm.L": [-34, 0, 36],
      "UpperArm.R": [-78, -10, -18],
      "Forearm.R": [-34, 0, -36],
    },
  },
  {
    id: "sparkling_starry_fists",
    title: "Mata Berbinar Penuh Bintang & Kepalan Gemas",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1093108140826264660.jpg",
    refLabel: "Pinterest #1093108140826264660 · Gembira / Berbinar Bintang",
    expr: "mata membesar dipenuhi kilau bintang antusias, alis naik cerah, senyum manis penuh semangat",
    gesture: "berdiri tegap menggenggam kedua kepalan mungil bergetar antusias di depan dada",
    moment: "saat melihat hadiah impian atau ide permainan super seru yang langsung bikin berbinar",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.04,
      eyeLookY: 0.04,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.84,
      blinkBotR: 0.84,
      pupilScale: 1.38,
      sparkle: 1.0,
      browHappy: 0.86,
      browHappyL: 0.86,
      browHappyR: 0.86,
    },
    mouth: {
      Smile: 0.88,
      Laugh: 0.24,
    },
    hand: {
      Kepal: 0.88,
    },
    bones: {
      Chest: [-4, 0, 0],
      Head: [-4, 6, 0],
      "UpperArm.L": [-36, 14, -18],
      "Forearm.L": [-70, 0, 26],
      "UpperArm.R": [-36, -14, 18],
      "Forearm.R": [-70, 0, -26],
    },
  },
  {
    id: "shy_open_paws_bingo",
    title: "Senyum Pemalu & Buka Telapak Samping (Halo!)",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_944489353098446380.jpg",
    refLabel: "Pinterest #944489353098446380 · Tersenyum / Ramah Pemalu",
    expr: "mata bulat polos ramah, alis terangkat lembut, senyum manis sederhana yang tulus",
    gesture: "berdiri sopan dengan kedua siku menekuk dan kedua telapak terbuka ke luar di samping",
    moment: "saat menyapa teman baru dengan sikap ramah sekaligus agak pemalu",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.06,
      eyeLookY: 0.02,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.86,
      blinkBotR: 0.86,
      pupilScale: 1.12,
      browHappy: 0.62,
      browHappyL: 0.62,
      browHappyR: 0.62,
    },
    mouth: {
      Smile: 0.74,
    },
    hand: {
      Buka: 0.90,
    },
    bones: {
      Chest: [2, -6, 0],
      Head: [2, 8, -3],
      "UpperArm.L": [-22, 8, -46],
      "Forearm.L": [-54, 0, -24],
      "UpperArm.R": [-22, -8, 46],
      "Forearm.R": [-54, 0, 24],
    },
  },
  {
    id: "chair_worried_gasp",
    title: "Tegang Mendongak Khawatir & Kepal Tangan Di Dada",
    category: "Takut",
    refImage: "/references/bluey-reference/expressions/pins/pin_918241811503012110.jpg",
    refLabel: "Pinterest #918241811503012110 · Takut / Cemas Mendongak",
    expr: "mata menatap panik ke atas samping, alis naik memelas cemas, mulut sedikit terbuka tegang",
    gesture: "duduk condong menghindari ancaman sambil menggenggam erat kedua tangan di depan leher",
    moment: "saat ketakutan melihat sesuatu yang tinggi atau menunggu kabar menegangkan",
    defaultCamera: "full",
    face: {
      eyeLookX: -0.18,
      eyeLookY: 0.16,
      blinkTopL: 1.0,
      blinkTopR: 1.0,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      pupilScale: 1.06,
      browSad: 0.86,
      browSadL: 0.86,
      browSadR: 0.86,
    },
    mouth: {
      "Jaw Open": 0.36,
      "Mouth I": 0.45,
      Frown: 0.56,
      Smile: 0.0,
    },
    hand: {
      Genggam: 0.92,
    },
    bones: {
      Spine: [8, -14, -6],
      Chest: [8, -10, -4],
      Head: [-14, 22, 8],
      "Ear.L": [6, 0, 8],
      "Ear.R": [6, 0, -8],
      "UpperArm.L": [-50, 18, 28],
      "Forearm.L": [-72, -14, 42],
      "UpperArm.R": [-50, -18, -28],
      "Forearm.R": [-72, 14, -42],
      "Thigh.L": [-32, 0, -6],
      "Shin.L": [38, 0, 0],
      "Thigh.R": [-32, 0, 6],
      "Shin.R": [38, 0, 0],
    },
  },
  {
    id: "puffed_cheeks_chew",
    title: "Mulut Penuh Mengunyah Nikmat (Hmm Nyam!)",
    category: "Lain-lain",
    refImage: "/references/bluey-reference/expressions/pins/pin_1073756736184574125.jpg",
    refLabel: "Pinterest #1073756736184574125 · Lain-lain / Mengunyah Pipi Penuh",
    expr: "mata santai melirik ke bawah piring, alis terangkat puas, mulut menggembung mengatup penuh makanan",
    gesture: "tangan kanan diangkat sedikit ke depan seperti memegang garpu saat asyik mengunyah",
    moment: "saat menikmati sarapan roti panggang dengan mulut penuh dan pipi mengembung",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.14,
      eyeLookY: -0.06,
      blinkTopL: 0.94,
      blinkTopR: 0.94,
      blinkBotL: 0.84,
      blinkBotR: 0.84,
      browHappy: 0.48,
      browHappyL: 0.48,
      browHappyR: 0.48,
    },
    mouth: {
      "Mouth MBP": 0.82,
      "Mouth U": 0.48,
      Smile: 0.18,
    },
    hand: {
      Genggam: 0.85,
    },
    bones: {
      Chest: [2, 8, 0],
      Head: [4, -10, -3],
      "UpperArm.R": [-44, 0, 12],
      "Forearm.R": [-66, 0, -14],
    },
  },
  {
    id: "chill_smug_lean",
    title: "Menyandar Santai & Nyengir Tenang (Asyik Nih)",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/pins/pin_1001628773368133618.jpg",
    refLabel: "Pinterest #1001628773368133618 · Smug / Menyandar Santai",
    expr: "kelopak atas turun santai separuh mata, tatapan melirik tenang ke samping, senyum tipis puas",
    gesture: "bahu menyandar miring santai dengan siku kanan bertumpu rileks di samping badan",
    moment: "saat bersantai menikmati hidangan atau mengamati situasi dengan penuh percaya diri",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.22,
      eyeLookY: 0.0,
      blinkTopL: 0.50,
      blinkTopR: 0.50,
      blinkBotL: 0.88,
      blinkBotR: 0.88,
      lidTilt: 0.12,
      browHappyL: 0.45,
      browHappyR: 0.22,
    },
    mouth: {
      Smile: 0.76,
      "Smirk.L": 0.48,
    },
    hand: {
      Buka: 0.55,
    },
    bones: {
      Chest: [-4, 14, -8],
      Head: [2, -16, 4],
      "UpperArm.R": [-12, -10, 68],
      "Forearm.R": [-42, 0, -48],
      "UpperArm.L": [6, 0, -14],
    },
  },
  {
    id: "slumped_fist_chin",
    title: "Murung Tangan Di Dagu & Mata Berat (Sedih Terdiam)",
    category: "Sedih",
    refImage: "/references/bluey-reference/expressions/pins/pin_696369161162794527.jpg",
    refLabel: "Pinterest #696369161162794527 · Sedih / Murung Tangan Di Dagu",
    expr: "kelopak mata turun berat melihat lesu ke bawah, alis sedih, sudut bibir turun murung",
    gesture: "kepala menunduk murung dengan satu kepalan terangkat menyentuh dagu dan tangan lain lemas",
    moment: "saat merasa kecewa atau kesepian hingga duduk terdiam sambil memegang dagu",
    defaultCamera: "medium",
    face: {
      eyeLookX: 0.08,
      eyeLookY: -0.16,
      blinkTopL: 0.38,
      blinkTopR: 0.38,
      blinkBotL: 0.78,
      blinkBotR: 0.78,
      browSad: 0.72,
      browSadL: 0.72,
      browSadR: 0.72,
    },
    mouth: {
      Frown: 0.76,
      "Mouth MBP": 0.32,
      Smile: 0.0,
    },
    hand: {
      Genggam: 0.65,
      Buka: 0.35,
    },
    bones: {
      Spine: [8, 0, 0],
      Chest: [12, 0, 0],
      Head: [14, 10, -4],
      "Ear.L": [12, 0, 12],
      "Ear.R": [12, 0, -12],
      "UpperArm.L": [-54, 16, 26],
      "Forearm.L": [-78, 0, 28],
      "UpperArm.R": [-18, 0, -14],
      "Forearm.R": [-24, 0, -10],
    },
  },
  {
    id: "cozy_slumber_teeth",
    title: "Tidur Pulas Tersenyum Nyaman (Selimut Hangat)",
    category: "Mengantuk",
    refImage: "/references/bluey-reference/expressions/pins/pin_998039967406671840.jpg",
    refLabel: "Pinterest #998039967406671840 · Mengantuk / Tidur Nyaman",
    expr: "kedua kelopak melengkung terpejam pulas, alis tenang rileks, senyum tidur hangat meringis tipis",
    gesture: "kepala miring nyaman ke samping dengan kedua tangan terlipat hangat di depan dada",
    moment: "saat terlelap nyenyak di balik selimut hangat sambil bermimpi indah",
    defaultCamera: "medium",
    face: {
      eyesClosed: 1,
      blinkTopL: 0.08,
      blinkTopR: 0.08,
      browHappy: 0.25,
      browHappyL: 0.25,
      browHappyR: 0.25,
    },
    mouth: {
      Smile: 0.48,
      "Mouth I": 0.36,
      Grin: 0.24,
    },
    hand: {
      Buka: 0.35,
      Genggam: 0.45,
    },
    bones: {
      Chest: [6, 8, -4],
      Head: [14, -14, 12],
      "Ear.L": [4, 0, 6],
      "Ear.R": [6, 0, -8],
      "UpperArm.L": [-42, 16, 28],
      "Forearm.L": [-66, 0, 44],
      "UpperArm.R": [-42, -16, -28],
      "Forearm.R": [-66, 0, -44],
    },
  },
  // ---- Batch 9: Sisa koleksi pin unik (35 ekspresi baru -> total 115) ----
  {
    id: "plis_watery",
    title: 'Mata Berkaca "Plis" Memelas',
    category: "Membela-belah",
    refImage: "/references/bluey-reference/expressions/pins/pin_1112107701772396669.jpg",
    refLabel: "Pinterest #1112107701772396669 · Sedih / Memohon",
    expr: "mata besar berkaca-kaca memelas, alis terangkat sedih, bibir tipis",
    gesture: "kepala menengadah memelas, telinga sedikit turun, tangan rapat di depan",
    moment: "saat minta tolong dengan mata berkaca-kaca bilang plis",
    defaultCamera: "closeup",
    face: {
      eyeLookX: 0.0, eyeLookY: 0.04, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.72, blinkBotR: 0.72,
      pupilScale: 1.5, sparkle: 1.0, watery: 0.9, browSad: 1.0, browSadL: 1.0, browSadR: 1.0,
    },
    mouth: { Frown: 0.25, Quiver: 0.3, "Mouth MBP": 0.35 },
    hand: { Buka: 0.2 },
    bones: { Chest: [6, 0, 0], Head: [10, 0, -8], "Ear.L": [10, 0, -14], "Ear.R": [10, 0, 14], "UpperArm.L": [-30, 18, 22], "Forearm.L": [-50, 0, 32], "UpperArm.R": [-30, -18, -22], "Forearm.R": [-50, 0, -32] },
  },
  {
    id: "nervous_clasped_grin",
    title: "Seringai Gugup Tangan Genggam",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_1081638035499431243.jpg",
    refLabel: "Pinterest #1081638035499431243 · Khawatir",
    expr: "menyeringai lebar gugup, gigi terlihat, mata melirik samping",
    gesture: "kedua tangan saling menggenggam di depan dada, bahu agak terangkat",
    moment: "saat memohon-mohon sambil tangan saling genggam dan senyum canggung",
    defaultCamera: "medium",
    face: { eyeLookX: 0.08, eyeLookY: 0.02, blinkTopL: 0.95, blinkTopR: 0.95, blinkBotL: 0.75, blinkBotR: 0.75, browSad: 0.75, browSadL: 0.75, browSadR: 0.75 },
    mouth: { Grin: 0.85, Smile: 0.35, "Mouth SZ": 0.35 },
    hand: { Genggam: 0.75 },
    bones: { Chest: [6, 8, -4], Head: [6, 10, 8], "Shoulder.L": [0, 0, 6], "Shoulder.R": [0, 0, -6], "UpperArm.L": [-34, 24, 26], "Forearm.L": [-58, 0, 38], "UpperArm.R": [-34, -24, -26], "Forearm.R": [-58, 0, -38] },
  },
  {
    id: "jaw_drop_stand",
    title: "Kaget Melongo Berdiri",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_708402216422466238.jpg",
    refLabel: "Pinterest #708402216422466238 · Kaget",
    expr: "mata membelalak, mulut menganga kaget bulat",
    gesture: "kedua tangan di depan perut bawah, badan agak condong ke belakang",
    moment: "pas kaget liat sesuatu tiba-tiba sampai mulut melongo",
    defaultCamera: "medium",
    face: { eyeLookX: -0.02, eyeLookY: 0.03, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 1.0, blinkBotR: 1.0, pupilScale: 0.84, browSad: 0.5, browSadL: 0.5, browSadR: 0.5 },
    mouth: { "Jaw Open": 0.85, "Mouth O": 0.65 },
    hand: { Buka: 0.55 },
    bones: { Chest: [-8, 0, 0], Head: [-8, 4, 4], "Ear.L": [-6, 0, 8], "Ear.R": [-6, 0, -8], "UpperArm.L": [-24, 10, 18], "Forearm.L": [-36, 0, 16], "UpperArm.R": [-24, -10, -18], "Forearm.R": [-36, 0, -16] },
  },
  {
    id: "skeptical_side_smirk",
    title: "Lirik Skeptis & Senyum Miring",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/pins/pin_668292032223423869.jpg",
    refLabel: "Pinterest #668292032223423869 · Tersenyum",
    expr: "mata sayu melirik tajam ke samping, senyum sinis tipis",
    gesture: "kepala menoleh menyamping penuh rasa tidak percaya",
    moment: "pas nggak percaya alasan temen sambil ngelirik sinis",
    defaultCamera: "closeup",
    face: { eyeLookX: -0.10, eyeLookY: 0.0, blinkTopL: 0.55, blinkTopR: 0.52, blinkBotL: 0.78, blinkBotR: 0.78, squntL: 0.25, squntR: 0.25, browMadL: 0.45, browHappyR: 0.35 },
    mouth: { "Smirk.L": 0.65, Smile: 0.25 },
    hand: { Santai: 0.5 },
    bones: { Chest: [2, -10, 0], Head: [4, -18, -8], "UpperArm.L": [6, 0, 10], "UpperArm.R": [6, 0, -10] },
  },
  {
    id: "cross_arm_grump",
    title: "Marah Cemberut Lipat Tangan",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_1023372715338575103.jpg",
    refLabel: "Pinterest #1023372715338575103 · Marah",
    expr: "alis menukik marah, tatapan menyipit tajam, mulut cemberut",
    gesture: "kedua lengan menyilang tegas di depan dada, badan tegap",
    moment: "saat kesal dan ngambek sambil melipat tangan",
    defaultCamera: "medium",
    face: { eyeLookX: 0.04, eyeLookY: 0.02, blinkTopL: 0.52, blinkTopR: 0.52, blinkBotL: 0.75, blinkBotR: 0.75, squntL: 0.38, squntR: 0.38, browMad: 1.0, browMadL: 1.0, browMadR: 1.0 },
    mouth: { Frown: 0.78, Snarl: 0.25 },
    hand: { Kepal: 0.7 },
    bones: { Chest: [-4, 10, 0], Head: [6, 12, -4], "Ear.L": [12, 0, -12], "Ear.R": [12, 0, 12], "UpperArm.L": [-32, 30, 34], "Forearm.L": [-72, 0, 46], "UpperArm.R": [-32, -30, -34], "Forearm.R": [-72, 0, -46] },
  },
  {
    id: "blank_tiny_tongue",
    title: "Melongo Bingung Lidah Dikit",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_735916395379090658.jpg",
    refLabel: "Pinterest #735916395379090658 · Kaget",
    expr: "mata membelalak polos, mulut sedikit terbuka dengan ujung lidah menjulur",
    gesture: "kedua tangan menggantung lurus di samping badan, berdiri kaku",
    moment: "pas bingung nggak tau mau jawab apa sambil ngejulurin lidah dikit",
    defaultCamera: "medium",
    face: { eyeLookX: 0.0, eyeLookY: 0.01, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 1.0, blinkBotR: 1.0, pupilScale: 0.9 },
    mouth: { "Mouth L": 0.65, "Jaw Open": 0.22 },
    hand: { Santai: 0.8 },
    bones: { Head: [2, 0, 6], "UpperArm.L": [4, 0, 12], "UpperArm.R": [4, 0, -12] },
  },
  {
    id: "paw_on_head_think",
    title: "Mikir Pegang Kepala",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_593771532154529732.jpg",
    refLabel: "Pinterest #593771532154529732 · Tersenyum",
    expr: "mata polos lebar menatap ke atas, senyum tipis berpikir",
    gesture: "satu tangan terangkat menyentuh kening/kepala, tangan lain santai",
    moment: "pas mikir keras sambil nyentuh kepala dan senyum tipis",
    defaultCamera: "medium",
    face: { eyeLookX: 0.04, eyeLookY: 0.05, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.92, blinkBotR: 0.92, browHappyL: 0.55, browSadR: 0.35 },
    mouth: { Smile: 0.45 },
    hand: { Buka: 0.5 },
    bones: { Head: [6, 8, -10], "UpperArm.L": [-54, 18, 86], "Forearm.L": [-84, 0, 28], "UpperArm.R": [8, 0, -14] },
  },
  {
    id: "ecstatic_cheer_paw",
    title: "Heboh Girang Angkat Tangan",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_829506825140399783.jpg",
    refLabel: "Pinterest #829506825140399783 · Kaget / Gembira",
    expr: "mata membelalak berbinar, mulut menganga tertawa gembira",
    gesture: "satu tangan terangkat di samping kepala, tangan lain terentang lebar",
    moment: "pas heboh girang sambil angkat tangan dan mulut terbuka lebar",
    defaultCamera: "medium",
    face: { eyeLookX: 0.03, eyeLookY: 0.04, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.85, blinkBotR: 0.85, sparkle: 0.8, browHappy: 1.0, browHappyL: 1.0, browHappyR: 1.0 },
    mouth: { Laugh: 0.88, "Jaw Open": 0.78, "Mouth A": 0.55 },
    hand: { Buka: 0.9 },
    bones: { Chest: [-8, 6, 6], Head: [-10, 6, -10], "UpperArm.L": [-36, 12, 118], "Forearm.L": [-48, 0, 14], "UpperArm.R": [-18, -10, -82], "Forearm.R": [-14, 0, -16] },
  },
  {
    id: "stiff_tooth_grin",
    title: "Nyengir Kaku Gigi Rapat",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079112812051.jpg",
    refLabel: "Pinterest #781656079112812051 · Kaget",
    expr: "menyeringai kaku gigi atas bawah rapat terlihat, mata membelalak gugup",
    gesture: "bahu terangkat tegang, leher kaku menatap lurus ke depan",
    moment: "pas gugup nyengir kaku waktu disuruh tampil di depan",
    defaultCamera: "closeup",
    face: { eyeLookX: 0.0, eyeLookY: 0.0, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.96, blinkBotR: 0.96, browSad: 0.55, browSadL: 0.55, browSadR: 0.55 },
    mouth: { Grin: 0.95, "Mouth SZ": 0.65, Smile: 0.25 },
    hand: { Kepal: 0.65 },
    bones: { "Shoulder.L": [0, 0, 10], "Shoulder.R": [0, 0, -10], Head: [2, 0, 4], "UpperArm.L": [6, 0, 10], "UpperArm.R": [6, 0, -10] },
  },
  {
    id: "panic_wave_scream",
    title: "Panik Teriak Melambai",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_1012606297478969628.jpg",
    refLabel: "Pinterest #1012606297478969628 · Kaget",
    expr: "mata membelalak panik, mulut menganga teriak lebar",
    gesture: "satu tangan terangkat tinggi melambai panik ke samping, tangan lain turun",
    moment: "saat kaget panik, mulut menganga sambil melambai minta tolong",
    defaultCamera: "full",
    face: { eyeLookX: -0.05, eyeLookY: 0.05, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 1.0, blinkBotR: 1.0, pupilScale: 0.78, browSad: 0.85, browSadL: 0.85, browSadR: 0.85 },
    mouth: { "Jaw Open": 0.96, "Mouth A": 0.72, Frown: 0.35 },
    hand: { Buka: 1.0 },
    bones: { Chest: [-8, -8, 8], Head: [-12, -10, -12], "Ear.L": [10, 0, -12], "Ear.R": [10, 0, 12], "UpperArm.L": [-28, 12, 128], "Forearm.L": [-24, 0, 18], "UpperArm.R": [12, 0, -28] },
  },
  {
    id: "crouch_whimper_cry",
    title: "Merunduk Nangis Kecil",
    category: "Menangis",
    refImage: "/references/bluey-reference/expressions/pins/pin_676454806555637245.jpg",
    refLabel: "Pinterest #676454806555637245 · Sedih / Menangis",
    expr: "menangis kecil, mata membelalak berair menengadah, alis naik sedih",
    gesture: "tubuh merunduk rendah, kaki dan tangan merapat ke lantai",
    moment: "saat sedih nangis kecil sembunyi di bawah bangku, takut dimarahin",
    defaultCamera: "full",
    face: { eyeLookX: 0.0, eyeLookY: 0.05, blinkTopL: 0.92, blinkTopR: 0.92, blinkBotL: 0.70, blinkBotR: 0.70, watery: 1.0, browSad: 1.0, browSadL: 1.0, browSadR: 1.0 },
    mouth: { Frown: 0.7, Quiver: 0.8, "Jaw Open": 0.35 },
    hand: { Buka: 0.3 },
    bones: { Hips: [18, 0, 0], Chest: [26, 0, 0], Head: [-20, 0, -8], "Ear.L": [16, 0, -20], "Ear.R": [16, 0, 20], "UpperArm.L": [-42, 0, 26], "UpperArm.R": [-42, 0, -26] },
  },
  {
    id: "sploot_tongue_daze",
    title: "Tengkurap Pingsan Lidah Keluar",
    category: "Pusing",
    refImage: "/references/bluey-reference/expressions/pins/pin_949133690209948727.jpg",
    refLabel: "Pinterest #949133690209948727 · Pusing / Kaget",
    expr: "mata membelalak sayu, lidah menjulur keluar, wajah miring terkejut lemas",
    gesture: "berbaring tengkurap lemas, kedua tangan menjulur ke depan",
    moment: "pas capek banget, rebahan telungkup di rumput sambil melongo",
    defaultCamera: "full",
    face: { eyeLookX: 0.05, eyeLookY: -0.05, blinkTopL: 0.85, blinkTopR: 0.85, blinkBotL: 0.85, blinkBotR: 0.85, pupilScale: 0.82 },
    mouth: { "Mouth L": 0.85, "Jaw Open": 0.45, "Mouth A": 0.35 },
    hand: { Buka: 0.4 },
    bones: { Hips: [55, 0, 0], Spine: [18, 0, 0], Chest: [12, 0, 0], Head: [-24, 14, -22], "UpperArm.L": [-75, 0, 28], "UpperArm.R": [-75, 0, -28] },
  },
  {
    id: "grumpy_corner_sulk",
    title: "Ngambek Cemberut Merunduk",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_1110348483149794523.jpg",
    refLabel: "Pinterest #1110348483149794523 · Ngambek",
    expr: "muka cemberut sinis, alis turun tajam, mata menyipit kesal",
    gesture: "duduk membungkuk cemberut, kedua tangan dilipat di depan",
    moment: "saat ngambek cemberut di pojok, duduk sambil tangan dilipat",
    defaultCamera: "medium",
    face: { eyeLookX: -0.06, eyeLookY: 0.02, blinkTopL: 0.45, blinkTopR: 0.45, blinkBotL: 0.72, blinkBotR: 0.72, squntL: 0.45, squntR: 0.45, browMad: 1.0, browMadL: 1.0, browMadR: 1.0 },
    mouth: { Frown: 0.85, "Mouth MBP": 0.3 },
    hand: { Kepal: 0.6 },
    bones: { Chest: [22, -10, 0], Head: [12, -14, 10], "Ear.L": [14, 0, -16], "Ear.R": [14, 0, 16], "UpperArm.L": [-38, 22, 32], "Forearm.L": [-68, 0, 42], "UpperArm.R": [-38, -22, -32], "Forearm.R": [-68, 0, -42] },
  },
  {
    id: "anxious_fist_chin",
    title: "Cemas Kepal Tangan di Dagu",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_1005287948087815494.jpg",
    refLabel: "Pinterest #1005287948087815494 · Khawatir / Cemas",
    expr: "mata besar berkaca-kaca cemas, alis naik miring ke dalam, mulut khawatir",
    gesture: "satu tangan terkepal tegang tepat di bawah dagu",
    moment: "saat cemas nunggu jawaban, mata besar sambil tangan di dada",
    defaultCamera: "closeup",
    face: { eyeLookX: -0.03, eyeLookY: 0.03, blinkTopL: 0.96, blinkTopR: 0.96, blinkBotL: 0.78, blinkBotR: 0.78, watery: 0.75, browSad: 0.9, browSadL: 0.9, browSadR: 0.9 },
    mouth: { Frown: 0.52, Quiver: 0.45 },
    hand: { Kepal: 0.8 },
    bones: { Chest: [8, 6, 0], Head: [6, 8, -8], "UpperArm.L": [-48, 24, 34], "Forearm.L": [-86, 0, 26], "UpperArm.R": [4, 0, -14] },
  },
  {
    id: "closed_cheeky_clasp",
    title: "Merem Senyum Imut Menggenggam",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_314900198971033099.jpg",
    refLabel: "Pinterest #314900198971033099 · Tersenyum",
    expr: "tersenyum lebar manis, mata terpejam bahagia melengkung",
    gesture: "kedua tangan saling menggenggam manis di depan dada",
    moment: "saat pura-pura imut dan memelas, mata merem sambil tangan terangkat",
    defaultCamera: "medium",
    face: { eyeLookX: 0.0, eyeLookY: 0.0, eyesClosed: true, blinkTopL: 0.0, blinkTopR: 0.0, blinkBotL: 0.45, blinkBotR: 0.45, squntL: 0.85, squntR: 0.85, browHappy: 0.85, browHappyL: 0.85, browHappyR: 0.85 },
    mouth: { Smile: 0.92, Laugh: 0.45 },
    hand: { Genggam: 0.75 },
    bones: { Chest: [6, 0, 4], Head: [8, 6, -12], "UpperArm.L": [-44, 22, 28], "Forearm.L": [-74, 0, 42], "UpperArm.R": [-44, -22, -28], "Forearm.R": [-74, 0, -42] },
  },
  {
    id: "crouch_quad_fright",
    title: "Merunduk Empat Kaki Ketakutan",
    category: "Takut",
    refImage: "/references/bluey-reference/expressions/pins/pin_588282770117702811.jpg",
    refLabel: "Pinterest #588282770117702811 · Takut",
    expr: "mata membelalak ketakutan, pupil mengecil, mulut menganga ngeri",
    gesture: "merunduk empat kaki menapak tegang di lantai, ekor mengempis",
    moment: "pas kaget lihat sesuatu, mulut menganga sambil merunduk di lantai",
    defaultCamera: "full",
    face: { eyeLookX: 0.04, eyeLookY: 0.04, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 1.0, blinkBotR: 1.0, pupilScale: 0.68, browSad: 0.95, browSadL: 0.95, browSadR: 0.95 },
    mouth: { "Jaw Open": 0.78, "Mouth O": 0.5, Frown: 0.6 },
    hand: { Buka: 0.8 },
    bones: { Hips: [24, 0, 0], Spine: [18, 0, 0], Chest: [22, 0, 0], Head: [-26, 6, 4], "Ear.L": [14, 0, -18], "Ear.R": [14, 0, 18], "UpperArm.L": [-56, 0, 18], "UpperArm.R": [-56, 0, -18] },
  },
  {
    id: "deadpan_sit_bored",
    title: "Duduk Datar Setengah Merem Bosan",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079104786365.jpg",
    refLabel: "Pinterest #781656079104786365 · Bosan",
    expr: "mata setengah terpejam bosan sinis, mulut datar lurus",
    gesture: "duduk tegak malas tanpa gerak, kedua tangan diam di samping",
    moment: "pas disuruh nunggu lama tapi malas banget bergerak",
    defaultCamera: "medium",
    face: { eyeLookX: 0.0, eyeLookY: -0.02, blinkTopL: 0.42, blinkTopR: 0.42, blinkBotL: 0.9, blinkBotR: 0.9 },
    mouth: { "Mouth MBP": 0.55 },
    hand: { Santai: 0.9 },
    bones: { Chest: [6, 0, 0], Head: [6, 0, 0], "UpperArm.L": [8, 0, 8], "UpperArm.R": [8, 0, -8] },
  },
  {
    id: "puzzled_glance_sit",
    title: "Bingung Melirik Ditanya Mendadak",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_1112107701720564525.jpg",
    refLabel: "Pinterest #1112107701720564525 · Bingung / Kaget",
    expr: "mata membelalak melirik ke samping bingung, alis satu agak terangkat",
    gesture: "duduk diam dengan bahu sedikit membungkuk",
    moment: "saat kaget ditanya mendadak, mata melirik-lirik bingung",
    defaultCamera: "medium",
    face: { eyeLookX: -0.09, eyeLookY: 0.02, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.92, blinkBotR: 0.92, browSadL: 0.45, browHappyR: 0.35 },
    mouth: { "Mouth MBP": 0.4, Frown: 0.15 },
    hand: { Santai: 0.7 },
    bones: { Chest: [8, -8, 0], Head: [4, -14, 10], "UpperArm.L": [-18, 10, 14], "UpperArm.R": [-18, -10, -14] },
  },
  {
    id: "bingo_cool_smug",
    title: "Cuek Nyengir Tipis Santai",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/pins/pin_1077345542104616247.jpg",
    refLabel: "Pinterest #1077345542104616247 · Tersenyum / Smug",
    expr: "mata setengah terpejam santai, senyum tipis sok keren",
    gesture: "berdiri tegak santai dengan tangan menggantung di samping",
    moment: "pas diam-diam senang sambil pasang muka cuek nyengir tipis",
    defaultCamera: "medium",
    face: { eyeLookX: 0.05, eyeLookY: 0.0, blinkTopL: 0.48, blinkTopR: 0.48, blinkBotL: 0.8, blinkBotR: 0.8, squntL: 0.25, squntR: 0.25, browHappyL: 0.3 },
    mouth: { Smile: 0.55, "Smirk.R": 0.45 },
    hand: { Santai: 0.8 },
    bones: { Chest: [-4, 10, 0], Head: [-4, 12, -6], "UpperArm.L": [6, 0, 12], "UpperArm.R": [6, 0, -12] },
  },
  {
    id: "excited_bounce_fists",
    title: "Deg-degan Semangat Kepal di Dada",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1038501995343428158.jpg",
    refLabel: "Pinterest #1038501995343428158 · Gembira / Kaget",
    expr: "mata membelalak berbinar penuh harap, senyum antusias",
    gesture: "kedua tangan mengepal rapat di depan dada, lutut terangkat girang",
    moment: "saat deg-degan nunggu hasil, tangan mengepal dan mata melotot",
    defaultCamera: "full",
    face: { eyeLookX: 0.05, eyeLookY: 0.04, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.9, blinkBotR: 0.9, sparkle: 0.85, browHappy: 0.85, browHappyL: 0.85, browHappyR: 0.85 },
    mouth: { Smile: 0.72, "Mouth I": 0.35 },
    hand: { Kepal: 0.9 },
    bones: { Chest: [6, 8, -4], Head: [6, 10, 8], "UpperArm.L": [-36, 20, 26], "Forearm.L": [-72, 0, 38], "UpperArm.R": [-36, -20, -26], "Forearm.R": [-72, 0, -38], "Thigh.L": [-28, 0, 0], "Shin.L": [46, 0, 0] },
  },
  {
    id: "door_peek_suspicious",
    title: "Mengintip Curiga dari Samping",
    category: "Bosan",
    refImage: "/references/bluey-reference/expressions/pins/pin_938085797357569998.jpg",
    refLabel: "Pinterest #938085797357569998 · Curiga",
    expr: "mata setengah terpejam menyipit, tatapan curiga mengintip, mulut datar",
    gesture: "kepala menyembul miring mengintip dari balik tepi/pintu",
    moment: "pas ketahuan lirik-lirik curiga sambil nahan omongan di pintu",
    defaultCamera: "closeup",
    face: { eyeLookX: 0.11, eyeLookY: 0.0, blinkTopL: 0.44, blinkTopR: 0.44, blinkBotL: 0.78, blinkBotR: 0.78, squntL: 0.35, squntR: 0.35, browMad: 0.35, browMadL: 0.35, browMadR: 0.35 },
    mouth: { "Mouth MBP": 0.4, Frown: 0.25 },
    hand: { Santai: 0.5 },
    bones: { Chest: [4, -18, 10], Head: [4, -22, 16] },
  },
  {
    id: "airplane_soar_joy",
    title: "Terbang Pesawat Tangan Terentang",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_323414817013993056.jpg",
    refLabel: "Pinterest #323414817013993056 · Gembira",
    expr: "mata membelalak ceria, mulut terbuka tertawa lebar penuh semangat",
    gesture: "kedua lengan terentang lebar ke samping seperti sayap pesawat, badan condong ke depan",
    moment: "pas main terbang-terbangan pakai roket, tangan direntangkan girang",
    defaultCamera: "full",
    face: { eyeLookX: 0.0, eyeLookY: 0.04, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.88, blinkBotR: 0.88, sparkle: 0.9, browHappy: 1.0, browHappyL: 1.0, browHappyR: 1.0 },
    mouth: { Laugh: 0.92, "Jaw Open": 0.72, "Mouth A": 0.5 },
    hand: { Buka: 1.0 },
    bones: { Chest: [20, 0, -8], Head: [-16, 0, 10], "UpperArm.L": [-12, -16, 86], "UpperArm.R": [-12, 16, -86], "Tail.01": [-24, 0, 0] },
  },
  {
    id: "awkward_wave_grin",
    title: "Melambai Kikuk Nyengir Lebar",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_1133499799993887914.jpg",
    refLabel: "Pinterest #1133499799993887914 · Kikuk",
    expr: "mata melirik canggung, cengiran lebar penuh gigi gugup",
    gesture: "satu tangan terangkat melambai kikuk di depan dada",
    moment: "pas nyengir kikuk sambil melambai, ketahuan lagi nyari alasan",
    defaultCamera: "medium",
    face: { eyeLookX: -0.07, eyeLookY: 0.02, blinkTopL: 0.92, blinkTopR: 0.92, blinkBotL: 0.75, blinkBotR: 0.75, browSad: 0.55, browSadL: 0.55, browSadR: 0.55 },
    mouth: { Grin: 0.9, Smile: 0.4, "Mouth SZ": 0.45 },
    hand: { Buka: 0.85 },
    bones: { Chest: [4, -10, 4], Head: [6, -12, 10], "UpperArm.L": [-42, 16, 56], "Forearm.L": [-56, 0, 22], "UpperArm.R": [6, 0, -14] },
  },
  {
    id: "jump_cheer_star",
    title: "Lompat Bintang Girang Bersorak",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1087549010078446912.jpg",
    refLabel: "Pinterest #1087549010078446912 · Gembira / Kaget",
    expr: "mata membelalak bersemangat, mulut terbuka bulat bersorak gembira",
    gesture: "melompat membentuk huruf X dengan kedua tangan dan kaki terentang lebar",
    moment: "saat loncat-loncat girang pakai rok balet, tangan terangkat tinggi",
    defaultCamera: "full",
    face: { eyeLookX: 0.0, eyeLookY: 0.03, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.95, blinkBotR: 0.95, sparkle: 0.9, browHappy: 1.0, browHappyL: 1.0, browHappyR: 1.0 },
    mouth: { "Jaw Open": 0.85, Laugh: 0.65, "Mouth O": 0.45 },
    hand: { Buka: 1.0 },
    bones: { Chest: [-8, 0, 0], Head: [-8, 0, -8], "UpperArm.L": [-20, 0, 128], "UpperArm.R": [-20, 0, -128], "Thigh.L": [-18, 0, 26], "Thigh.R": [-18, 0, -26] },
  },
  {
    id: "head_tilt_chatter",
    title: "Miring Kepala Heboh Cerita",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_925560160921699155.jpg",
    refLabel: "Pinterest #925560160921699155 · Heboh",
    expr: "mata membelalak berbinar, mulut menganga lebar heboh bercerita",
    gesture: "kepala miring ke samping penuh ekspresi, satu tangan menekuk di depan perut",
    moment: "pas heboh cerita sambil melirik, mulut menganga lebar",
    defaultCamera: "medium",
    face: { eyeLookX: 0.06, eyeLookY: 0.03, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.9, blinkBotR: 0.9, browHappy: 0.75, browHappyL: 0.75, browHappyR: 0.75 },
    mouth: { "Jaw Open": 0.9, "Mouth A": 0.75, Laugh: 0.45 },
    hand: { Buka: 0.65 },
    bones: { Chest: [6, 12, -8], Head: [4, 14, -20], "UpperArm.L": [-32, 16, 26], "Forearm.L": [-56, 0, 32], "UpperArm.R": [-14, 0, -22] },
  },
  {
    id: "surprise_delight_open",
    title: "Terkejut Senang Tangan Terbuka",
    category: "Gembira",
    refImage: "/references/bluey-reference/expressions/pins/pin_1103030133809934649.jpg",
    refLabel: "Pinterest #1103030133809934649 · Kejutan Gembira",
    expr: "mata membelalak berbinar, cengiran lebar gigi penuh penuh kejutan bahagia",
    gesture: "kedua tangan terentang terbuka lebar ke samping atas menyambut kejutan",
    moment: "pas kegirangan dapat kejutan, tangan terbuka lebar sambil nyengir",
    defaultCamera: "medium",
    face: { eyeLookX: 0.0, eyeLookY: 0.04, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.88, blinkBotR: 0.88, sparkle: 1.0, browHappy: 1.0, browHappyL: 1.0, browHappyR: 1.0 },
    mouth: { Laugh: 0.85, Grin: 0.7, "Jaw Open": 0.5 },
    hand: { Buka: 1.0 },
    bones: { Chest: [-8, 0, 0], Head: [-8, 4, -8], "UpperArm.L": [-28, 12, 108], "UpperArm.R": [-28, -12, -108] },
  },
  {
    id: "stubborn_block_spread",
    title: "Ngotot Hadang Pintu Cemberut",
    category: "Marah",
    refImage: "/references/bluey-reference/expressions/pins/pin_889249888946121565.jpg",
    refLabel: "Pinterest #889249888946121565 · Ngotot / Marah",
    expr: "alis mengerut tajam, mata menyipit mencibir, bibir cemberut keras kepala",
    gesture: "kedua tangan terentang lurus ke samping menghalangi jalan",
    moment: "pas ngehalangin pintu, cemberut sambil tangan direntangkan",
    defaultCamera: "full",
    face: { eyeLookX: 0.0, eyeLookY: 0.0, blinkTopL: 0.58, blinkTopR: 0.58, blinkBotL: 0.75, blinkBotR: 0.75, squntL: 0.35, squntR: 0.35, browMad: 1.0, browMadL: 1.0, browMadR: 1.0 },
    mouth: { Frown: 0.88, Snarl: 0.35 },
    hand: { Buka: 0.9 },
    bones: { Chest: [-4, 0, 0], Head: [6, 0, 0], "UpperArm.L": [-6, 0, 88], "UpperArm.R": [-6, 0, -88] },
  },
  {
    id: "cheeky_blep_glance",
    title: "Melet Iseng Lirik Samping",
    category: "Menyeringai",
    refImage: "/references/bluey-reference/expressions/pins/pin_922182461218755954.jpg",
    refLabel: "Pinterest #922182461218755954 · Iseng",
    expr: "mata membelalak melirik iseng, lidah menjulur keluar mengejek",
    gesture: "satu tangan menekuk nakal di depan badan",
    moment: "pas iseng julurin lidah ke temen sambil melirik kaget",
    defaultCamera: "medium",
    face: { eyeLookX: -0.09, eyeLookY: 0.03, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.95, blinkBotR: 0.95, browHappyL: 0.5, browMadR: 0.3 },
    mouth: { "Mouth L": 0.95, "Jaw Open": 0.48, "Mouth A": 0.3 },
    hand: { Kepal: 0.5 },
    bones: { Chest: [6, -10, 6], Head: [4, -14, 12], "UpperArm.L": [-30, 14, 24], "Forearm.L": [-56, 0, 26], "UpperArm.R": [6, 0, -14] },
  },
  {
    id: "playful_stomp_grin",
    title: "Langkah Jahil Lihat ke Bawah",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_1099863540288797071.jpg",
    refLabel: "Pinterest #1099863540288797071 · Tersenyum Jahil",
    expr: "mata melirik ke bawah, senyum tipis jahil senang",
    gesture: "satu kaki terangkat siap menginjak genangan air, tangan santai di depan",
    moment: "pas sengaja nginjek genangan air sambil nyengir senang",
    defaultCamera: "full",
    face: { eyeLookX: 0.04, eyeLookY: -0.06, blinkTopL: 0.95, blinkTopR: 0.95, blinkBotL: 0.8, blinkBotR: 0.8, browHappy: 0.65, browHappyL: 0.65, browHappyR: 0.65 },
    mouth: { Smile: 0.72, "Smirk.R": 0.3 },
    hand: { Buka: 0.4 },
    bones: { Chest: [12, 8, 0], Head: [18, 8, -8], "UpperArm.L": [-18, 0, 16], "UpperArm.R": [-18, 0, -16], "Thigh.L": [-36, 0, 0], "Shin.L": [44, 0, 0] },
  },
  {
    id: "innocent_coy_clasp",
    title: "Sok Polos Lirik Sayu",
    category: "Tersenyum",
    refImage: "/references/bluey-reference/expressions/pins/pin_655977501997239783.jpg",
    refLabel: "Pinterest #655977501997239783 · Sok Polos",
    expr: "mata melirik sayu ke samping, senyum tipis sok polos",
    gesture: "kedua tangan saling memegang sopan di depan dada, kepala miring manis",
    moment: "pas sok imut nyengir sambil sembunyiin sesuatu di belakang badan",
    defaultCamera: "medium",
    face: { eyeLookX: 0.08, eyeLookY: 0.03, blinkTopL: 0.85, blinkTopR: 0.85, blinkBotL: 0.78, blinkBotR: 0.78, squntL: 0.25, squntR: 0.25, browSad: 0.35, browHappy: 0.45 },
    mouth: { Smile: 0.65, "Smirk.L": 0.25 },
    hand: { Genggam: 0.6 },
    bones: { Chest: [4, 6, -4], Head: [6, 10, 12], "UpperArm.L": [-32, 20, 22], "Forearm.L": [-56, 0, 34], "UpperArm.R": [-32, -20, -22], "Forearm.R": [-56, 0, -34] },
  },
  {
    id: "suspicious_ear_scratch",
    title: "Lirik Curiga Garuk Telinga",
    category: "Smug / Cheeky",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079110640029.jpg",
    refLabel: "Pinterest #781656079110640029 · Curiga",
    expr: "mata melirik tajam ke samping, senyum kecil miring curiga",
    gesture: "satu tangan terangkat di samping kepala sambil mengamati diam-diam",
    moment: "saat ngelirik curiga sambil nyengir pas liat temennya nyolong camilan",
    defaultCamera: "medium",
    face: { eyeLookX: -0.10, eyeLookY: 0.0, blinkTopL: 0.78, blinkTopR: 0.78, blinkBotL: 0.8, blinkBotR: 0.8, browMadL: 0.35, browHappyR: 0.35 },
    mouth: { "Smirk.L": 0.55, Smile: 0.3 },
    hand: { Buka: 0.45 },
    bones: { Head: [4, -10, -8], "UpperArm.L": [-46, 14, 72], "Forearm.L": [-74, 0, 24], "UpperArm.R": [6, 0, -12] },
  },
  {
    id: "startled_side_gasp",
    title: "Terkesip Melotot Samping",
    category: "Mulut menganga",
    refImage: "/references/bluey-reference/expressions/pins/pin_900790362952322158.jpg",
    refLabel: "Pinterest #900790362952322158 · Terkesip",
    expr: "mulut menganga kaget, mata melotot menoleh cepat ke samping",
    gesture: "kedua tangan terbuka terkejut ke samping badan",
    moment: "saat kaget mulut menganga pas tiba-tiba ada yang ngagetin",
    defaultCamera: "medium",
    face: { eyeLookX: 0.09, eyeLookY: 0.02, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 1.0, blinkBotR: 1.0, pupilScale: 0.82, browSad: 0.45, browSadL: 0.45, browSadR: 0.45 },
    mouth: { "Jaw Open": 0.82, "Mouth O": 0.6 },
    hand: { Buka: 0.9 },
    bones: { Chest: [-6, 12, 0], Head: [-6, 18, -6], "UpperArm.L": [-18, 0, 44], "UpperArm.R": [-18, 0, -44] },
  },
  {
    id: "tense_waiting_worry",
    title: "Tegang Nunggu Giliran",
    category: "Khawatir",
    refImage: "/references/bluey-reference/expressions/pins/pin_780459810441673740.jpg",
    refLabel: "Pinterest #780459810441673740 · Khawatir",
    expr: "alis terangkat cemas, mata lebar tegang, mulut datar cemberut tipis",
    gesture: "duduk kaku menatap lurus dengan perasaan cemas menunggu",
    moment: "saat khawatir alis naik pas nunggu giliran dipanggil",
    defaultCamera: "closeup",
    face: { eyeLookX: 0.02, eyeLookY: 0.03, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.85, blinkBotR: 0.85, browSad: 0.9, browSadL: 0.9, browSadR: 0.9 },
    mouth: { Frown: 0.45, "Mouth MBP": 0.35 },
    hand: { Kepal: 0.5 },
    bones: { Chest: [6, 0, 0], Head: [4, 4, -6], "UpperArm.L": [-20, 12, 16], "UpperArm.R": [-20, -12, -16] },
  },
  {
    id: "upward_joy_awe",
    title: "Melongo Takjub Menengadah",
    category: "Kaget",
    refImage: "/references/bluey-reference/expressions/pins/pin_781656079112812049.jpg",
    refLabel: "Pinterest #781656079112812049 · Takjub",
    expr: "mulut menganga lebar takjub, mata membelalak bahagia menatap ke atas",
    gesture: "kepala menengadah tinggi ke langit, satu tangan terangkat antusias",
    moment: "saat melongo kaget seneng pas liat hujan turun deras",
    defaultCamera: "medium",
    face: { eyeLookX: 0.0, eyeLookY: 0.08, blinkTopL: 1.0, blinkTopR: 1.0, blinkBotL: 0.92, blinkBotR: 0.92, sparkle: 0.9, browHappy: 0.9, browHappyL: 0.9, browHappyR: 0.9 },
    mouth: { "Jaw Open": 0.88, "Mouth O": 0.55, Laugh: 0.45 },
    hand: { Buka: 0.85 },
    bones: { Chest: [-10, 0, 0], Head: [-22, 6, -8], "UpperArm.L": [-26, 10, 68], "Forearm.L": [-42, 0, 18], "UpperArm.R": [4, 0, -18] },
  },
  {
    id: "cozy_sphinx_chill",
    title: "Rebahan Santai Merem Melek",
    category: "Mengantuk",
    refImage: "/references/bluey-reference/expressions/pins/pin_995084480183135364.jpg",
    refLabel: "Pinterest #995084480183135364 · Mengantuk / Santai",
    expr: "mata sayu setengah terpejam rileks, senyum malas damai",
    gesture: "berbaring tengkurap santai dengan kedua lengan terlipat di bawah dada",
    moment: "saat rebahan santai merem melek sambil senyum pas denger lagu",
    defaultCamera: "full",
    face: { eyeLookX: 0.0, eyeLookY: -0.04, blinkTopL: 0.35, blinkTopR: 0.35, blinkBotL: 0.72, blinkBotR: 0.72, squntL: 0.3, squntR: 0.3, browHappy: 0.35 },
    mouth: { Smile: 0.52 },
    hand: { Santai: 0.9 },
    bones: { Hips: [50, 0, 0], Spine: [16, 0, 0], Chest: [12, 0, 0], Head: [-16, 6, 8], "UpperArm.L": [-48, 18, 22], "Forearm.L": [-72, 0, 36], "UpperArm.R": [-48, -18, -22], "Forearm.R": [-72, 0, -36] },
  },
]);

function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function getBlueyPopoSample(id) {
  return BLUEY_POPO_SAMPLES.find((s) => s.id === id) || BLUEY_POPO_SAMPLES[0];
}

export function evaluateBlueyPopoSample(id, intensity01 = 1) {
  const sample = getBlueyPopoSample(id);
  const t = clamp01(intensity01);

  const face = {};
  for (const [key, baseVal] of Object.entries(BLUEY_POPO_NEUTRAL.face)) {
    const targetVal = Object.prototype.hasOwnProperty.call(sample.face, key)
      ? sample.face[key]
      : baseVal;
    face[key] = lerp(baseVal, targetVal, t);
  }

  const mouth = {};
  for (const [key, baseVal] of Object.entries(BLUEY_POPO_NEUTRAL.mouth)) {
    const targetVal = Object.prototype.hasOwnProperty.call(sample.mouth, key)
      ? sample.mouth[key]
      : 0;
    mouth[key] = lerp(baseVal, targetVal, t);
  }

  const hand = {};
  for (const [key, baseVal] of Object.entries(BLUEY_POPO_NEUTRAL.hand)) {
    const targetVal = Object.prototype.hasOwnProperty.call(sample.hand, key)
      ? sample.hand[key]
      : 0;
    hand[key] = lerp(baseVal, targetVal, t);
  }

  const bones = {};
  for (const [boneName, rot] of Object.entries(sample.bones || {})) {
    bones[boneName] = [
      lerp(0, rot[0] || 0, t),
      lerp(0, rot[1] || 0, t),
      lerp(0, rot[2] || 0, t),
    ];
  }

  return {
    sample,
    intensity: t,
    face,
    mouth,
    hand,
    bones,
  };
}

function smoothstep01(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function easeOutBackSoft(t) {
  const x = clamp01(t);
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Asymmetric 2D animation transition envelope:
 * - Fast snappy ease-out-back attack (0.06 -> 0.22)
 * - Long expressive peak hold (0.22 -> 0.78, 56% of cycle)
 * - Crisp return to neutral (0.78 -> 0.94)
 */
export function sampleBlueyPopoTransitionEnvelope(phase01) {
  const p = ((Number(phase01) % 1) + 1) % 1;
  if (p < 0.06) {
    return { raw: 0, clamped: 0, phase: "rest", holdAmount: 0 };
  }
  if (p < 0.22) {
    const raw = easeOutBackSoft((p - 0.06) / 0.16);
    const holdAmount = clamp01((raw - 0.85) / 0.15);
    return { raw, clamped: clamp01(raw), phase: "attack", holdAmount };
  }
  if (p < 0.78) {
    return { raw: 1, clamped: 1, phase: "hold", holdAmount: 1 };
  }
  if (p < 0.94) {
    const v = 1 - smoothstep01((p - 0.78) / 0.16);
    const holdAmount = clamp01((v - 0.82) / 0.18);
    return { raw: v, clamped: v, phase: "release", holdAmount };
  }
  return { raw: 0, clamped: 0, phase: "rest", holdAmount: 0 };
}

const FEEL_PROFILES = {
  please_face: { mode: "quiver", amp: 1.0, freq: 16.5 },
  crying_tears: { mode: "quiver", amp: 1.25, freq: 15.0 },
  sad_slump: { mode: "quiver", amp: 0.65, freq: 10.5 },
  fear_clenched: { mode: "quiver", amp: 1.35, freq: 19.0 },
  panicked_shock: { mode: "quiver", amp: 1.30, freq: 18.0 },
  nervous_grin: { mode: "quiver", amp: 0.95, freq: 17.0 },
  angry_crossed: { mode: "quiver", amp: 0.85, freq: 15.5 },
  laugh_belly: { mode: "laugh_bounce", amp: 1.25, freq: 8.8 },
  excited_cheer: { mode: "laugh_bounce", amp: 1.15, freq: 9.5 },
  dizzy_dazed: { mode: "dizzy_sway", amp: 1.20, freq: 3.8 },
};

function addBoneDelta(bones, name, dx, dy, dz) {
  const cur = bones[name] || [0, 0, 0];
  bones[name] = [cur[0] + dx, cur[1] + dy, cur[2] + dz];
}

export function evaluateBlueyPopoTransition(id, phase01, timeSec = 0, options = {}) {
  const env = sampleBlueyPopoTransitionEnvelope(phase01);
  const res = evaluateBlueyPopoSample(id, env.clamped);
  const withFeel = Boolean(options.feel);
  if (!withFeel || env.holdAmount <= 0.01) {
    return { ...res, envelope: env };
  }

  const profile = FEEL_PROFILES[res.sample.id] || { mode: "alive_settle", amp: 0.70, freq: 7.5 };
  const h = env.holdAmount;
  const amp = profile.amp * h;
  const t = Number(timeSec) || 0;
  const w1 = Math.sin(t * Math.PI * 2 * (profile.freq * 0.5));
  const w2 = Math.sin(t * Math.PI * 2 * (profile.freq * 0.83) + 1.3);
  const w3 = Math.cos(t * Math.PI * 2 * (profile.freq * 0.37) + 2.4);

  if (profile.mode === "quiver") {
    addBoneDelta(res.bones, "Head", w2 * 1.1 * amp, w1 * 1.4 * amp, w3 * 1.6 * amp);
    addBoneDelta(res.bones, "Chest", w3 * 0.65 * amp, 0, w1 * 0.75 * amp);
    addBoneDelta(res.bones, "Ear.L", w1 * 2.2 * amp, 0, w2 * 2.6 * amp);
    addBoneDelta(res.bones, "Ear.R", w1 * 2.2 * amp, 0, -w2 * 2.6 * amp);
    addBoneDelta(res.bones, "UpperArm.L", w2 * 1.8 * amp, 0, w1 * 2.0 * amp);
    addBoneDelta(res.bones, "UpperArm.R", w2 * 1.8 * amp, 0, -w1 * 2.0 * amp);
    addBoneDelta(res.bones, "Forearm.L", w1 * 2.4 * amp, 0, w3 * 1.8 * amp);
    addBoneDelta(res.bones, "Forearm.R", w1 * 2.4 * amp, 0, -w3 * 1.8 * amp);

    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + w1 * 0.012 * amp));
    res.face.eyeLookY = Math.max(-0.22, Math.min(0.22, res.face.eyeLookY + w2 * 0.010 * amp));
    res.face.pupilScale = Math.max(0.50, Math.min(1.70, res.face.pupilScale + w3 * 0.025 * amp));
    if (res.mouth.Quiver > 0.05 || res.mouth.Frown > 0.2) {
      res.mouth.Quiver = Math.max(0, Math.min(1, res.mouth.Quiver + Math.abs(w1) * 0.16 * amp));
    }
  } else if (profile.mode === "laugh_bounce") {
    const bounce = Math.abs(Math.sin(t * Math.PI * profile.freq));
    const headBob = Math.sin(t * Math.PI * 2 * (profile.freq * 0.5));
    addBoneDelta(res.bones, "Chest", -bounce * 3.4 * amp, 0, headBob * 1.5 * amp);
    addBoneDelta(res.bones, "Head", -bounce * 4.2 * amp, headBob * 2.2 * amp, w3 * 1.8 * amp);
    addBoneDelta(res.bones, "UpperArm.L", bounce * 3.2 * amp, 0, -bounce * 3.6 * amp);
    addBoneDelta(res.bones, "UpperArm.R", bounce * 3.2 * amp, 0, bounce * 3.6 * amp);
    addBoneDelta(res.bones, "Ear.L", -bounce * 3.0 * amp, 0, -headBob * 2.5 * amp);
    addBoneDelta(res.bones, "Ear.R", -bounce * 3.0 * amp, 0, headBob * 2.5 * amp);
    res.mouth["Jaw Open"] = Math.max(0, Math.min(1, res.mouth["Jaw Open"] + (bounce - 0.5) * 0.18 * amp));
    res.mouth.Laugh = Math.max(0, Math.min(1, res.mouth.Laugh + (bounce - 0.4) * 0.14 * amp));
  } else if (profile.mode === "dizzy_sway") {
    const sw1 = Math.sin(t * Math.PI * 2 * 1.9);
    const sw2 = Math.cos(t * Math.PI * 2 * 2.6);
    addBoneDelta(res.bones, "Spine", sw2 * 2.2 * amp, 0, sw1 * 3.2 * amp);
    addBoneDelta(res.bones, "Chest", sw2 * 2.6 * amp, sw1 * 3.0 * amp, sw1 * 3.8 * amp);
    addBoneDelta(res.bones, "Head", sw2 * 3.4 * amp, sw1 * 4.5 * amp, sw2 * 5.2 * amp);
    addBoneDelta(res.bones, "UpperArm.L", sw1 * 4.0 * amp, 0, sw2 * 5.5 * amp);
    addBoneDelta(res.bones, "UpperArm.R", -sw1 * 4.0 * amp, 0, sw2 * 5.5 * amp);
    res.face.eyeLookX = Math.max(-0.34, Math.min(0.34, res.face.eyeLookX + sw1 * 0.06 * amp));
    res.face.eyeLookY = Math.max(-0.20, Math.min(0.20, res.face.eyeLookY + sw2 * 0.05 * amp));
  } else {
    const breath = Math.sin(t * Math.PI * 2 * 1.6);
    const micro = Math.sin(t * Math.PI * 2 * 6.5);
    addBoneDelta(res.bones, "Chest", breath * 1.4 * amp, 0, micro * 0.5 * amp);
    addBoneDelta(res.bones, "Head", breath * 1.6 * amp, w3 * 1.3 * amp, micro * 0.9 * amp);
    addBoneDelta(res.bones, "Ear.L", w2 * 2.0 * amp, 0, micro * 1.4 * amp);
    addBoneDelta(res.bones, "Ear.R", -w2 * 1.4 * amp, 0, -micro * 1.4 * amp);
    addBoneDelta(res.bones, "UpperArm.L", breath * 1.4 * amp, 0, micro * 1.0 * amp);
    addBoneDelta(res.bones, "UpperArm.R", breath * 1.4 * amp, 0, -micro * 1.0 * amp);
    res.face.eyeLookX = Math.max(-0.34, Math.min(0.34, res.face.eyeLookX + w3 * 0.015 * amp));
  }

  return { ...res, envelope: env };
}

const SCENE_ACTING_SPECS = {
  please_face: { tail: "shy_sway", mode: "sparkle_wonder", speed: 1.0 },
  smug_sly: { tail: "angry_flick", mode: "smug_banter", speed: 0.9 },
  cynical_bored: { tail: "angry_flick", mode: "bored_huff", speed: 0.85 },
  nervous_grin: { tail: "angry_flick", mode: "nervous_dart", speed: 1.15 },
  panicked_shock: { tail: "tuck_alert", mode: "startle_panic", speed: 1.2 },
  angry_crossed: { tail: "angry_flick", mode: "angry_huff", speed: 1.0 },
  laugh_belly: { tail: "fast_wag", mode: "laugh_chuckle", speed: 1.15 },
  excited_cheer: { tail: "fast_wag", mode: "laugh_chuckle", speed: 1.2 },
  crying_tears: { tail: "droop_sigh", mode: "cry_sob", speed: 0.95 },
  sad_slump: { tail: "droop_sigh", mode: "cry_sob", speed: 0.85 },
  fear_clenched: { tail: "tuck_alert", mode: "startle_panic", speed: 1.15 },
  bored_chinrest: { tail: "droop_sigh", mode: "bored_huff", speed: 0.8 },
  hush_secret: { tail: "shy_sway", mode: "hush_whisper", speed: 1.0 },
  shy_apology: { tail: "shy_sway", mode: "shy_fidget", speed: 0.95 },
  dizzy_dazed: { tail: "tuck_alert", mode: "dizzy_orbit", speed: 1.0 },
  proud_crossed: { tail: "happy_wag", mode: "proud_puff", speed: 0.95 },
  facepalm_cringe: { tail: "angry_flick", mode: "bored_huff", speed: 0.95 },
  hide_eyes: { tail: "tuck_alert", mode: "cry_sob", speed: 0.9 },
  cheeks_hopeful: { tail: "fast_wag", mode: "sparkle_wonder", speed: 1.05 },
  wave_hello: { tail: "happy_wag", mode: "wave_chat", speed: 1.05 },
  shrug_awkward: { tail: "shy_sway", mode: "shrug_fidget", speed: 1.0 },
  innocent_smile: { tail: "happy_wag", mode: "sparkle_wonder", speed: 0.9 },
  sleepy_dreamy: { tail: "droop_sigh", mode: "sleep_breathe", speed: 0.75 },
  panicked_hands_up: { tail: "tuck_alert", mode: "startle_panic", speed: 1.2 },
  yawn_exhausted: { tail: "droop_sigh", mode: "yawn_stretch", speed: 0.9 },
  accuse_point: { tail: "angry_flick", mode: "point_jab", speed: 1.05 },
  thinking_chin: { tail: "shy_sway", mode: "chin_think", speed: 0.85 },
  splash_flinch: { tail: "tuck_alert", mode: "startle_panic", speed: 1.2 },
  hold_tears: { tail: "droop_sigh", mode: "cry_sob", speed: 0.9 },
  peek_grin: { tail: "shy_sway", mode: "peek_bob", speed: 1.0 },
  cringe_teeth: { tail: "tuck_alert", mode: "startle_panic", speed: 1.0 },
  snore_asleep: { tail: "droop_sigh", mode: "snore_breathe", speed: 0.75 },
  starstruck_awe: { tail: "fast_wag", mode: "sparkle_wonder", speed: 1.0 },
  peek_surprise_grin: { tail: "happy_wag", mode: "peek_surprise", speed: 1.0 },
  pinch_nose_tease: { tail: "shy_sway", mode: "tease_balance", speed: 1.05 },
  jump_open_arms: { tail: "fast_wag", mode: "jump_leap", speed: 1.1 },
  beg_palms_grin: { tail: "happy_wag", mode: "beg_bounce", speed: 1.1 },
  sneak_salute: { tail: "happy_wag", mode: "salute_wink", speed: 1.0 },
  clueless_caught: { tail: "tuck_alert", mode: "startle_panic", speed: 0.95 },
  poker_deadpan: { tail: "droop_sigh", mode: "deadpan_stare", speed: 0.85 },
  awkward_wink_grin: { tail: "shy_sway", mode: "wink_nervous", speed: 1.0 },
  splat_exhausted: { tail: "droop_sigh", mode: "splat_breathe", speed: 0.7 },
  reluctant_slump: { tail: "droop_sigh", mode: "tired_slump", speed: 0.8 },
  suspicious_glare: { tail: "angry_flick", mode: "squint_glare", speed: 0.9 },
  gasp_look_up: { tail: "tuck_alert", mode: "gasp_star", speed: 1.05 },
  chaos_meltdown: { tail: "angry_flick", mode: "chaos_tantrum", speed: 1.25 },
  sleepy_groggy_mumble: { tail: "droop_sigh", mode: "groggy_mumble", speed: 0.75 },
  howl_dramatic: { tail: "fast_wag", mode: "howl_roar", speed: 1.05 },
  snarl_growl: { tail: "angry_flick", mode: "snarl_fierce", speed: 1.15 },
  hands_on_hips_glare: { tail: "angry_flick", mode: "hips_tap", speed: 0.95 },
  hand_ear_listen: { tail: "shy_sway", mode: "ear_cup_listen", speed: 1.0 },
  hug_knees_sad: { tail: "droop_sigh", mode: "cry_sob", speed: 0.85 },
  shy_lap_wait: { tail: "shy_sway", mode: "shy_fidget", speed: 0.9 },
  crouch_rain_wonder: { tail: "happy_wag", mode: "sparkle_wonder", speed: 0.95 },
  four_legs_creep: { tail: "tuck_alert", mode: "creep_crouch", speed: 1.05 },
  groovy_dance_point: { tail: "fast_wag", mode: "disco_groove", speed: 1.15 },
  tiptoe_sneak: { tail: "tuck_alert", mode: "sneak_tiptoe", speed: 1.0 },
  ear_tug_scared: { tail: "tuck_alert", mode: "ear_tug_tremble", speed: 1.15 },
  grit_furious_glare: { tail: "angry_flick", mode: "grit_stalk", speed: 1.05 },
  diamond_squint_scowl: { tail: "angry_flick", mode: "squint_glare", speed: 0.9 },
  spit_shock_recoil: { tail: "tuck_alert", mode: "spit_recoil", speed: 1.15 },
  proud_eager_fists: { tail: "fast_wag", mode: "proud_cheer_bob", speed: 1.05 },
  welcome_open_hug: { tail: "happy_wag", mode: "welcome_hug_sway", speed: 0.95 },
  skip_balance_cheer: { tail: "fast_wag", mode: "skip_hop_wing", speed: 1.1 },
  cheeky_smirk_crouch: { tail: "shy_sway", mode: "smug_banter", speed: 0.95 },
  eye_roll_exhausted: { tail: "droop_sigh", mode: "tired_slump", speed: 0.8 },
  guilty_look_away: { tail: "droop_sigh", mode: "guilty_fidget", speed: 0.9 },
  laugh_reclined_relax: { tail: "fast_wag", mode: "recline_laugh", speed: 1.1 },
  hands_under_eyes_worried: { tail: "tuck_alert", mode: "cheeks_tremble", speed: 1.0 },
  cry_shut_curl: { tail: "droop_sigh", mode: "cry_shut_sob", speed: 0.85 },
  scream_fists_chest: { tail: "tuck_alert", mode: "startle_panic", speed: 1.2 },
  sit_floor_v_happy: { tail: "happy_wag", mode: "floor_sit_bob", speed: 1.0 },
  lie_awake_sulking: { tail: "droop_sigh", mode: "sulking_breathe", speed: 0.75 },
  sparkling_starry_fists: { tail: "fast_wag", mode: "sparkle_cheer", speed: 1.1 },
  shy_open_paws_bingo: { tail: "happy_wag", mode: "welcome_hug_sway", speed: 0.95 },
  chair_worried_gasp: { tail: "tuck_alert", mode: "chair_gasp", speed: 1.05 },
  puffed_cheeks_chew: { tail: "happy_wag", mode: "chew_munch", speed: 1.0 },
  chill_smug_lean: { tail: "shy_sway", mode: "smug_lean", speed: 0.85 },
  slumped_fist_chin: { tail: "droop_sigh", mode: "slump_fist_sigh", speed: 0.8 },
  cozy_slumber_teeth: { tail: "droop_sigh", mode: "cozy_dream_breath", speed: 0.7 },
};

/**
 * Smooth 3-phase acting envelope matching the 5 Extreme Expressions architecture:
 * - `sebelum` (0.00 -> 0.20): anticipation inhale, glance, ear prep
 * - `puncak`  (0.20 -> 0.78): expressive hold with natural breathing, tail wag, chat/chuckle, sparkles
 * - `pulih`   (0.78 -> 1.00): exhale settle + 2-frame blink back to rest
 */
export function sampleBlueyPopoActingEnvelope(phase01) {
  const p = ((Number(phase01) % 1) + 1) % 1;
  const setup = Math.sin(Math.PI * clamp01(p / 0.22));
  const peakIn = smoothstep01((p - 0.11) / 0.13);
  const peakOut = 1 - smoothstep01((p - 0.73) / 0.17);
  const peak = p < 0.90 ? peakIn * peakOut : 0;
  const recover = p > 0.72 ? Math.sin(Math.PI * clamp01((p - 0.72) / 0.26)) : 0;
  const recBlink = Math.max(0, 1 - Math.abs(p - 0.855) / 0.038);

  let phaseKey = "sebelum";
  let phaseLabel = "Sebelum";
  if (p >= 0.20 && p < 0.78) {
    phaseKey = "puncak";
    phaseLabel = "Puncak";
  } else if (p >= 0.78) {
    phaseKey = "pulih";
    phaseLabel = "Pulih";
  }

  return {
    phase01: p,
    phaseKey,
    phaseLabel,
    setup,
    peak,
    recover,
    recBlink,
  };
}

/**
 * Evaluates a full ~3.6s 3-phase living character mini-scene (`Sebelum -> Puncak -> Pulih`)
 * with overlapping 4-bone tail motion, ear bounce, breathing torso, natural gaze/sparkles,
 * chatting/chuckling/yawning mouth sub-dynamics, and a natural recovery blink.
 */
export function evaluateBlueyPopoScene(id, phase01, durationSec = 3.6, options = {}) {
  const env = sampleBlueyPopoActingEnvelope(phase01);
  const actAmp = clamp01(env.peak + 0.16 * env.setup + 0.18 * env.recover);
  const res = evaluateBlueyPopoSample(id, env.peak);
  const spec = SCENE_ACTING_SPECS[res.sample.id] || { tail: "happy_wag", mode: "sparkle_wonder", speed: 1.0 };

  const sec = (Number(durationSec) || 3.6) * env.phase01 * (spec.speed || 1.0);
  const tau = sec * Math.PI * 2;
  const s = env.setup;
  const p = env.peak;
  const r = env.recover;

  // 1. Overlapping 4-bone tail animation across all phases (always active like EX_*)
  let tailBase = 0;
  let tailWaveFreq = 1.6;
  let tailWaveAmp = 14;
  let tailLift = 4;
  if (spec.tail === "fast_wag") {
    tailWaveFreq = 2.45;
    tailWaveAmp = 22 * (0.25 + 0.75 * actAmp);
    tailLift = 10 * p + 4 * r;
  } else if (spec.tail === "happy_wag") {
    tailWaveFreq = 1.65;
    tailWaveAmp = 15 * (0.25 + 0.75 * actAmp);
    tailLift = 7 * p + 3 * r;
  } else if (spec.tail === "shy_sway") {
    tailWaveFreq = 0.85;
    tailWaveAmp = 9 * actAmp;
    tailLift = -8 * p;
  } else if (spec.tail === "angry_flick") {
    tailWaveFreq = 1.15;
    const flick = Math.pow(Math.sin(tau * 1.15), 3);
    tailWaveAmp = 12 * actAmp;
    tailBase = flick * 8 * p;
    tailLift = 9 * p;
  } else if (spec.tail === "droop_sigh") {
    tailWaveFreq = 0.42;
    tailWaveAmp = 4.5 * actAmp;
    tailLift = -14 * p - 5 * r;
  } else if (spec.tail === "tuck_alert") {
    tailWaveFreq = 1.9;
    tailWaveAmp = 6 * actAmp;
    tailLift = -12 * p;
  }

  for (let k = 0; k < 4; k++) {
    const bname = `Tail.0${k + 1}`;
    const lag = k * 0.52;
    const swing = Math.sin(tau * tailWaveFreq - lag) * tailWaveAmp * (0.72 + k * 0.16) + tailBase * (0.6 + k * 0.25);
    const curl = (k === 0 ? -tailLift * 0.55 : tailLift * 0.35);
    addBoneDelta(res.bones, bname, curl, swing * 0.18, swing);
  }

  // 2. Natural anticipation (`Sebelum`) + breath rhythm + specific Puncak sub-acting
  const breath = Math.sin(tau * 0.55);
  addBoneDelta(res.bones, "Spine", breath * 1.4, 0, Math.sin(tau * 0.38) * 1.2 * actAmp);
  addBoneDelta(res.bones, "Chest", breath * 1.8 + 4.5 * s - 2.0 * r, 0, 0);

  if (spec.mode === "laugh_chuckle") {
    const chuck = Math.sin(tau * 2.5);
    const bounce = Math.abs(chuck);
    addBoneDelta(res.bones, "Head", 6.5 * s - bounce * 4.5 * p + 3.0 * r, chuck * 2.8 * p, Math.sin(tau * 1.25) * 3.5 * p);
    addBoneDelta(res.bones, "Chest", 4.0 * s - bounce * 3.2 * p, 0, Math.sin(tau * 1.25) * 1.8 * p);
    addBoneDelta(res.bones, "Ear.L", -8 * s - bounce * 4.5 * p, 0, -chuck * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", -8 * s - bounce * 4.5 * p, 0, chuck * 3.0 * p);
    addBoneDelta(res.bones, "EarTip.L", 0, 0, -chuck * 6.0 * p);
    addBoneDelta(res.bones, "EarTip.R", 0, 0, chuck * 6.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -bounce * 4.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, bounce * 4.0 * p);
    // Rhythmic laughing mouth cadence ("ha-ha-ha")
    if (p > 0.05) {
      res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) + (bounce - 0.45) * 0.28 * p);
      res.mouth.Laugh = clamp01((res.mouth.Laugh || 0) + (bounce - 0.4) * 0.18 * p);
    }
  } else if (spec.mode === "wave_chat") {
    const waveOsc = Math.sin(tau * 1.9);
    const chatSy = 0.5 + 0.5 * Math.sin(tau * 2.6 + 0.4);
    addBoneDelta(res.bones, "Head", 5.0 * s + Math.sin(tau * 0.95) * 2.8 * p, waveOsc * 3.2 * p, waveOsc * 3.5 * p);
    addBoneDelta(res.bones, "Forearm.L", 0, 0, waveOsc * 18.0 * p);
    addBoneDelta(res.bones, "Hand.L", 0, 0, Math.sin(tau * 1.9 - 0.45) * 14.0 * p);
    addBoneDelta(res.bones, "Ear.L", -5 * s + waveOsc * 3.0 * p, 0, waveOsc * 2.5 * p);
    addBoneDelta(res.bones, "Ear.R", -5 * s - waveOsc * 2.0 * p, 0, -waveOsc * 2.5 * p);
    // Conversational friendly greeting syllables across Puncak
    res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) * (0.52 + 0.55 * chatSy));
    res.mouth["Mouth A"] = clamp01((res.mouth["Mouth A"] || 0) * (0.40 + 0.65 * chatSy));
    res.mouth["Mouth E"] = clamp01((res.mouth["Mouth E"] || 0) + 0.24 * (1 - chatSy) * p);
  } else if (spec.mode === "sparkle_wonder") {
    const sway = Math.sin(tau * 0.72);
    const shimmer = 0.5 + 0.5 * Math.sin(tau * 1.8);
    addBoneDelta(res.bones, "Head", 4.0 * s - 2.0 * Math.abs(sway) * p, sway * 3.5 * p, sway * 4.5 * p);
    addBoneDelta(res.bones, "Ear.L", -4 * s + shimmer * 3.5 * p, 0, sway * 2.5 * p);
    addBoneDelta(res.bones, "Ear.R", -4 * s + shimmer * 3.5 * p, 0, -sway * 2.5 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + sway * 0.045 * p - 0.03 * s));
    res.face.eyeLookY = Math.max(-0.22, Math.min(0.22, res.face.eyeLookY + Math.cos(tau * 0.9) * 0.025 * p));
    res.face.eyeSparkle = clamp01((res.face.eyeSparkle || 0) * (0.82 + 0.22 * shimmer));
    res.face.pupilScale = Math.max(0.55, Math.min(1.65, res.face.pupilScale + 0.05 * shimmer * p));
  } else if (spec.mode === "yawn_stretch") {
    // Organic yawn rise -> peak open yawn stretch -> gradual yawn release & sleepy blink
    const yawnBell = p > 0.02 ? Math.pow(Math.sin(Math.PI * clamp01((env.phase01 - 0.14) / 0.62)), 0.85) : 0;
    const yawnBlink = clamp01((yawnBell - 0.55) / 0.45);
    addBoneDelta(res.bones, "Head", 4.0 * s - 9.0 * yawnBell + 6.0 * r, Math.sin(tau * 0.4) * 2.5 * p, -4.0 * yawnBell);
    addBoneDelta(res.bones, "Chest", 3.5 * s - 6.0 * yawnBell + 4.0 * r, 0, 0);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -8.0 * yawnBell);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, 8.0 * yawnBell);
    res.mouth["Jaw Open"] = clamp01(0.92 * yawnBell);
    res.mouth["Mouth O"] = clamp01(0.75 * yawnBell);
    res.mouth["Mouth A"] = clamp01(0.38 * yawnBell);
    res.face.blinkTopL = Math.min(res.face.blinkTopL, 1.0 - yawnBlink * 0.62);
    res.face.blinkTopR = Math.min(res.face.blinkTopR, 1.0 - yawnBlink * 0.62);
  } else if (spec.mode === "sleep_breathe") {
    const slp = Math.sin(tau * 0.48);
    addBoneDelta(res.bones, "Head", slp * 3.2 * p + 2.0 * r, Math.cos(tau * 0.32) * 1.8 * p, slp * 1.5);
    addBoneDelta(res.bones, "Chest", slp * 2.8, 0, 0);
    addBoneDelta(res.bones, "Ear.L", slp * 2.0, 0, slp * 2.0);
    addBoneDelta(res.bones, "Ear.R", slp * 2.0, 0, -slp * 2.0);
  } else if (spec.mode === "snore_breathe") {
    const snr = 0.5 + 0.5 * Math.sin(tau * 0.65);
    addBoneDelta(res.bones, "Head", -snr * 5.0 * p + 4.0 * r, Math.cos(tau * 0.4) * 2.0 * p, -snr * 2.5);
    addBoneDelta(res.bones, "Chest", -snr * 4.5 * p, 0, 0);
    addBoneDelta(res.bones, "Ear.L", snr * 3.0 * p, 0, snr * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", snr * 3.0 * p, 0, -snr * 3.0 * p);
    res.mouth["Jaw Open"] = clamp01(0.45 + 0.48 * snr);
    res.mouth["Mouth O"] = clamp01(0.40 + 0.38 * snr);
  } else if (spec.mode === "point_jab") {
    const jab = Math.sin(tau * 1.85);
    const step = Math.sin(tau * 0.9);
    addBoneDelta(res.bones, "Head", 3.5 * s + jab * 2.0 * p, step * 4.0 * p, jab * 2.2 * p);
    addBoneDelta(res.bones, "UpperArm.L", -jab * 5.0 * p, 0, jab * 6.0 * p);
    addBoneDelta(res.bones, "Forearm.L", -jab * 7.0 * p, 0, jab * 5.0 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + step * 0.04 * p));
  } else if (spec.mode === "chin_think") {
    const thk = Math.sin(tau * 0.68);
    const rub = Math.sin(tau * 1.35);
    addBoneDelta(res.bones, "Head", 3.0 * s + thk * 2.8 * p, thk * 4.5 * p, thk * 3.5 * p);
    addBoneDelta(res.bones, "Forearm.L", rub * 3.5 * p, 0, rub * 2.5 * p);
    addBoneDelta(res.bones, "Hand.L", rub * 4.0 * p, 0, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + thk * 0.08 * p));
    res.face.eyeLookY = Math.max(-0.22, Math.min(0.22, res.face.eyeLookY + Math.cos(tau * 0.7) * 0.04 * p));
  } else if (spec.mode === "peek_bob") {
    const pk = Math.sin(tau * 1.1);
    const earFlop = Math.sin(tau * 1.9);
    addBoneDelta(res.bones, "Head", 4.0 * s + pk * 2.5 * p, pk * 6.0 * p, pk * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", earFlop * 4.5 * p, 0, earFlop * 4.0 * p);
    addBoneDelta(res.bones, "EarTip.R", earFlop * 7.0 * p, 0, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + pk * 0.09 * p));
  } else if (spec.mode === "cry_sob") {
    const sob = Math.sin(tau * 1.05);
    const sobAbs = Math.abs(sob);
    addBoneDelta(res.bones, "Head", 3.5 * s + sobAbs * 3.5 * p, Math.sin(tau * 2.1) * 1.8 * p, sob * 3.0 * p);
    addBoneDelta(res.bones, "Chest", sobAbs * 3.5 * p, 0, 0);
    addBoneDelta(res.bones, "UpperArm.L", sobAbs * 2.5 * p, 0, sob * 2.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", sobAbs * 2.5 * p, 0, -sob * 2.0 * p);
    res.mouth.Quiver = clamp01((res.mouth.Quiver || 0) + sobAbs * 0.25 * p);
    res.face.wateryEye = Math.max(res.face.wateryEye || 0, 0.75 * p);
  } else if (spec.mode === "startle_panic") {
    const dart = Math.sin(tau * 1.6);
    const alertTrem = Math.sin(tau * 3.4);
    addBoneDelta(res.bones, "Head", 4.0 * s - 2.5 * p + alertTrem * 1.4 * p, dart * 4.5 * p + 5.0 * s, dart * 2.5 * p);
    addBoneDelta(res.bones, "Ear.L", -5 * s + alertTrem * 2.5 * p, 0, dart * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", -5 * s + alertTrem * 2.5 * p, 0, -dart * 3.0 * p);
    addBoneDelta(res.bones, "Forearm.L", 0, 0, alertTrem * 4.0 * p);
    addBoneDelta(res.bones, "Forearm.R", 0, 0, -alertTrem * 4.0 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + dart * 0.08 * p - 0.10 * s));
    if (res.mouth["Mouth O"] > 0.1 || res.mouth["Jaw Open"] > 0.1) {
      res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) + alertTrem * 0.08 * p);
    }
  } else if (spec.mode === "dizzy_orbit") {
    const o1 = Math.sin(tau * 1.25);
    const o2 = Math.cos(tau * 1.25);
    addBoneDelta(res.bones, "Spine", o2 * 2.5 * p, 0, o1 * 3.5 * p);
    addBoneDelta(res.bones, "Chest", o2 * 3.0 * p, o1 * 3.5 * p, o1 * 4.2 * p);
    addBoneDelta(res.bones, "Head", o2 * 4.0 * p, o1 * 6.0 * p, o2 * 6.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", o1 * 4.5 * p, 0, o2 * 5.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", -o1 * 4.5 * p, 0, o2 * 5.0 * p);
    res.face.eyeLookX = Math.max(-0.34, Math.min(0.34, o1 * 0.11 * p));
    res.face.eyeLookY = Math.max(-0.20, Math.min(0.20, o2 * 0.08 * p));
  } else if (spec.mode === "nervous_dart" || spec.mode === "hush_whisper") {
    const dart = Math.sin(tau * 1.15);
    const step = Math.tanh(dart * 2.2);
    addBoneDelta(res.bones, "Head", 2.5 * s + breath * 1.5, step * 5.5 * p, step * 3.0 * p);
    addBoneDelta(res.bones, "Ear.L", -3 * s + step * 2.5 * p, 0, step * 2.5 * p);
    addBoneDelta(res.bones, "Ear.R", -3 * s - step * 2.5 * p, 0, -step * 2.5 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + step * 0.14 * p));
    if (spec.mode === "hush_whisper") {
      const shh = 0.5 + 0.5 * Math.sin(tau * 2.0);
      addBoneDelta(res.bones, "Forearm.L", shh * 4.0 * p, 0, 0);
      res.mouth["Mouth U"] = clamp01((res.mouth["Mouth U"] || 0) * (0.72 + 0.28 * shh));
    }
  } else if (spec.mode === "peek_surprise") {
    const pop = Math.sin(tau * 1.15);
    const wave = Math.sin(tau * 2.2);
    addBoneDelta(res.bones, "Chest", 3.5 * s + pop * 2.5 * p, pop * 3.0 * p, 0);
    addBoneDelta(res.bones, "Head", 4.0 * s - 2.0 * p, pop * 5.0 * p, wave * 3.2 * p);
    addBoneDelta(res.bones, "Forearm.R", 0, 0, wave * 12.0 * p);
    addBoneDelta(res.bones, "Hand.R", 0, 0, Math.sin(tau * 2.2 - 0.5) * 10.0 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + pop * 0.06 * p));
  } else if (spec.mode === "tease_balance") {
    const sway = Math.sin(tau * 1.35);
    const hop = Math.abs(Math.sin(tau * 2.7));
    addBoneDelta(res.bones, "Hips", hop * 2.5 * p, sway * 3.5 * p, sway * 4.5 * p);
    addBoneDelta(res.bones, "Head", 3.0 * s + hop * 2.0 * p, -sway * 4.0 * p, sway * 5.0 * p);
    addBoneDelta(res.bones, "Thigh.L", -hop * 5.5 * p, 0, 0);
    addBoneDelta(res.bones, "UpperArm.R", hop * 3.5 * p, 0, sway * 3.0 * p);
    if (p > 0.05) {
      res.mouth["Mouth A"] = clamp01((res.mouth["Mouth A"] || 0) + (hop - 0.4) * 0.18 * p);
      res.mouth.Laugh = clamp01((res.mouth.Laugh || 0) + (hop - 0.4) * 0.15 * p);
    }
  } else if (spec.mode === "jump_leap") {
    const crouch = -6.5 * s;
    const air = Math.pow(Math.sin(Math.PI * clamp01((env.phase01 - 0.14) / 0.64)), 0.78);
    const kick = Math.sin(tau * 2.2);
    addBoneDelta(res.bones, "Hips", crouch + air * 5.0 + 3.0 * r, kick * 3.0 * p, kick * 4.0 * p);
    addBoneDelta(res.bones, "Head", 5.0 * s - air * 4.0, kick * 4.0 * p, -kick * 3.5 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -air * 10.0);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, air * 10.0);
    addBoneDelta(res.bones, "Thigh.L", kick * 7.0 * p, 0, -air * 5.0);
    addBoneDelta(res.bones, "Thigh.R", -kick * 7.0 * p, 0, air * 5.0);
    res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) * (0.72 + 0.30 * air));
  } else if (spec.mode === "beg_bounce") {
    const b = Math.abs(Math.sin(tau * 2.1));
    const tilt = Math.sin(tau * 1.05);
    addBoneDelta(res.bones, "Chest", 3.5 * s + b * 2.5 * p, 0, tilt * 3.0 * p);
    addBoneDelta(res.bones, "Head", 4.0 * s - b * 2.0 * p, tilt * 3.5 * p, -tilt * 4.5 * p);
    addBoneDelta(res.bones, "Forearm.L", -b * 5.0 * p, 0, 0);
    addBoneDelta(res.bones, "Forearm.R", -b * 5.0 * p, 0, 0);
    addBoneDelta(res.bones, "Hand.L", -b * 6.0 * p, 0, 0);
    addBoneDelta(res.bones, "Hand.R", -b * 6.0 * p, 0, 0);
  } else if (spec.mode === "salute_wink") {
    const snap = smoothstep01(p);
    const nod = Math.sin(tau * 1.4);
    addBoneDelta(res.bones, "Chest", -2.0 * p + breath * 1.6, nod * 2.0 * p, 0);
    addBoneDelta(res.bones, "Head", -3.0 * s + nod * 3.2 * p, -nod * 2.5 * p, 2.5 * snap);
    addBoneDelta(res.bones, "UpperArm.L", -nod * 4.0 * p, 0, -snap * 5.0);
    addBoneDelta(res.bones, "Forearm.L", nod * 6.0 * p, 0, 0);
    res.face.eyeLookY = Math.max(-0.22, Math.min(0.24, res.face.eyeLookY + 0.03 * nod * p));
  } else if (spec.mode === "deadpan_stare") {
    const dryBlink = Math.max(0, 1 - Math.abs(env.phase01 - 0.48) / 0.045);
    addBoneDelta(res.bones, "Head", breath * 0.9 * p, Math.sin(tau * 0.45) * 1.6 * p, 0);
    addBoneDelta(res.bones, "Ear.L", breath * 1.2 * p, 0, 0);
    addBoneDelta(res.bones, "Ear.R", breath * 1.2 * p, 0, 0);
    res.face.blinkTopL = Math.max(0.06, res.face.blinkTopL * (1 - 0.85 * dryBlink));
    res.face.blinkTopR = Math.max(0.06, res.face.blinkTopR * (1 - 0.85 * dryBlink));
  } else if (spec.mode === "wink_nervous") {
    const jib = Math.sin(tau * 2.0);
    const winkPulse = Math.max(0, Math.sin(tau * 1.2)) * p;
    addBoneDelta(res.bones, "Head", 2.5 * s + jib * 2.0 * p, Math.sin(tau * 0.9) * 3.5 * p, jib * 2.5 * p);
    addBoneDelta(res.bones, "Forearm.L", -jib * 5.5 * p, 0, jib * 4.5 * p);
    res.face.blinkTopL = Math.max(0.04, res.face.blinkTopL - 0.03 * winkPulse);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + jib * 0.05 * p));
  } else if (spec.mode === "splat_breathe") {
    const heave = Math.sin(tau * 0.52);
    addBoneDelta(res.bones, "Spine", heave * 2.6 * p, 0, 0);
    addBoneDelta(res.bones, "Chest", heave * 3.4 * p, 0, 0);
    addBoneDelta(res.bones, "Head", -heave * 2.2 * p + 2.0 * r, Math.cos(tau * 0.35) * 2.0 * p, 0);
    addBoneDelta(res.bones, "Ear.L", heave * 2.8 * p, 0, heave * 2.5 * p);
    addBoneDelta(res.bones, "Ear.R", heave * 2.8 * p, 0, -heave * 2.5 * p);
  } else if (spec.mode === "tired_slump") {
    const sigh = Math.sin(tau * 0.55);
    const droop = 0.5 + 0.5 * Math.sin(tau * 0.55 - 0.6);
    addBoneDelta(res.bones, "Spine", sigh * 2.2 * p, 0, 0);
    addBoneDelta(res.bones, "Chest", 3.5 * s + sigh * 3.0 * p, 0, 0);
    addBoneDelta(res.bones, "Head", 4.5 * s + droop * 3.5 * p, Math.sin(tau * 0.38) * 2.5 * p, 0);
    addBoneDelta(res.bones, "Ear.L", droop * 3.5 * p, 0, droop * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", droop * 3.5 * p, 0, -droop * 3.0 * p);
    res.face.blinkTopL = Math.max(0.18, res.face.blinkTopL - 0.14 * droop * p);
    res.face.blinkTopR = Math.max(0.18, res.face.blinkTopR - 0.14 * droop * p);
  } else if (spec.mode === "squint_glare") {
    const peer = Math.sin(tau * 0.75);
    addBoneDelta(res.bones, "Head", 2.5 * s + breath * 1.4, peer * 4.5 * p, peer * 2.0 * p);
    addBoneDelta(res.bones, "Chest", 2.0 * s + breath * 1.2, peer * 2.5 * p, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + peer * 0.08 * p));
    res.face.blinkTopL = Math.max(0.30, res.face.blinkTopL - 0.04 * Math.abs(peer) * p);
    res.face.blinkTopR = Math.max(0.30, res.face.blinkTopR - 0.04 * Math.abs(peer) * p);
  } else if (spec.mode === "gasp_star") {
    const jolt = Math.sin(Math.PI * clamp01((env.phase01 - 0.06) / 0.25));
    const sway = Math.sin(tau * 0.8);
    addBoneDelta(res.bones, "Chest", -4.5 * s + jolt * -3.0 + breath * 1.8, sway * 2.5 * p, 0);
    addBoneDelta(res.bones, "Head", -3.0 * s + sway * 1.8 * p, sway * 3.5 * p, sway * 2.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -jolt * 8.0 - breath * 2.5);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, jolt * 8.0 + breath * 2.5);
    res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) * (0.82 + 0.18 * (0.5 + 0.5 * Math.cos(tau * 1.2))));
  } else if (spec.mode === "chaos_tantrum") {
    const roar = 0.5 + 0.5 * Math.sin(tau * 3.2);
    const shake = Math.sin(tau * 4.5);
    addBoneDelta(res.bones, "Chest", -4.0 * s + shake * 2.5 * p, shake * 4.0 * p, Math.cos(tau * 3.6) * 3.0 * p);
    addBoneDelta(res.bones, "Head", -5.0 * s - roar * 4.5 * p, -shake * 5.0 * p, Math.cos(tau * 4.5) * 4.5 * p);
    addBoneDelta(res.bones, "UpperArm.L", roar * 5.0 * p, 0, -shake * 6.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", roar * 5.0 * p, 0, shake * 6.0 * p);
    addBoneDelta(res.bones, "Ear.L", -roar * 5.0 * p, 0, -shake * 5.0 * p);
    addBoneDelta(res.bones, "Ear.R", -roar * 5.0 * p, 0, shake * 5.0 * p);
    if (p > 0.05) {
      res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) * (0.78 + 0.22 * roar));
      res.mouth["Mouth A"] = clamp01((res.mouth["Mouth A"] || 0) * (0.75 + 0.25 * roar));
    }
  } else if (spec.mode === "groggy_mumble") {
    const nod = Math.sin(tau * 0.55);
    const mum = 0.5 + 0.5 * Math.sin(tau * 1.6);
    addBoneDelta(res.bones, "Head", nod * 4.0 * p + 2.0 * r, Math.sin(tau * 0.35) * 3.0 * p, nod * 3.0 * p);
    addBoneDelta(res.bones, "Ear.L", 4.0 * nod * p, 0, nod * 4.5 * p);
    res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) * (0.55 + 0.45 * mum));
    res.mouth["Mouth O"] = clamp01((res.mouth["Mouth O"] || 0) * (0.60 + 0.40 * mum));
  } else if (spec.mode === "howl_roar") {
    const arch = Math.pow(Math.sin(Math.PI * clamp01((env.phase01 - 0.12) / 0.68)), 0.8);
    const vib = Math.sin(tau * 2.8);
    addBoneDelta(res.bones, "Chest", -4.0 * arch + vib * 1.8 * p, 0, 0);
    addBoneDelta(res.bones, "Head", -7.0 * arch + vib * 2.4 * p, Math.sin(tau * 1.4) * 3.0 * p, vib * 2.5 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -arch * 8.0);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, arch * 8.0);
    res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) * (0.76 + 0.24 * (0.5 + 0.5 * vib)));
  } else if (spec.mode === "snarl_fierce") {
    const stalk = Math.sin(tau * 1.15);
    const breathGrowl = 0.5 + 0.5 * Math.sin(tau * 2.6);
    addBoneDelta(res.bones, "Chest", 3.5 * s + breathGrowl * 2.5 * p, stalk * 3.0 * p, 0);
    addBoneDelta(res.bones, "Head", -2.5 * s - breathGrowl * 2.0 * p, -stalk * 3.5 * p, stalk * 2.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", -breathGrowl * 4.5 * p, 0, stalk * 3.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", -breathGrowl * 4.5 * p, 0, -stalk * 3.0 * p);
    res.mouth.Snarl = clamp01((res.mouth.Snarl || 0) * (0.82 + 0.18 * breathGrowl));
  } else if (spec.mode === "hips_tap") {
    const tap = Math.sin(tau * 1.8);
    const huff = 0.5 + 0.5 * Math.sin(tau * 0.9);
    addBoneDelta(res.bones, "Chest", -2.0 * p + huff * 2.5 * p, tap * 2.2 * p, 0);
    addBoneDelta(res.bones, "Head", 2.0 * s + huff * 2.0 * p, tap * 3.2 * p, tap * 2.0 * p);
    addBoneDelta(res.bones, "Forearm.L", 0, 0, tap * 2.5 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + tap * 0.05 * p));
  } else if (spec.mode === "ear_cup_listen") {
    const lean = Math.sin(tau * 0.85);
    const cup = Math.sin(tau * 1.6);
    addBoneDelta(res.bones, "Chest", 3.0 * s + lean * 2.0 * p, lean * 3.0 * p, lean * 2.5 * p);
    addBoneDelta(res.bones, "Head", 2.5 * s, lean * 4.5 * p, cup * 3.0 * p);
    addBoneDelta(res.bones, "Forearm.R", cup * 3.5 * p, 0, -cup * 3.5 * p);
    addBoneDelta(res.bones, "Ear.R", cup * 4.0 * p, 0, cup * 3.0 * p);
  } else if (spec.mode === "creep_crouch") {
    const step = Math.sin(tau * 1.45);
    addBoneDelta(res.bones, "Head", breath * 1.4, step * 5.0 * p, step * 2.5 * p);
    addBoneDelta(res.bones, "UpperArm.L", step * 8.0 * p, 0, 0);
    addBoneDelta(res.bones, "UpperArm.R", -step * 8.0 * p, 0, 0);
    addBoneDelta(res.bones, "Thigh.L", -step * 8.0 * p, 0, 0);
    addBoneDelta(res.bones, "Thigh.R", step * 8.0 * p, 0, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + step * 0.08 * p));
  } else if (spec.mode === "disco_groove") {
    const beat = Math.sin(tau * 2.2);
    const bounce = Math.abs(Math.sin(tau * 2.2));
    addBoneDelta(res.bones, "Hips", bounce * 4.5 * p, beat * 6.0 * p, beat * 5.0 * p);
    addBoneDelta(res.bones, "Chest", -bounce * 3.5 * p, -beat * 5.0 * p, beat * 4.0 * p);
    addBoneDelta(res.bones, "Head", beat * 3.0 * p, -beat * 4.0 * p, beat * 5.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, beat * 10.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -beat * 8.0 * p);
  } else if (spec.mode === "sneak_tiptoe") {
    const tip = 0.5 + 0.5 * Math.sin(tau * 1.5);
    const glance = Math.sin(tau * 0.75);
    addBoneDelta(res.bones, "Head", 2.0 * s + tip * 2.0 * p, glance * 6.5 * p, glance * 2.5 * p);
    addBoneDelta(res.bones, "Thigh.L", -tip * 7.0 * p, 0, 0);
    addBoneDelta(res.bones, "UpperArm.L", -tip * 3.5 * p, 0, 0);
    addBoneDelta(res.bones, "UpperArm.R", -tip * 3.5 * p, 0, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + glance * 0.10 * p));
  } else if (spec.mode === "ear_tug_tremble") {
    const trem = Math.sin(tau * 4.2);
    const tug = 0.5 + 0.5 * Math.sin(tau * 1.8);
    addBoneDelta(res.bones, "Head", 2.0 * s + trem * 1.4 * p, trem * 2.5 * p, Math.cos(tau * 3.8) * 2.0 * p);
    addBoneDelta(res.bones, "Ear.L", tug * 5.0 * p, 0, trem * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", tug * 5.0 * p, 0, -trem * 3.0 * p);
    addBoneDelta(res.bones, "Forearm.L", tug * 4.0 * p, 0, 0);
    addBoneDelta(res.bones, "Forearm.R", tug * 4.0 * p, 0, 0);
  } else if (spec.mode === "grit_stalk") {
    const puff = 0.5 + 0.5 * Math.sin(tau * 1.4);
    const glare = Math.sin(tau * 0.9);
    addBoneDelta(res.bones, "Chest", 3.5 * s + puff * 2.8 * p, glare * 2.5 * p, 0);
    addBoneDelta(res.bones, "Head", 2.0 * s - puff * 2.0 * p, -glare * 3.0 * p, glare * 2.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", -puff * 4.0 * p, 0, 0);
    addBoneDelta(res.bones, "UpperArm.R", -puff * 4.0 * p, 0, 0);
    res.mouth.Snarl = clamp01((res.mouth.Snarl || 0) * (0.80 + 0.20 * puff));
  } else if (spec.mode === "spit_recoil") {
    const burst = Math.sin(Math.PI * clamp01((env.phase01 - 0.14) / 0.45));
    const jit = Math.sin(tau * 3.5);
    addBoneDelta(res.bones, "Chest", 4.5 * burst + jit * 1.8 * p, 0, 0);
    addBoneDelta(res.bones, "Head", -3.0 * burst + jit * 2.2 * p, jit * 2.5 * p, 0);
    addBoneDelta(res.bones, "UpperArm.L", burst * 8.0, 0, -burst * 6.0);
    addBoneDelta(res.bones, "UpperArm.R", burst * 8.0, 0, burst * 6.0);
    res.mouth["Mouth U"] = clamp01((res.mouth["Mouth U"] || 0) * (0.80 + 0.20 * burst));
  } else if (spec.mode === "proud_cheer_bob") {
    const bob = Math.abs(Math.sin(tau * 1.65));
    addBoneDelta(res.bones, "Chest", -2.5 * s + bob * 2.5 * p, 0, Math.sin(tau * 0.8) * 2.2 * p);
    addBoneDelta(res.bones, "Head", -2.0 * s - bob * 2.0 * p, Math.sin(tau * 0.8) * 3.0 * p, 0);
    addBoneDelta(res.bones, "Forearm.L", -bob * 4.0 * p, 0, 0);
    addBoneDelta(res.bones, "Forearm.R", -bob * 4.0 * p, 0, 0);
  } else if (spec.mode === "welcome_hug_sway") {
    const open = Math.sin(tau * 0.9);
    const breathHug = Math.sin(tau * 1.15);
    addBoneDelta(res.bones, "Chest", -2.0 * p + breathHug * 2.2 * p, open * 3.5 * p, 0);
    addBoneDelta(res.bones, "Head", 2.0 * s, -open * 3.0 * p, open * 2.5 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -breathHug * 7.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, breathHug * 7.0 * p);
  } else if (spec.mode === "skip_hop_wing") {
    const wing = Math.sin(tau * 2.0);
    const kick = Math.sin(tau * 1.6);
    addBoneDelta(res.bones, "Hips", Math.abs(wing) * 3.0 * p, 0, wing * 4.0 * p);
    addBoneDelta(res.bones, "UpperArm.L", 0, 0, -wing * 9.0 * p);
    addBoneDelta(res.bones, "UpperArm.R", 0, 0, wing * 9.0 * p);
    addBoneDelta(res.bones, "Thigh.R", kick * 8.0 * p, 0, 0);
  } else if (spec.mode === "guilty_fidget") {
    const turn = Math.sin(tau * 0.75);
    addBoneDelta(res.bones, "Head", 3.5 * s + breath * 1.6, turn * 5.0 * p, turn * 2.5 * p);
    addBoneDelta(res.bones, "Ear.L", 4.0 * s, 0, turn * 3.0 * p);
    addBoneDelta(res.bones, "Ear.R", 4.0 * s, 0, -turn * 3.0 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + turn * 0.08 * p));
  } else if (spec.mode === "recline_laugh") {
    const chuck = Math.abs(Math.sin(tau * 2.6));
    addBoneDelta(res.bones, "Chest", -chuck * 3.5 * p, 0, Math.sin(tau * 1.3) * 2.2 * p);
    addBoneDelta(res.bones, "Head", -chuck * 4.5 * p, Math.sin(tau * 1.3) * 3.5 * p, Math.cos(tau * 2.2) * 3.0 * p);
    res.mouth["Jaw Open"] = clamp01((res.mouth["Jaw Open"] || 0) + (chuck - 0.45) * 0.22 * p);
    res.mouth.Laugh = clamp01((res.mouth.Laugh || 0) + (chuck - 0.4) * 0.16 * p);
  } else if (spec.mode === "cheeks_tremble") {
    const trem = Math.sin(tau * 3.6);
    const sway = Math.sin(tau * 0.9);
    addBoneDelta(res.bones, "Head", 2.5 * s + trem * 1.1 * p, sway * 3.2 * p, trem * 1.6 * p);
    addBoneDelta(res.bones, "Forearm.L", trem * 2.5 * p, 0, 0);
    addBoneDelta(res.bones, "Forearm.R", trem * 2.5 * p, 0, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + sway * 0.06 * p));
  } else if (spec.mode === "cry_shut_sob") {
    const sob = Math.abs(Math.sin(tau * 1.05));
    addBoneDelta(res.bones, "Chest", sob * 3.5 * p, 0, 0);
    addBoneDelta(res.bones, "Head", 3.0 * s + sob * 3.5 * p, Math.sin(tau * 2.1) * 1.6 * p, Math.sin(tau * 1.05) * 2.5 * p);
    res.mouth.Quiver = clamp01((res.mouth.Quiver || 0) + sob * 0.28 * p);
    res.face.watery = Math.max(res.face.watery || 0, 0.85 * p);
  } else if (spec.mode === "floor_sit_bob") {
    const sw = Math.sin(tau * 0.95);
    const bob = Math.abs(Math.sin(tau * 1.9));
    addBoneDelta(res.bones, "Chest", bob * 2.0 * p, sw * 2.5 * p, sw * 2.2 * p);
    addBoneDelta(res.bones, "Head", 2.0 * s - bob * 1.8 * p, -sw * 3.5 * p, sw * 2.5 * p);
    addBoneDelta(res.bones, "Thigh.L", 0, 0, -sw * 3.5 * p);
    addBoneDelta(res.bones, "Thigh.R", 0, 0, sw * 3.5 * p);
  } else if (spec.mode === "sulking_breathe") {
    const br = Math.sin(tau * 0.55);
    const glance = Math.sin(tau * 0.7);
    addBoneDelta(res.bones, "Chest", br * 2.4 * p, 0, 0);
    addBoneDelta(res.bones, "Head", br * 1.6 * p, glance * 2.2 * p, 0);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + glance * 0.08 * p));
  } else if (spec.mode === "sparkle_cheer") {
    const bob = Math.abs(Math.sin(tau * 2.4));
    const shimmer = 0.5 + 0.5 * Math.sin(tau * 2.0);
    addBoneDelta(res.bones, "Chest", -2.5 * s + bob * 2.2 * p, 0, Math.sin(tau * 1.2) * 2.0 * p);
    addBoneDelta(res.bones, "Head", -2.5 * s - bob * 1.8 * p, Math.sin(tau * 0.8) * 2.5 * p, 0);
    addBoneDelta(res.bones, "Forearm.L", -bob * 4.5 * p, 0, 0);
    addBoneDelta(res.bones, "Forearm.R", -bob * 4.5 * p, 0, 0);
    res.face.sparkle = clamp01((res.face.sparkle || 0) * (0.85 + 0.15 * shimmer));
    res.face.pupilScale = Math.max(0.55, Math.min(1.65, res.face.pupilScale + 0.05 * shimmer * p));
  } else if (spec.mode === "chair_gasp") {
    const trem = Math.sin(tau * 2.8);
    const sw = Math.sin(tau * 0.9);
    addBoneDelta(res.bones, "Chest", 2.5 * s + trem * 1.4 * p, sw * 2.5 * p, 0);
    addBoneDelta(res.bones, "Head", -2.5 * s + trem * 1.8 * p, -sw * 3.0 * p, trem * 1.8 * p);
    addBoneDelta(res.bones, "Forearm.L", trem * 2.5 * p, 0, 0);
    addBoneDelta(res.bones, "Forearm.R", trem * 2.5 * p, 0, 0);
  } else if (spec.mode === "chew_munch") {
    const chew = 0.5 + 0.5 * Math.sin(tau * 2.6);
    addBoneDelta(res.bones, "Head", chew * 2.6 * p, Math.sin(tau * 0.7) * 2.5 * p, Math.sin(tau * 1.3) * 1.8 * p);
    addBoneDelta(res.bones, "Forearm.R", -chew * 3.5 * p, 0, 0);
    res.mouth["Mouth MBP"] = clamp01((res.mouth["Mouth MBP"] || 0) * (0.72 + 0.28 * chew));
    res.mouth["Mouth U"] = clamp01((res.mouth["Mouth U"] || 0) * (0.75 + 0.25 * (1 - chew)));
  } else if (spec.mode === "smug_lean") {
    const sway = Math.sin(tau * 0.65);
    addBoneDelta(res.bones, "Chest", breath * 1.5, sway * 2.5 * p, sway * 2.0 * p);
    addBoneDelta(res.bones, "Head", breath * 1.2, -sway * 3.0 * p, sway * 2.0 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + sway * 0.05 * p));
  } else if (spec.mode === "slump_fist_sigh") {
    const sigh = Math.sin(tau * 0.55);
    addBoneDelta(res.bones, "Chest", 3.0 * s + sigh * 2.8 * p, 0, 0);
    addBoneDelta(res.bones, "Head", 3.5 * s + sigh * 2.4 * p, Math.sin(tau * 0.4) * 2.0 * p, 0);
    addBoneDelta(res.bones, "Forearm.L", sigh * 2.5 * p, 0, 0);
  } else if (spec.mode === "cozy_dream_breath") {
    const br = Math.sin(tau * 0.48);
    addBoneDelta(res.bones, "Chest", br * 2.4 * p, 0, 0);
    addBoneDelta(res.bones, "Head", br * 1.8 * p, Math.cos(tau * 0.35) * 1.8 * p, br * 1.5 * p);
    addBoneDelta(res.bones, "Ear.L", br * 1.8 * p, 0, br * 1.5 * p);
    addBoneDelta(res.bones, "Ear.R", br * 1.8 * p, 0, -br * 1.5 * p);
  } else {
    // smug_banter / proud_puff / angry_huff / bored_huff / shy_fidget / shrug_fidget
    const sw = Math.sin(tau * 0.85);
    const glance = Math.sin(tau * 1.05);
    addBoneDelta(res.bones, "Head", 3.0 * s + breath * 2.0 * p, sw * 3.2 * p, glance * 2.6 * p);
    addBoneDelta(res.bones, "Ear.L", breath * 2.5 * p, 0, sw * 2.2 * p);
    addBoneDelta(res.bones, "Ear.R", breath * 2.5 * p, 0, -sw * 2.2 * p);
    res.face.eyeLookX = Math.max(-0.36, Math.min(0.36, res.face.eyeLookX + glance * 0.055 * p));
    if (spec.mode === "shrug_fidget") {
      const shg = 0.5 + 0.5 * Math.sin(tau * 1.35);
      addBoneDelta(res.bones, "Shoulder.L", 0, 0, -shg * 5.0 * p);
      addBoneDelta(res.bones, "Shoulder.R", 0, 0, shg * 5.0 * p);
    }
  }

  // 3. Natural 2-frame blink in `Pulih` (except when eyes are intentionally shut in Puncak)
  if (!res.face.eyesClosed && env.recBlink > 0.05) {
    const blinkL = Math.max(0.05, 1.0 - env.recBlink * 0.92);
    res.face.blinkTopL = Math.min(res.face.blinkTopL, blinkL);
    res.face.blinkTopR = Math.min(res.face.blinkTopR, blinkL);
  }

  // Optional intense high-frequency emotion tremor only if explicitly requested via `#chkFeel`
  if (options.feel && env.peak > 0.05) {
    const profile = FEEL_PROFILES[res.sample.id] || { mode: "alive_settle", amp: 0.70, freq: 7.5 };
    const amp = profile.amp * env.peak;
    const f1 = Math.sin(sec * Math.PI * 2 * (profile.freq * 0.5));
    const f2 = Math.sin(sec * Math.PI * 2 * (profile.freq * 0.83) + 1.3);
    addBoneDelta(res.bones, "Head", f2 * 1.2 * amp, f1 * 1.4 * amp, 0);
    addBoneDelta(res.bones, "UpperArm.L", f2 * 1.6 * amp, 0, f1 * 1.6 * amp);
    addBoneDelta(res.bones, "UpperArm.R", f2 * 1.6 * amp, 0, -f1 * 1.6 * amp);
  }

  return {
    ...res,
    intensity: env.peak,
    envelope: env,
    spec,
  };
}

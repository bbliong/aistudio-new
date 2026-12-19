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

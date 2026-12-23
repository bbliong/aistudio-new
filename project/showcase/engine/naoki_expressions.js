// Curated facial + full-body expressions for Naoki (`naoki_remesh.glb`, `naoki_final.glb`,
// and `naoki_meshy_raw.glb`), evaluated in 3 smooth phases (Sebelum -> Puncak -> Pulih).

function clamp01(x) {
  return x <= 0 ? 0 : x >= 1 ? 1 : x;
}

function smootherstep(t) {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export const NAOKI_EXPRESSIONS = [
  {
    id: "angry",
    title: "Marah Membara",
    icon: "😠",
    category: "Marah",
    durationSec: 3.0,
    expr: "Alis menukik V tajam, mata menyipit garang, gigi mengatup menggeram (Snarl).",
    gesture: "Badan condong menantang, kedua tangan mengepal tegang di depan.",
    hand: { Kepal: 1 },
    mouth: { Snarl: 0.9, "Jaw Mid": 0.25 },
    face: {
      mood: "angry",
      blinkTopL: 0.44, blinkTopR: 0.44,
      blinkBotL: 0.56, blinkBotR: 0.56,
      squntL: 0.35, squntR: 0.35,
      browLift: -0.008, browTilt: -0.028, browAsym: 0,
      worry: 0, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Hips: [4, 0, 0], Spine: [6, 0, 0], Chest: [8, 0, 0], Neck: [4, 0, 0], Head: [10, -4, -3],
      "UpperArm.L": [-32, 0, -14], "Forearm.L": [-48, 0, 0],
      "UpperArm.R": [-32, 0, 14], "Forearm.R": [-48, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Hips": [4, 0, 0], "mixamorig:Spine": [6, 0, 0], "mixamorig:Spine2": [8, 0, 0],
      "mixamorig:Neck": [4, 0, 0], "mixamorig:Head": [10, -4, 3],
      "mixamorig:LeftArm": [-26, 0, 18], "mixamorig:LeftForeArm": [0, 0, 48],
      "mixamorig:RightArm": [-26, 0, -18], "mixamorig:RightForeArm": [0, 0, -48],
    },
  },
  {
    id: "pout_sulk",
    title: "Ngambek Cemberut",
    icon: "😒",
    category: "Marah",
    durationSec: 3.2,
    expr: "Alis cemberut, melirik kesal ke samping, bibir terkatup cemberut.",
    gesture: "Kepala memaling ke samping, bahu naik merajuk, lengan bersedekap ringan.",
    hand: { Kepal: 0.55 },
    mouth: { Frown: 0.85, "Mouth MBP": 0.45 },
    face: {
      mood: "angry",
      eyeLookX: -0.042, eyeLookY: 0.008,
      blinkTopL: 0.62, blinkTopR: 0.62,
      blinkBotL: 0.65, blinkBotR: 0.65,
      browLift: -0.005, browTilt: -0.016, browAsym: 0.008,
      worry: 0, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [2, -8, 0], Chest: [3, -10, -3], Neck: [2, -8, 0], Head: [6, 18, 9],
      "UpperArm.L": [-24, 0, 8], "Forearm.L": [-56, 0, 0],
      "UpperArm.R": [-24, 0, -8], "Forearm.R": [-56, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [2, -8, 0], "mixamorig:Spine2": [3, -10, 3],
      "mixamorig:Neck": [2, -8, 0], "mixamorig:Head": [6, 18, -9],
      "mixamorig:LeftArm": [-22, 0, 8], "mixamorig:LeftForeArm": [0, 0, 56],
      "mixamorig:RightArm": [-22, 0, -8], "mixamorig:RightForeArm": [0, 0, -56],
    },
  },
  {
    id: "sad",
    title: "Sedih Murung",
    icon: "🥺",
    category: "Sedih",
    durationSec: 3.4,
    expr: "Alis dalam naik memelas, mata berkaca-kaca & air mata halus, mulut cemberut sedih.",
    gesture: "Kepala tertunduk lesu, bahu turun lunglai, kedua tangan jatuh lemas.",
    hand: {},
    mouth: { Frown: 0.92, "Mouth MBP": 0.4 },
    face: {
      mood: "sad",
      eyeLookX: 0, eyeLookY: -0.025,
      blinkTopL: 0.62, blinkTopR: 0.62,
      blinkBotL: 0.72, blinkBotR: 0.72,
      browLift: 0.008, browTilt: 0.024, browAsym: 0,
      worry: 0.9, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [8, 0, 0], Chest: [10, 0, 0], Neck: [7, 0, 0], Head: [16, 4, -6],
      "Shoulder.L": [0, 0, 4], "UpperArm.L": [10, 0, 12], "Forearm.L": [-12, 0, 0],
      "Shoulder.R": [0, 0, -4], "UpperArm.R": [10, 0, -12], "Forearm.R": [-12, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [8, 0, 0], "mixamorig:Spine2": [10, 0, 0],
      "mixamorig:Neck": [7, 0, 0], "mixamorig:Head": [16, 4, 6],
      "mixamorig:LeftArm": [18, 0, 6], "mixamorig:LeftForeArm": [0, 0, 16],
      "mixamorig:RightArm": [18, 0, -6], "mixamorig:RightForeArm": [0, 0, -16],
    },
  },
  {
    id: "cry",
    title: "Menangis Tersedu",
    icon: "😭",
    category: "Menangis",
    durationSec: 3.2,
    expr: "Mata terpejam erat bergetar, air mata mengalir di pipi, mulut terbuka bergetar.",
    gesture: "Bahu terisak naik-turun, tangan terangkat mengusap pipi/wajah.",
    hand: { Buka: 0.75 },
    mouth: { "Jaw Open": 0.68, Quiver: 0.85, Frown: 0.9 },
    face: {
      mood: "cry",
      eyesClosed: false,
      blinkTopL: 0.14, blinkTopR: 0.14,
      blinkBotL: 0.48, blinkBotR: 0.48,
      squntL: 0.65, squntR: 0.65,
      browLift: 0.012, browTilt: 0.028, browAsym: 0,
      worry: 1, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [10, 0, 0], Chest: [12, 0, 0], Neck: [8, 0, 0], Head: [18, 0, 5],
      "UpperArm.L": [-48, 0, -8], "Forearm.L": [-84, 0, 0],
      "UpperArm.R": [-48, 0, 8], "Forearm.R": [-84, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [10, 0, 0], "mixamorig:Spine2": [12, 0, 0],
      "mixamorig:Neck": [8, 0, 0], "mixamorig:Head": [18, 0, -5],
      "mixamorig:LeftArm": [-38, 0, 26], "mixamorig:LeftForeArm": [0, 0, 82],
      "mixamorig:RightArm": [-38, 0, -26], "mixamorig:RightForeArm": [0, 0, -82],
    },
  },
  {
    id: "fear",
    title: "Takut Gemetar",
    icon: "😱",
    category: "Takut",
    durationSec: 3.0,
    expr: "Mata terbuka lebar panik, alis naik khawatir, mulut O gemetar ketakutan.",
    gesture: "Badan berjengit mundur gemetar, kedua telapak terbuka naik bertahan.",
    hand: { Buka: 1 },
    mouth: { "Mouth O": 0.9 },
    face: {
      mood: "fear",
      eyeLookX: 0.02, eyeLookY: 0.018,
      blinkTopL: 1, blinkTopR: 1,
      blinkBotL: 0.9, blinkBotR: 0.9,
      browLift: 0.024, browTilt: 0.026, browAsym: 0,
      worry: 1, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [-8, 0, 0], Chest: [-10, 0, 0], Neck: [-4, 0, 0], Head: [-8, -6, 6],
      "UpperArm.L": [-36, 0, -18], "Forearm.L": [-68, 0, 0],
      "UpperArm.R": [-36, 0, 18], "Forearm.R": [-68, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [-8, 0, 0], "mixamorig:Spine2": [-10, 0, 0],
      "mixamorig:Neck": [-4, 0, 0], "mixamorig:Head": [-8, -6, -6],
      "mixamorig:LeftArm": [-28, 0, 32], "mixamorig:LeftForeArm": [0, 0, 68],
      "mixamorig:RightArm": [-28, 0, -32], "mixamorig:RightForeArm": [0, 0, -68],
    },
  },
  {
    id: "surprised",
    title: "Kaget Terkejut",
    icon: "😲",
    category: "Kaget",
    durationSec: 2.8,
    expr: "Alis terangkat tinggi, mata membelalak lebar, mulut menganga huruf O.",
    gesture: "Kepala sentak mundur kaget, kedua tangan merentang refleks.",
    hand: { Buka: 1 },
    mouth: { "Mouth O": 0.92, "Jaw Open": 0.65 },
    face: {
      mood: "fear",
      eyeLookX: 0, eyeLookY: 0.015,
      blinkTopL: 1, blinkTopR: 1,
      blinkBotL: 0.9, blinkBotR: 0.9,
      browLift: 0.028, browTilt: 0.012, browAsym: 0,
      worry: 0.35, tongue: 0, sparkle: 0.45,
    },
    poseHalo: {
      Spine: [-7, 0, 0], Chest: [-8, 0, 0], Neck: [-4, 0, 0], Head: [-11, 0, -4],
      "UpperArm.L": [-24, 0, -28], "Forearm.L": [-46, 0, 0],
      "UpperArm.R": [-24, 0, 28], "Forearm.R": [-46, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [-7, 0, 0], "mixamorig:Spine2": [-8, 0, 0],
      "mixamorig:Neck": [-4, 0, 0], "mixamorig:Head": [-11, 0, 4],
      "mixamorig:LeftArm": [-26, 0, 42], "mixamorig:LeftForeArm": [0, 0, 48],
      "mixamorig:RightArm": [-26, 0, -42], "mixamorig:RightForeArm": [0, 0, -48],
    },
  },
  {
    id: "laugh",
    title: "Tertawa Lepas",
    icon: "😆",
    category: "Gembira",
    durationSec: 3.0,
    expr: "Kelopak senyum lengkung (^ ^), pipi merona cerah, mulut Laugh terbuka lebar.",
    gesture: "Kepala mendongak gembira, bahu terangkat, tangan terbuka ceria.",
    hand: { Buka: 0.9 },
    mouth: { Laugh: 1, "Jaw Open": 0.45, Smile: 0.65 },
    face: {
      mood: "laugh",
      eyesClosed: true,
      blinkTopL: 0, blinkTopR: 0,
      blinkBotL: 0.85, blinkBotR: 0.85,
      browLift: 0.018, browTilt: 0.008, browAsym: 0,
      worry: 0, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [-4, 0, 0], Chest: [-7, 0, 0], Neck: [-5, 0, 0], Head: [-13, 4, -7],
      "UpperArm.L": [-28, 0, -24], "Forearm.L": [-52, 0, 0],
      "UpperArm.R": [-28, 0, 24], "Forearm.R": [-52, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [-4, 0, 0], "mixamorig:Spine2": [-7, 0, 0],
      "mixamorig:Neck": [-5, 0, 0], "mixamorig:Head": [-13, 4, 7],
      "mixamorig:LeftArm": [-24, 0, 36], "mixamorig:LeftForeArm": [0, 0, 56],
      "mixamorig:RightArm": [-24, 0, -36], "mixamorig:RightForeArm": [0, 0, -56],
    },
  },
  {
    id: "starstruck",
    title: "Kagum Berbinar",
    icon: "🤩",
    category: "Gembira",
    durationSec: 3.2,
    expr: "Alis naik antusias, mata besar berbinar dengan kilau putih, senyum lebar ceria.",
    gesture: "Badan condong antusias ke depan, kedua tangan terangkat kagum.",
    hand: { Buka: 0.85 },
    mouth: { Smile: 0.9, "Jaw Mid": 0.45, "Mouth A": 0.35 },
    face: {
      mood: "laugh",
      eyeLookX: 0, eyeLookY: 0.018,
      blinkTopL: 1, blinkTopR: 1,
      blinkBotL: 0.9, blinkBotR: 0.9,
      browLift: 0.02, browTilt: 0.01, browAsym: 0,
      worry: 0, tongue: 0, sparkle: 1,
    },
    poseHalo: {
      Spine: [5, 0, 0], Chest: [7, 0, 0], Neck: [-3, 0, 0], Head: [-8, 0, -6],
      "UpperArm.L": [-36, 0, -16], "Forearm.L": [-66, 0, 0],
      "UpperArm.R": [-36, 0, 16], "Forearm.R": [-66, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [5, 0, 0], "mixamorig:Spine2": [7, 0, 0],
      "mixamorig:Neck": [-3, 0, 0], "mixamorig:Head": [-8, 0, 6],
      "mixamorig:LeftArm": [-28, 0, 28], "mixamorig:LeftForeArm": [0, 0, 68],
      "mixamorig:RightArm": [-28, 0, -28], "mixamorig:RightForeArm": [0, 0, -68],
    },
  },
  {
    id: "shy",
    title: "Malu-Malu",
    icon: "😳",
    category: "Tersenyum",
    durationSec: 3.4,
    expr: "Pipi merona merah muda, tatapan melirik samping, squint lembut dan senyum malu.",
    gesture: "Kepala miring menunduk malu, kedua tangan rapat di depan perut.",
    hand: { Genggam: 0.5 },
    mouth: { Smile: 0.65, "Smirk.L": 0.45 },
    face: {
      mood: "shy",
      eyeLookX: 0.04, eyeLookY: -0.012,
      blinkTopL: 0.78, blinkTopR: 0.78,
      blinkBotL: 0.62, blinkBotR: 0.62,
      squntL: 0.55, squntR: 0.55,
      browLift: 0.006, browTilt: 0.016, browAsym: 0,
      worry: 0.4, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [4, 6, 0], Chest: [5, 8, -4], Neck: [4, 0, 0], Head: [11, -12, -11],
      "UpperArm.L": [-18, 0, 10], "Forearm.L": [-44, 0, 0],
      "UpperArm.R": [-18, 0, -10], "Forearm.R": [-44, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [4, 6, 0], "mixamorig:Spine2": [5, 8, 4],
      "mixamorig:Neck": [4, 0, 0], "mixamorig:Head": [11, -12, 11],
      "mixamorig:LeftArm": [-16, 0, 10], "mixamorig:LeftForeArm": [0, 0, 44],
      "mixamorig:RightArm": [-16, 0, -10], "mixamorig:RightForeArm": [0, 0, -44],
    },
  },
  {
    id: "cheeky_tongue",
    title: "Jahil Melet",
    icon: "😜",
    category: "Jahil",
    durationSec: 3.2,
    expr: "Satu mata mengedip nakal, senyum lebar menggoda sambil menjulurkan lidah.",
    gesture: "Kepala miring jahil bergoyang, kedua tangan naik ceria menggoda.",
    hand: { Buka: 0.75 },
    mouth: { Laugh: 0.65, Smile: 0.75, "Jaw Open": 0.4 },
    face: {
      mood: "laugh",
      eyeLookX: -0.028, eyeLookY: 0.012,
      blinkTopL: 0.12, blinkTopR: 0.92,
      blinkBotL: 0.55, blinkBotR: 0.78,
      squntL: 0.4, squntR: 0.25,
      browLift: 0.014, browTilt: 0.004, browAsym: 0.018,
      worry: 0, tongue: 1, sparkle: 0.4,
    },
    poseHalo: {
      Spine: [4, -4, 4], Chest: [6, -6, 5], Neck: [-3, 0, 5], Head: [-9, 10, 18],
      "UpperArm.L": [-28, 0, -16], "Forearm.L": [-62, 0, 0],
      "UpperArm.R": [-36, 0, 20], "Forearm.R": [-74, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [4, -4, -4], "mixamorig:Spine2": [6, -6, -5],
      "mixamorig:Neck": [-3, 0, -5], "mixamorig:Head": [-9, 10, -18],
      "mixamorig:LeftArm": [-24, 0, 34], "mixamorig:LeftForeArm": [0, 0, 62],
      "mixamorig:RightArm": [-32, 0, -42], "mixamorig:RightForeArm": [0, 0, -76],
    },
  },
  {
    id: "skeptical",
    title: "Curiga / Skeptis",
    icon: "🤨",
    category: "Khawatir",
    durationSec: 3.4,
    expr: "Alis asimetris sebelah terangkat, mata menyipit menatap tajam, senyum miring.",
    gesture: "Kepala sedikit mundur dan miring curiga menatap lawan bicara.",
    hand: {},
    mouth: { "Smirk.R": 0.75, "Mouth MBP": 0.25 },
    face: {
      mood: "neutral",
      eyeLookX: 0.038, eyeLookY: 0.01,
      blinkTopL: 0.56, blinkTopR: 0.88,
      blinkBotL: 0.62, blinkBotR: 0.76,
      browLift: 0.008, browTilt: -0.008, browAsym: -0.028,
      worry: 0, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [-4, 5, 0], Chest: [-5, 6, 3], Neck: [-2, 0, 0], Head: [-5, -12, -10],
      "UpperArm.L": [8, 0, 10], "Forearm.L": [-24, 0, 0],
      "UpperArm.R": [-20, 0, -6], "Forearm.R": [-56, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [-4, 5, 0], "mixamorig:Spine2": [-5, 6, -3],
      "mixamorig:Neck": [-2, 0, 0], "mixamorig:Head": [-5, -12, 10],
      "mixamorig:LeftArm": [14, 0, 8], "mixamorig:LeftForeArm": [0, 0, 24],
      "mixamorig:RightArm": [-18, 0, -12], "mixamorig:RightForeArm": [0, 0, -56],
    },
  },
  {
    id: "confused",
    title: "Bingung Bertanya",
    icon: "😕",
    category: "Khawatir",
    durationSec: 3.4,
    expr: "Alis terangkat bertanya, tatapan melirik ke atas, mulut kecil mengernyit huruf U.",
    gesture: "Kepala miring 18° penuh tanda tanya, tangan kanan terangkat bertanya.",
    hand: { Buka: 0.65 },
    mouth: { "Mouth U": 0.68, Frown: 0.35 },
    face: {
      mood: "fear",
      eyeLookX: -0.032, eyeLookY: 0.03,
      blinkTopL: 0.88, blinkTopR: 0.72,
      blinkBotL: 0.82, blinkBotR: 0.75,
      browLift: 0.015, browTilt: 0.018, browAsym: 0.016,
      worry: 0.65, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [2, 0, 0], Chest: [3, 0, 4], Neck: [2, 0, 4], Head: [4, -6, 17],
      "UpperArm.L": [10, 0, 10], "Forearm.L": [-18, 0, 0],
      "UpperArm.R": [-30, 0, 18], "Forearm.R": [-70, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [2, 0, 0], "mixamorig:Spine2": [3, 0, -4],
      "mixamorig:Neck": [2, 0, -4], "mixamorig:Head": [4, -6, -17],
      "mixamorig:LeftArm": [14, 0, 8], "mixamorig:LeftForeArm": [0, 0, 18],
      "mixamorig:RightArm": [-28, 0, -32], "mixamorig:RightForeArm": [0, 0, -70],
    },
  },
  {
    id: "sleepy",
    title: "Mengantuk Menguap",
    icon: "🥱",
    category: "Mengantuk",
    durationSec: 3.6,
    expr: "Kelopak mata turun sayu berat, mulut menguap lebar lalu menutup pelan.",
    gesture: "Kepala mengangguk berat ke bawah dan bahu lemas mengendur.",
    hand: {},
    mouth: { "Mouth O": 0.72, "Jaw Open": 0.82 },
    face: {
      mood: "neutral",
      eyeLookX: 0, eyeLookY: -0.025,
      blinkTopL: 0.28, blinkTopR: 0.28,
      blinkBotL: 0.56, blinkBotR: 0.56,
      squntL: 0.35, squntR: 0.35,
      browLift: -0.004, browTilt: 0.014, browAsym: 0,
      worry: 0.25, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [6, 0, 0], Chest: [8, 0, 0], Neck: [6, 0, 0], Head: [15, 0, -7],
      "Shoulder.L": [0, 0, 5], "UpperArm.L": [12, 0, 12], "Forearm.L": [-16, 0, 0],
      "Shoulder.R": [0, 0, -5], "UpperArm.R": [12, 0, -12], "Forearm.R": [-16, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [6, 0, 0], "mixamorig:Spine2": [8, 0, 0],
      "mixamorig:Neck": [6, 0, 0], "mixamorig:Head": [15, 0, 7],
      "mixamorig:LeftArm": [16, 0, 8], "mixamorig:LeftForeArm": [0, 0, 16],
      "mixamorig:RightArm": [16, 0, -8], "mixamorig:RightForeArm": [0, 0, -16],
    },
  },
  {
    id: "dizzy",
    title: "Pusing Oleng",
    icon: "😵‍💫",
    category: "Pusing",
    durationSec: 3.4,
    expr: "Bola mata berputar melingkar, kelopak sayu tidak sinkron, mulut bergelombang.",
    gesture: "Kepala dan badan oleng kiri-kanan seolah kehilangan keseimbangan.",
    hand: { Buka: 0.6 },
    mouth: { Quiver: 0.8, "Mouth E": 0.45 },
    face: {
      mood: "fear",
      eyeLookX: 0.045, eyeLookY: 0.032,
      blinkTopL: 0.45, blinkTopR: 0.72,
      blinkBotL: 0.62, blinkBotR: 0.75,
      browLift: 0.008, browTilt: 0.015, browAsym: -0.018,
      worry: 0.75, tongue: 0, sparkle: 0,
    },
    poseHalo: {
      Spine: [0, 0, 7], Chest: [0, 0, 9], Neck: [0, 0, 5], Head: [-4, 10, 14],
      "UpperArm.L": [-16, 0, -24], "Forearm.L": [-34, 0, 0],
      "UpperArm.R": [-16, 0, 24], "Forearm.R": [-34, 0, 0],
    },
    poseMixamo: {
      "mixamorig:Spine": [0, 0, -7], "mixamorig:Spine2": [0, 0, -9],
      "mixamorig:Neck": [0, 0, -5], "mixamorig:Head": [-4, 10, -14],
      "mixamorig:LeftArm": [-16, 0, 34], "mixamorig:LeftForeArm": [0, 0, 34],
      "mixamorig:RightArm": [-16, 0, -34], "mixamorig:RightForeArm": [0, 0, -34],
    },
  },
];

function scalePose(poseObj, factor, sway = 0, swayAxes = {}) {
  const out = {};
  for (const [k, deg] of Object.entries(poseObj || {})) {
    const add = swayAxes[k] || [0, 0, 0];
    out[k] = [
      deg[0] * factor + sway * add[0],
      deg[1] * factor + sway * add[1],
      deg[2] * factor + sway * add[2],
    ];
  }
  return out;
}

/**
 * Evaluate a 3-phase (Sebelum -> Puncak -> Pulih) Naoki expression at normalized u01 in [0, 1].
 */
export function evaluateNaokiExpressionScene(id, u01 = 0.48, durationSec = null) {
  const sample = NAOKI_EXPRESSIONS.find((s) => s.id === id) || NAOKI_EXPRESSIONS[0];
  const u = clamp01(Number(u01) || 0);
  const dur = Number(durationSec) || sample.durationSec || 3.2;

  const up = smootherstep(u / 0.24);
  const down = 1 - smootherstep((u - 0.76) / 0.24);
  const peak = u < 0.24 ? up : u > 0.76 ? down : 1.0;

  let phaseKey = "puncak";
  let phaseLabel = "Puncak";
  if (u < 0.22) {
    phaseKey = "sebelum";
    phaseLabel = "Sebelum";
  } else if (u > 0.76) {
    phaseKey = "pulih";
    phaseLabel = "Pulih";
  }

  const bell = peak;
  const wave = bell * Math.sin(u * Math.PI * 6);
  const fastTremble = bell * Math.sin(u * Math.PI * 18);

  const f = sample.face || {};
  const lerp1 = (a, b) => a + (b - a) * bell;

  let eyeLookX = (f.eyeLookX ?? 0) * bell;
  let eyeLookY = (f.eyeLookY ?? 0) * bell;
  if (sample.id === "dizzy") {
    const ang = u * Math.PI * 4;
    eyeLookX = 0.045 * bell * Math.cos(ang);
    eyeLookY = 0.032 * bell * Math.sin(ang);
  } else if (sample.id === "fear") {
    eyeLookX += 0.014 * fastTremble;
  }

  const face = {
    mood: f.mood || "neutral",
    intensity: bell,
    eyeLookX,
    eyeLookY,
    eyesClosed: Boolean(f.eyesClosed) && bell > 0.55,
    blinkTopL: lerp1(1, f.blinkTopL ?? 1),
    blinkTopR: lerp1(1, f.blinkTopR ?? 1),
    blinkBotL: lerp1(0.9, f.blinkBotL ?? 0.9),
    blinkBotR: lerp1(0.9, f.blinkBotR ?? 0.9),
    squntL: (f.squntL ?? 0) * bell,
    squntR: (f.squntR ?? 0) * bell,
    browLift: (f.browLift ?? 0) * bell,
    browTilt: (f.browTilt ?? 0) * bell,
    browAsym: (f.browAsym ?? 0) * bell,
    worry: (f.worry ?? 0) * bell,
    tongue: (f.tongue ?? 0) * bell,
    sparkle: (f.sparkle ?? 0) * bell,
  };

  let mouthFactor = bell;
  if (sample.id === "sleepy") {
    // Open wide into a yawn mid-peak, then settle softly
    mouthFactor = clamp01(bell * Math.sin(clamp01((u - 0.14) / 0.72) * Math.PI) * 1.15);
  } else if (sample.id === "cry" || sample.id === "laugh") {
    mouthFactor = clamp01(bell * (0.85 + 0.15 * Math.sin(u * Math.PI * 8)));
  }

  const mouth = {};
  for (const [k, v] of Object.entries(sample.mouth || {})) {
    mouth[k] = v * mouthFactor;
  }

  const hand = {};
  for (const [k, v] of Object.entries(sample.hand || {})) {
    hand[k] = v * bell;
  }

  let sway = wave;
  let swayHalo = { Head: [0, 0, 5], Chest: [0, 0, 2] };
  let swayMixamo = { "mixamorig:Head": [0, 0, -5], "mixamorig:Spine2": [0, 0, -2] };
  if (sample.id === "fear") {
    sway = fastTremble;
    swayHalo = { Head: [0, 3, 2], Chest: [0, 2, 1.5], "UpperArm.L": [2, 0, 0], "UpperArm.R": [2, 0, 0] };
    swayMixamo = { "mixamorig:Head": [0, 3, -2], "mixamorig:Spine2": [0, 2, -1.5] };
  } else if (sample.id === "cry" || sample.id === "laugh") {
    sway = Math.sin(u * Math.PI * 8) * bell;
    swayHalo = { Chest: [3.5, 0, 0], Head: [3.5, 0, 3], "UpperArm.L": [4, 0, 0], "UpperArm.R": [4, 0, 0] };
    swayMixamo = { "mixamorig:Spine2": [3.5, 0, 0], "mixamorig:Head": [3.5, 0, -3] };
  } else if (sample.id === "dizzy") {
    sway = Math.sin(u * Math.PI * 4) * bell;
    swayHalo = { Spine: [0, 0, 8], Chest: [0, 0, 10], Head: [4, 8, 12] };
    swayMixamo = { "mixamorig:Spine": [0, 0, -8], "mixamorig:Spine2": [0, 0, -10], "mixamorig:Head": [4, 8, -12] };
  }

  return {
    sample,
    envelope: { phaseKey, phaseLabel, peak, durationSec: dur },
    face,
    mouth,
    hand,
    bonesHalo: scalePose(sample.poseHalo, bell, sway, swayHalo),
    bonesMixamo: scalePose(sample.poseMixamo, bell, sway, swayMixamo),
  };
}

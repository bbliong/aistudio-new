import {ROOM_PLATES, RoomPlateId} from './catalog';

export type RoomPovId = 'front' | 'reverse' | 'side' | 'corner';

export interface RoomPovDef {
  id: RoomPovId;
  shortLabel: string;
  label: string;
  description: string;
  url: string;
  /** True when calibrated 3D hybrid furniture or POV 3D accessories align with this plate */
  supportsHybridProps: boolean;
}

export const ROOM_POV_ORDER: readonly RoomPovId[] = ['front', 'reverse', 'side', 'corner'] as const;

export const ROOM_POV_SHORT_LABELS: Record<RoomPovId, string> = {
  front: 'Depan',
  reverse: 'Balik',
  side: 'Samping',
  corner: 'Pojok',
};

interface RoomPovTextMeta {
  front: [label: string, desc: string];
  reverse: [label: string, desc: string];
  side: [label: string, desc: string];
  corner: [label: string, desc: string];
}

const FLAGSHIP_RASTER_POV_URLS: Partial<Record<RoomPlateId, Partial<Record<Exclude<RoomPovId, 'front'>, string>>>> = {
  living_stairs: {
    reverse: '/src/assets/images/living_stairs_pov_reverse_1797651173530.jpg',
    side: '/src/assets/images/living_stairs_pov_side_1797651174701.jpg',
    corner: '/src/assets/images/living_stairs_pov_corner_1797651176826.jpg',
  },
  living_sofa: {
    reverse: '/src/assets/images/living_sofa_pov_reverse_1797661719109.jpg',
    side: '/src/assets/images/living_sofa_pov_side_1797661718816.jpg',
    corner: '/src/assets/images/living_sofa_pov_corner_1797661721978.jpg',
  },
  bedroom_cozy: {
    reverse: '/src/assets/images/bedroom_cozy_pov_reverse_1797657972642.jpg',
    side: '/src/assets/images/bedroom_cozy_pov_side_1797657969366.jpg',
    corner: '/src/assets/images/bedroom_cozy_pov_corner_1797657971131.jpg',
  },
  naoki_bedroom: {
    reverse: '/src/assets/images/naoki_bedroom_reverse_1797844326640.jpg',
    side: '/src/assets/images/naoki_bedroom_side_1797844320891.jpg',
    corner: '/src/assets/images/naoki_bedroom_corner_1797844323641.jpg',
  },
  kitchen_sunny: {
    reverse: '/src/assets/images/kitchen_sunny_pov_reverse_1797651177745.jpg',
    side: '/src/assets/images/kitchen_sunny_pov_side_1797651180172.jpg',
    corner: '/src/assets/images/kitchen_sunny_pov_corner_1797651177822.jpg',
  },
  bathroom_pastel: {
    reverse: '/src/assets/images/bathroom_pastel_pov_reverse_1797661716285.jpg',
    side: '/src/assets/images/bathroom_pastel_pov_side_1797661717922.jpg',
    corner: '/src/assets/images/bathroom_pastel_pov_corner_1797661718206.jpg',
  },
  school_classroom: {
    reverse: '/src/assets/images/school_classroom_pov_reverse_1797657963301.jpg',
    side: '/src/assets/images/school_classroom_pov_side_1797657966230.jpg',
    corner: '/src/assets/images/school_classroom_pov_corner_1797657966878.jpg',
  },
  hospital_room: {
    reverse: '/src/assets/images/hospital_room_pov_reverse_1797661722644.jpg',
    side: '/src/assets/images/hospital_room_pov_side_1797661724460.jpg',
    corner: '/src/assets/images/hospital_room_pov_corner_1797661723204.jpg',
  },
  city_street: {
    reverse: '/src/assets/images/city_street_pov_reverse_1797661727122.jpg',
    side: '/src/assets/images/city_street_pov_side_1797661729588.jpg',
    corner: '/src/assets/images/city_street_pov_corner_1797661730264.jpg',
  },
  fire_station: {
    reverse: '/src/assets/images/fire_station_pov_reverse_1797661765265.jpg',
    side: '/src/assets/images/fire_station_pov_side_1797661765477.jpg',
    corner: '/src/assets/images/fire_station_pov_corner_1797661766009.jpg',
  },
  police_station: {
    reverse: '/src/assets/images/police_station_pov_reverse_1797661768931.jpg',
    side: '/src/assets/images/police_station_pov_side_1797661768976.jpg',
    corner: '/src/assets/images/police_station_pov_corner_1797661768894.jpg',
  },
  bakery_cafe: {
    reverse: '/src/assets/images/bakery_cafe_pov_reverse_1797661771629.jpg',
    side: '/src/assets/images/bakery_cafe_pov_side_1797661773897.jpg',
    corner: '/src/assets/images/bakery_cafe_pov_corner_1797661771122.jpg',
  },
  supermarket_mart: {
    reverse: '/src/assets/images/supermarket_mart_pov_reverse_1797661776423.jpg',
    side: '/src/assets/images/supermarket_mart_pov_side_1797661774531.jpg',
    corner: '/src/assets/images/supermarket_mart_pov_corner_1797661774323.jpg',
  },
  library_bookshop: {
    reverse: '/src/assets/images/library_bookshop_pov_reverse_1797661807171.jpg',
    side: '/src/assets/images/library_bookshop_pov_side_1797661807106.jpg',
    corner: '/src/assets/images/library_bookshop_pov_corner_1797661809674.jpg',
  },
  playground_sunny: {
    reverse: '/src/assets/images/playground_sunny_pov_reverse_1797661810319.jpg',
    side: '/src/assets/images/playground_sunny_pov_side_1797661811234.jpg',
    corner: '/src/assets/images/playground_sunny_pov_corner_1797661810402.jpg',
  },
  gym_pastel: {
    reverse: '/src/assets/images/gym_pastel_pov_reverse_1797661812783.jpg',
    side: '/src/assets/images/gym_pastel_pov_side_1797661813445.jpg',
    corner: '/src/assets/images/gym_pastel_pov_corner_1797661813690.jpg',
  },
  pool_sunny: {
    reverse: '/src/assets/images/pool_sunny_pov_reverse_1797661818419.jpg',
    side: '/src/assets/images/pool_sunny_pov_side_1797661819112.jpg',
    corner: '/src/assets/images/pool_sunny_pov_corner_1797661818808.jpg',
  },
  beach_pier: {
    reverse: '/src/assets/images/beach_pier_pov_reverse_1797661855158.jpg',
    side: '/src/assets/images/beach_pier_pov_side_1797661856737.jpg',
    corner: '/src/assets/images/beach_pier_pov_corner_1797661857139.jpg',
  },
  studio_sunlit: {
    reverse: '/src/assets/images/studio_sunlit_pov_reverse_1797661859628.jpg',
    side: '/src/assets/images/studio_sunlit_pov_side_1797661858876.jpg',
    corner: '/src/assets/images/studio_sunlit_pov_corner_1797661859295.jpg',
  },
  house_treehouse: {
    reverse: '/src/assets/images/house_treehouse_pov_reverse_1797661863062.jpg',
    side: '/src/assets/images/house_treehouse_pov_side_1797661864947.jpg',
    corner: '/src/assets/images/house_treehouse_pov_corner_1797661862169.jpg',
  },
  house_tatami: {
    reverse: '/src/assets/images/house_tatami_pov_reverse_1797662740338.jpg',
    side: '/src/assets/images/house_tatami_pov_side_1797661865587.jpg',
    corner: '/src/assets/images/house_tatami_pov_corner_1797661868239.jpg',
  },
  station_train: {
    reverse: '/src/assets/images/station_train_pov_reverse_1797662788141.jpg',
    side: '/src/assets/images/station_train_pov_side_1797662787865.jpg',
    corner: '/src/assets/images/station_train_pov_corner_1797667576765.jpg',
  },
  night_market: {
    reverse: '/src/assets/images/night_market_pov_reverse_1797664103081.jpg',
    side: '/src/assets/images/night_market_pov_side_1797662791475.jpg',
    corner: '/src/assets/images/night_market_pov_corner_1797662789975.jpg',
  },
  cinema_retro: {
    reverse: '/src/assets/images/cinema_retro_pov_reverse_1797667577250.jpg',
    side: '/src/assets/images/cinema_retro_pov_side_1797667574923.jpg',
    corner: '/src/assets/images/cinema_retro_pov_corner_1797667578791.jpg',
  },
  museum_dino: {
    reverse: '/src/assets/images/museum_dino_pov_reverse_1797667576987.jpg',
    side: '/src/assets/images/museum_dino_pov_side_1797667576931.jpg',
    corner: '/src/assets/images/museum_dino_pov_corner_1797667613589.jpg',
  },
  camp_meadow: {
    reverse: '/src/assets/images/camp_meadow_pov_reverse_1797667615195.jpg',
    side: '/src/assets/images/camp_meadow_pov_side_1797667617453.jpg',
    corner: '/src/assets/images/camp_meadow_pov_corner_1797667617109.jpg',
  },
  farm_barn: {
    reverse: '/src/assets/images/farm_barn_pov_reverse_1797667619540.jpg',
    side: '/src/assets/images/farm_barn_pov_side_1797667619706.jpg',
    corner: '/src/assets/images/farm_barn_pov_corner_1797667643040.jpg',
  },
  lighthouse_cliff: {
    reverse: '/src/assets/images/lighthouse_cliff_pov_reverse_1797667648659.jpg',
    side: '/src/assets/images/lighthouse_cliff_pov_side_1797667646316.jpg',
    corner: '/src/assets/images/lighthouse_cliff_pov_corner_1797667647137.jpg',
  },
  botanical_park: {
    reverse: '/src/assets/images/botanical_park_pov_reverse_1797667651332.jpg',
    side: '/src/assets/images/botanical_park_pov_side_1797667651919.jpg',
    corner: '/src/assets/images/botanical_park_pov_corner_1797667685300.jpg',
  },
  house_grandma: {
    reverse: '/src/assets/images/house_grandma_pov_reverse_1797667688737.jpg',
    side: '/src/assets/images/house_grandma_pov_side_1797667688570.jpg',
    corner: '/src/assets/images/house_grandma_pov_corner_1797667690037.jpg',
  },
  house_villa_bali: {
    reverse: '/src/assets/images/house_villa_bali_pov_reverse_1797667725948.jpg',
    side: '/src/assets/images/house_villa_bali_pov_side_1797667727363.jpg',
    corner: '/src/assets/images/house_villa_bali_pov_corner_1797667728622.jpg',
  },
  house_cabin_pine: {
    reverse: '/src/assets/images/house_cabin_pine_pov_reverse_1797667729986.jpg',
    side: '/src/assets/images/house_cabin_pine_pov_side_1797667732364.jpg',
    corner: '/src/assets/images/house_cabin_pine_pov_corner_1797667761719.jpg',
  },
  house_attic_loft: {
    reverse: '/src/assets/images/house_attic_loft_pov_reverse_1797667762478.jpg',
    side: '/src/assets/images/house_attic_loft_pov_side_1797667763353.jpg',
    corner: '/src/assets/images/house_attic_loft_pov_corner_1797667792940.jpg',
  },
  house_beach_bungalow: {
    reverse: '/src/assets/images/house_beach_bungalow_pov_reverse_1797667795932.jpg',
    side: '/src/assets/images/house_beach_bungalow_pov_side_1797667798165.jpg',
    corner: '/src/assets/images/house_beach_bungalow_pov_corner_1797667801008.jpg',
  },
  house_greenhouse: {
    reverse: '/src/assets/images/house_greenhouse_pov_reverse_1797667801033.jpg',
    side: '/src/assets/images/house_greenhouse_pov_side_1797667828663.jpg',
    corner: '/src/assets/images/house_greenhouse_pov_corner_1797667830216.jpg',
  },
  clinic_vet: {
    reverse: '/src/assets/images/clinic_vet_pov_reverse_1797667831409.jpg',
    side: '/src/assets/images/clinic_vet_pov_side_1797667833762.jpg',
    corner: '/src/assets/images/clinic_vet_pov_corner_1797667833850.jpg',
  },
  music_studio: {
    reverse: '/src/assets/images/music_studio_pov_reverse_1797667865245.jpg',
    side: '/src/assets/images/music_studio_pov_side_1797667867470.jpg',
    corner: '/src/assets/images/music_studio_pov_corner_1797667869507.jpg',
  },
  toy_workshop: {
    reverse: '/src/assets/images/toy_workshop_pov_reverse_1797667871145.jpg',
    side: '/src/assets/images/toy_workshop_pov_side_1797667902864.jpg',
    corner: '/src/assets/images/toy_workshop_pov_corner_1797667902732.jpg',
  },
  ice_cream_parlor: {
    reverse: '/src/assets/images/ice_cream_parlor_pov_reverse_1797667908230.jpg',
    side: '/src/assets/images/ice_cream_parlor_pov_side_1797667908651.jpg',
    corner: '/src/assets/images/ice_cream_parlor_pov_corner_1797667910008.jpg',
  },
  rainbow_dino_interior: {
    reverse: '/src/assets/images/rainbow_dino_arena_reverse_1798001189175.jpg',
  },
  mountain_fortress_interior: {
    reverse: '/src/assets/images/mountain_fortress_interior_reverse_1797997766268.jpg',
  },
  sunset_harbor_interior: {
    reverse: '/src/assets/images/sunset_harbor_interior_reverse_1797997767153.jpg',
  },
};

const ROOM_POV_META: Record<RoomPlateId, RoomPovTextMeta> = {
  living_stairs: {
    front: ['Pintu & Tangga', 'Sudut utama menghadap pintu lengkung, tangga oak & sofa L 3D'],
    reverse: ['Jendela & Rak TV', 'Sudut balik 180° menghadap jendela taman, TV pastel & galeri dinding'],
    side: ['Koridor Taman', 'Sudut samping 90° menghadap pintu teras taman, rak buku & lorong'],
    corner: ['Sudut Baca', 'Sudut pojok hangat dengan bangku jendela bantal & lampu rotan'],
  },
  living_sofa: {
    front: ['Ruang Utama', 'Sudut utama ruang keluarga pastel menghadap jendela & sofa 3D'],
    reverse: ['Dinding TV', 'Sudut balik 180° menghadap kredenza kayu, TV retro & tanaman'],
    side: ['Koridor Buku', 'Sudut samping 90° menghadap rak cerita & pintu lengkung'],
    corner: ['Pojok Santai', 'Sudut pojok jendela bantal hangat untuk adegan obrolan dekat'],
  },
  bedroom_cozy: {
    front: ['Kasur & Tangga', 'Sudut utama kamar tidur loteng menghadap kasur 3D & tangga terakota'],
    reverse: ['Lemari & Mainan', 'Sudut balik 180° menghadap lemari mint, peti mainan, pintu & jendela kanan'],
    side: ['Bangku Jendela', 'Sudut samping 90° menghadap bangku jendela bantal pelangi & tepi loteng'],
    corner: ['Pojok Tangga Loteng', 'Sudut pojok karpet balok mainan & rak buku segitiga di bawah tangga'],
  },
  naoki_bedroom: {
    front: ['Pintu Besar & Mainan', 'Sudut utama kamar Naoki menghadap pintu kayu besar, perosotan, dapur mainan, rak boneka & kasur biru'],
    reverse: ['Meja Gambar & Tenda', 'Sudut balik 180° menghadap meja mewarnai, tenda baca biru & peti mainan'],
    side: ['Jendela & Kasur Naoki', 'Sudut samping 90° menghadap jendela cerah, kasur selimut biru & lampu bintang'],
    corner: ['Pojok Kolam Bola', 'Sudut pojok kolam bola warna-warni, beanbag krem & rel kereta kayu'],
  },
  kitchen_sunny: {
    front: ['Wastafel & Meja', 'Sudut utama dapur cerah menghadap kabinet 3D & meja makan'],
    reverse: ['Meja Sarapan', 'Sudut balik 180° menghadap jendela gingham & kursi sarapan'],
    side: ['Kulkas & Bumbu', 'Sudut samping 90° menghadap kulkas mint, keramik kuning & rak bumbu'],
    corner: ['Pojok Pantri', 'Sudut pojok rak pantri selai, jendela herba & keranjang roti'],
  },
  bathroom_pastel: {
    front: ['Bak Mandi', 'Sudut utama kamar mandi menghadap bak berbusa & lemari 3D'],
    reverse: ['Meja Wastafel', 'Sudut balik menghadap cermin oval wastafel, rak handuk & jendela'],
    side: ['Tirai Mandi', 'Sudut samping dinding keramik mint, tirai mandi & pintu kamar mandi'],
    corner: ['Pojok Linen', 'Sudut pojok lemari handuk mint, bangku kayu & jendela buram'],
  },
  school_classroom: {
    front: ['Papan Tulis', 'Sudut utama kelas menghadap papan tulis hijau, bendera ABC & loker 3D'],
    reverse: ['Loker Tas & Karya', 'Sudut balik 180° menghadap rak tas siswa, papan karya krayon, jendela kanan & pintu kiri'],
    side: ['Jendela Taman', 'Sudut samping 90° menghadap jendela kelas cerah, rak alat warna & tepi papan tulis'],
    corner: ['Pojok Baca & Lukis', 'Sudut pojok karpet baca bundar, rak buku bergambar, easel lukis & pintu lorong'],
  },
  hospital_room: {
    front: ['Ranjang Rawat', 'Sudut utama ruang rawat pastel menghadap ranjang & lemari obat 3D'],
    reverse: ['Jendela Taman', 'Sudut balik menghadap jendela cerah, TV kamar & tanaman'],
    side: ['Sisi Lorong', 'Sudut samping pintu ruang rawat, rak buku & jendela'],
    corner: ['Pojok Keluarga', 'Sudut pojok bangku tunggu empuk untuk penjenguk'],
  },
  city_street: {
    front: ['Jalan Utama', 'Sudut utama jalan kota menghadap mobil 3D & halte'],
    reverse: ['Deretan Toko', 'Sudut balik menghadap fasad toko roti, kafe & toko pastel'],
    side: ['Trotoar & Halte', 'Sudut samping menyusuri trotoar, lampu jalan & papan halte'],
    corner: ['Pojok Kafe Jalan', 'Sudut pojok persimpangan kafe bunga & bangku taman'],
  },
  fire_station: {
    front: ['Garasi Truk', 'Sudut utama pos pemadam menghadap truk merah & kompartemen 3D'],
    reverse: ['Meja Panggilan', 'Sudut balik menghadap meja siaga, rak helm & jendela'],
    side: ['Koridor Pos', 'Sudut samping pintu garasi, rak peralatan & jendela'],
    corner: ['Pojok Istirahat', 'Sudut pojok bangku kru pemadam & lampu gantung hangat'],
  },
  police_station: {
    front: ['Meja Piket', 'Sudut utama kantor polisi menghadap meja piket, loker & bangku 3D'],
    reverse: ['Konter Laporan', 'Sudut balik menghadap papan komunitas, konter & rak berkas'],
    side: ['Koridor Kantor', 'Sudut samping pintu masuk, rak arsip & jendela cerah'],
    corner: ['Pojok Tunggu', 'Sudut pojok bangku tunggu nyaman di dekat jendela'],
  },
  bakery_cafe: {
    front: ['Etalase Kue', 'Sudut utama toko roti menghadap etalase 3D & meja kafe'],
    reverse: ['Bar Espresso', 'Sudut balik menghadap meja kasir, menu dinding & rak roti'],
    side: ['Sisi Kafe', 'Sudut samping jendela jalan, rak kue & pintu lengkung kafe'],
    corner: ['Pojok Teh Sore', 'Sudut pojok sofa jendela hangat untuk menikmati kue'],
  },
  supermarket_mart: {
    front: ['Lorong Kasir', 'Sudut utama supermarket menghadap kasir, kulkas & troli 3D'],
    reverse: ['Konter Segar', 'Sudut balik menghadap konter buah segar & rak belanja'],
    side: ['Lorong Belanja', 'Sudut samping rak camilan, jendela depan & pintu masuk'],
    corner: ['Pojok Promosi', 'Sudut pojok area santai & jendela pajangan supermarket'],
  },
  library_bookshop: {
    front: ['Rak Utama', 'Sudut utama perpustakaan menghadap beanbag & lemari cerita 3D'],
    reverse: ['Jendela Baca', 'Sudut balik menghadap jendela lengkung tinggi & rak buku kembar'],
    side: ['Lorong Buku', 'Sudut samping rak buku tinggi, jendela & pintu ruang baca'],
    corner: ['Pojok Cerita', 'Sudut pojok bangku jendela bantal & lampu baca hangat'],
  },
  playground_sunny: {
    front: ['Perosotan', 'Sudut utama taman bermain menghadap perosotan & bangku 3D'],
    reverse: ['Area Ayunan', 'Sudut balik menghadap ayunan pastel & pepohonan rindang'],
    side: ['Benteng Main', 'Sudut samping rumah panjat, seluncuran & bangku taman'],
    corner: ['Pojok Bak Pasir', 'Sudut pojok pohon teduh & bak pasir istana mainan'],
  },
  gym_pastel: {
    front: ['Area Latihan', 'Sudut utama ruang gym menghadap treadmill, bangku & loker 3D'],
    reverse: ['Jendela Cermin', 'Sudut balik menghadap jendela besar & rak perlengkapan'],
    side: ['Koridor Gym', 'Sudut samping rak matras, jendela & pintu studio'],
    corner: ['Pojok Peregangan', 'Sudut pojok bangku istirahat & jendela matahari'],
  },
  pool_sunny: {
    front: ['Tepi Kolam', 'Sudut utama kolam renang 3D beriak & kursi santai'],
    reverse: ['Gazebo Kolam', 'Sudut balik menghadap rumah cabana, ban donat & air jernih'],
    side: ['Deret Payung', 'Sudut samping tepian kolam berpayung kuning & biru toska'],
    corner: ['Pojok Cabana', 'Sudut pojok kursi santai teduh di samping tenda pantai'],
  },
  beach_pier: {
    front: ['Pantai & Dermaga', 'Sudut utama pantai pasir emas menghadap payung & cooler 3D'],
    reverse: ['Kios Papan Selancar', 'Sudut balik dari pantai menghadap kios kayu, selancar & palem'],
    side: ['Garis Ombak', 'Sudut samping menyusuri ombak toska, tiang dermaga & payung'],
    corner: ['Pojok Ayunan Pantai', 'Sudut pojok hammock santai di tepi laut biru'],
  },
  studio_sunlit: {
    front: ['Panggung Utama', 'Sudut utama panggung studio cerah berlantai kayu terbuka'],
    reverse: ['Belakang Studio', 'Sudut balik menghadap jendela studio & rak properti'],
    side: ['Koridor Studio', 'Sudut samping pintu masuk studio, jendela & rak'],
    corner: ['Pojok Istirahat', 'Sudut pojok bangku santai & lampu studio hangat'],
  },
  house_treehouse: {
    front: ['Kabin Pohon', 'Sudut utama rumah pohon rimba menghadap jendela & peti 3D'],
    reverse: ['Jendela Kanopi', 'Sudut balik menghadap jendela kanopi hijau & rak petualang'],
    side: ['Sisi Dinding Kayu', 'Sudut samping dinding kayu log, rak buku & pintu lengkung'],
    corner: ['Pojok Pengintai', 'Sudut pojok bangku rimba & jendela pemandangan hutan'],
  },
  house_tatami: {
    front: ['Ruang Shoji', 'Sudut utama ruang tatami menghadap pintu shoji & zabuton 3D'],
    reverse: ['Taman Bambu', 'Sudut balik menghadap jendela taman & rak teh tradisional'],
    side: ['Lorong Tatami', 'Sudut samping jendela shoji, rak keramik & pintu masuk'],
    corner: ['Pojok Minum Teh', 'Sudut pojok bangku jendela hangat & lampu kertas'],
  },
  house_grandma: {
    front: ['Pendopo Joglo', 'Sudut utama rumah nenek menghadap dipan batik & bufet jati 3D'],
    reverse: ['Ruang Keluarga', 'Sudut balik menghadap jendela taman, TV klasik & lukisan'],
    side: ['Lorong Gebyok', 'Sudut samping lemari jati, jendela & pintu lengkung'],
    corner: ['Pojok Nenek', 'Sudut pojok kursi jendela berbantal hangat & lampu gantung'],
  },
  house_villa_bali: {
    front: ['Pelengkung Vila', 'Sudut utama vila tropis menghadap daybed rotan & kabinet 3D'],
    reverse: ['Taman Kamboja', 'Sudut balik menghadap jendela lengkung taman & rak tropis'],
    side: ['Koridor Terbuka', 'Sudut samping pelengkung batu, jendela taman & tanaman'],
    corner: ['Pojok Santai Vila', 'Sudut pojok bangku bantal toska & cahaya matahari pagi'],
  },
  house_cabin_pine: {
    front: ['Perapian Kabin', 'Sudut utama kabin pinus menghadap perapian, sofa & peti 3D'],
    reverse: ['Dinding Log & TV', 'Sudut balik menghadap jendela pinus, kredenza kayu & tanaman'],
    side: ['Koridor Pinus', 'Sudut samping dinding kayu log, rak buku & pintu kabin'],
    corner: ['Pojok Hangat', 'Sudut pojok bangku tartan berbantal & lampu kabin'],
  },
  house_attic_loft: {
    front: ['Jendela Bintang', 'Sudut utama loteng bintang menghadap beanbag & koper antik 3D'],
    reverse: ['Langit Malam', 'Sudut balik menghadap jendela langit malam, TV retro & galeri'],
    side: ['Koridor Loteng', 'Sudut samping jendela bintang, rak buku & pintu loteng'],
    corner: ['Pojok Teleskop', 'Sudut pojok bangku bantal lavender di bawah jendela malam'],
  },
  house_beach_bungalow: {
    front: ['Beranda Laut', 'Sudut utama rumah pantai menghadap sofa linen & peti bahari 3D'],
    reverse: ['Jendela Ombak', 'Sudut balik menghadap jendela laut biru, kredenza & bingkai'],
    side: ['Koridor Pesisir', 'Sudut samping jendela laut, rak kerang & pintu beranda'],
    corner: ['Pojok Bahari', 'Sudut pojok bangku jendela toska menghadap ombak cerah'],
  },
  house_greenhouse: {
    front: ['Konservatori', 'Sudut utama rumah kaca bunga menghadap bangku & lemari kebun 3D'],
    reverse: ['Dinding Kaca', 'Sudut balik penuh cahaya menghadap jendela taman & rak tanaman'],
    side: ['Lorong Bunga', 'Sudut samping deretan kaca patri, rak pot & pintu kebun'],
    corner: ['Pojok Botani', 'Sudut pojok bangku bantal hijau dikelilingi tanaman rimbun'],
  },
  station_train: {
    front: ['Peron Utama', 'Sudut utama peron stasiun klasik menghadap jam & bangku 3D'],
    reverse: ['Gedung Tiket', 'Sudut balik menghadap fasad stasiun mint, jam besar & pintu tiket'],
    side: ['Kereta Tiba', 'Sudut samping rel dengan kereta pastel klasik melintas di peron'],
    corner: ['Pojok Loket', 'Sudut pojok loket karcis & bangku tunggu bagasi'],
  },
  clinic_vet: {
    front: ['Meja Periksa', 'Sudut utama klinik hewan menghadap meja bantal & lemari obat 3D'],
    reverse: ['Resepsionis Klinik', 'Sudut balik menghadap konter pendaftaran, rak & jendela taman'],
    side: ['Koridor Klinik', 'Sudut samping jendela mint, rak buku hewan & pintu periksa'],
    corner: ['Pojok Tunggu Hewan', 'Sudut pojok bangku nyaman untuk pemilik & hewan kesayangan'],
  },
  night_market: {
    front: ['Jalan Lentera', 'Sudut utama pasar malam menghadap lampion & bangku kedai 3D'],
    reverse: ['Deret Kedai Jajanan', 'Sudut balik menghadap tiga kedai kuliner hangat berkanopi'],
    side: ['Gang Ramen', 'Sudut samping menyusuri tirai noren & lampion gantung'],
    corner: ['Pojok Lampion', 'Sudut pojok kedai camilan malam & bangku santai'],
  },
  cinema_retro: {
    front: ['Layar & Kursi', 'Sudut utama bioskop retro menghadap kursi beludru & popcorn 3D'],
    reverse: ['Ruang Proyektor', 'Sudut balik 180° menghadap jendela proyektor menyala & poster film'],
    side: ['Lorong Marquee', 'Sudut samping lampu HALO CINEMA, poster & pintu masuk teater'],
    corner: ['Pojok VIP', 'Sudut pojok bangku beludru mawar & lampu gantung retro'],
  },
  music_studio: {
    front: ['Ruang Rekaman', 'Sudut utama studio musik menghadap sofa studio & loker alat 3D'],
    reverse: ['Meja Mixing', 'Sudut balik menghadap konsol rekaman, jendela & rak piringan'],
    side: ['Koridor Akustik', 'Sudut samping panel kayu hangat, rak instrumen & pintu studio'],
    corner: ['Pojok Akustik', 'Sudut pojok bangku latihan santai & lampu studio hangat'],
  },
  toy_workshop: {
    front: ['Meja Pengrajin', 'Sudut utama bengkel mainan menghadap bangku kerja & lemari 3D'],
    reverse: ['Konter Perakitan', 'Sudut balik menghadap meja rakit robot, papan ide & rak suku cadang'],
    side: ['Lorong Mainan', 'Sudut samping jendela bengkel, rak kayu penuh mainan & pintu'],
    corner: ['Pojok Desain', 'Sudut pojok bangku inspirasi & rak koleksi mainan'],
  },
  ice_cream_parlor: {
    front: ['Booth Gelato', 'Sudut utama kedai es krim menghadap sofa booth & freezer 3D'],
    reverse: ['Bar Wafel', 'Sudut balik menghadap konter es krim stroberi, menu & rak topping'],
    side: ['Koridor Manis', 'Sudut samping jendela pastel, rak wafel & pintu kedai'],
    corner: ['Pojok Sundae', 'Sudut pojok bangku jendela merah muda untuk menikmati es krim'],
  },
  camp_meadow: {
    front: ['Tenda & Api Unggun', 'Sudut utama padang kemah menghadap tenda & boks kemah 3D'],
    reverse: ['Danau & Dermaga', 'Sudut balik menghadap danau pegunungan jernih & dermaga kayu'],
    side: ['Jalur Camper Van', 'Sudut samping mobil kemah mint, bendera bunting & hutan pinus'],
    corner: ['Pojok Api Unggun', 'Sudut pojok batang kayu duduk dekat tenda & api unggun'],
  },
  farm_barn: {
    front: ['Pintu Kincir Angin', 'Sudut utama lumbung desa menghadap jerami & peti panen 3D'],
    reverse: ['Loteng Jerami', 'Sudut balik menghadap balkon loteng jerami, tangga kayu & jendela'],
    side: ['Sisi Lumbung', 'Sudut samping pintu merah lumbung, meja panen & rak hasil kebun'],
    corner: ['Pojok Panen', 'Sudut pojok bangku jerami hangat di bawah jendela pedesaan'],
  },
  lighthouse_cliff: {
    front: ['Galeri Teleskop', 'Sudut utama mercusuar menghadap jendela laut & lemari peta 3D'],
    reverse: ['Meja Peta Laut', 'Sudut balik menghadap jendela lengkung ombak & meja navigasi'],
    side: ['Dinding Jendela Bulat', 'Sudut samping jendela bundar kapal & rak koleksi kerang'],
    corner: ['Pojok Pelaut', 'Sudut pojok bangku biru laut menghadap cakrawala samudra'],
  },
  museum_dino: {
    front: ['Aula T-Rex', 'Sudut utama museum dino menghadap kerangka & kotak artefak 3D'],
    reverse: ['Galeri Amonit', 'Sudut balik menghadap mural fosil amonit & etalase batu pasir'],
    side: ['Koridor Fosil', 'Sudut samping pintu lengkung galeri, lukisan prasejarah & rak'],
    corner: ['Pojok Sketsa', 'Sudut pojok bangku galeri hangat & jendela taman museum'],
  },
  botanical_park: {
    front: ['Jembatan Sakura', 'Sudut utama taman sakura menghadap jembatan koral & bangku 3D'],
    reverse: ['Kolam Koi & Gazebo', 'Sudut balik menghadap kolam teratai, gazebo putih & pohon sakura'],
    side: ['Jalan Kelopak', 'Sudut samping deretan pohon sakura mekar & jembatan lengkung'],
    corner: ['Pojok Taman Bunga', 'Sudut pojok bangku sakura di bawah pergola bunga mekar'],
  },
  playroom_toys: {
    front: ['Area Mainan', 'Sudut utama ruang mainan menghadap rak warna, tenda teepee & peti mainan 3D'],
    reverse: ['Rak Kubus Mainan', 'Sudut balik menghadap lemari kotak mainan pastel penuh boneka & balok'],
    side: ['Tenda & Jendela', 'Sudut samping menghadap jendela taman, bendera bunting & tenda teepee'],
    corner: ['Pojok Pelangi', 'Sudut pojok mural pelangi, rak buku cerita & bangku empuk'],
  },
  pet_shop: {
    front: ['Butik Hewan', 'Sudut utama toko hewan menghadap menara kucing, akuarium & bangku 3D'],
    reverse: ['Akuarium & Toples', 'Sudut balik menghadap akuarium ikan hias & rak toples camilan hewan'],
    side: ['Menara Kucing', 'Sudut samping jendela depan, pohon panjat kucing & tempat tidur empuk'],
    corner: ['Pojok Adopsi', 'Sudut pojok papan foto hewan lucu & lemari perlengkapan peliharaan'],
  },
  amusement_park: {
    front: ['Plaza Bianglala', 'Sudut utama taman hiburan menghadap bianglala pastel & bangku karnaval 3D'],
    reverse: ['Kios Karnaval', 'Sudut balik menghadap bianglala besar & sepasang kios tiket warna-warni'],
    side: ['Komidi Putar', 'Sudut samping tenda komidi putar & ikatan balon pastel terbang'],
    corner: ['Pojok Roller Coaster', 'Sudut pojok kios gulali & jalur roller coaster ceria'],
  },
  space_planetarium: {
    front: ['Kubah Bintang', 'Sudut utama planetarium menghadap planet Saturnus, roket & bangku galaksi 3D'],
    reverse: ['Panel Tata Surya', 'Sudut balik menghadap model tata surya bercahaya & meja kendali bintang'],
    side: ['Jendela Bulan & Roket', 'Sudut samping jendela bulan sabit & pajangan roket luar angkasa'],
    corner: ['Pojok Rasi Bintang', 'Sudut pojok peta rasi bintang emas & proyektor kubah planetarium'],
  },
  art_atelier: {
    front: ['Meja Kanvas', 'Sudut utama studio lukis menghadap easel, rak cat warna & bangku pelukis 3D'],
    reverse: ['Galeri Lukisan', 'Sudut balik menghadap dinding lukisan penuh warna & meja botol cat'],
    side: ['Jendela Lengkung', 'Sudut samping jendela studio besar bermandikan matahari & rak keramik'],
    corner: ['Pojok Keramik & Easel', 'Sudut pojok rak vas tembikar & easel lukis kanvas'],
  },
  candy_bakery: {
    front: ['Etalase Permen', 'Sudut utama toko permen menghadap dinding donat, toples lolipop & booth 3D'],
    reverse: ['Dinding Donat Pelangi', 'Sudut balik menghadap pajangan donat warna-warni & konter kasir stroberi'],
    side: ['Jendela Kanopi Pink', 'Sudut samping jendela berkanopi stroberi & rak toples permen manis'],
    corner: ['Pojok Lolipop', 'Sudut pojok pajangan lolipop raksasa & kursi booth merah muda'],
  },
  rainbow_dino_interior: {
    front: ['Menara Kastil & Mega-Slide', 'Sudut utama arena balon outdoor menghadap menara kastil atap pink, mega-slide biru-hijau & lantai matras kuning-biru'],
    reverse: ['Terowongan Mulut T-Rex Biru', 'Sudut balik 180° menghadap mulut T-Rex biru raksasa bergigi putih, lidah magenta, pilar balon & kolam bola'],
    side: ['Kubah Polkadot Pink & Slide', 'Sudut samping 90° menghadap kubah balon polkadot pink berbingkai kuning, jembatan halangan biru & lengkungan oranye'],
    corner: ['Lorong Rintangan Pelangi', 'Sudut pojok deretan 4 lengkungan terowongan pelangi, palang garis pink-putih, pilar tinju balon & dinding zig-zag biru-kuning'],
  },
  mountain_fortress_interior: {
    front: ['Singgasana & Aula Agung', 'Sudut utama aula kastil menghadap singgasana kayu ukir, karpet merah & panji kerajaan'],
    reverse: ['Gerbang Zirah & Perapian', 'Sudut balik 180° menghadap gerbang kayu-besi besar, deretan perisai kesatria & perapian batu'],
    side: ['Jendela Langit Bukit', 'Sudut samping 90° menghadap jendela gotik tinggi berlatar langit bukit, rak buku & teleskop'],
    corner: ['Meja Peta Kerajaan', 'Sudut pojok meja strategi bundar berisi peta harta karun, lentera & tangga menara batu'],
  },
  sunset_harbor_interior: {
    front: ['Dermaga & Kios Senja', 'Sudut utama promenade dermaga kayu menghadap kios buah & kerang, lampion & laut senja'],
    reverse: ['Gerbang & Kafe Pelabuhan', 'Sudut balik 180° menghadap gerbang Pasar Pelabuhan Senja, kafe pesisir & ruko tepi laut'],
    side: ['Tepi Perahu & Laut', 'Sudut samping 90° menghadap pagar kayu dermaga, perahu layar tambat & matahari terbenam'],
    corner: ['Pojok Suvenir & Kerang', 'Sudut pojok kios kerang pantai, kemudi kapal kayu, keranjang anyaman & kursi santai senja'],
  },
};

export function getRoomPovs(roomId: RoomPlateId): RoomPovDef[] {
  const plate = ROOM_PLATES.find((r) => r.id === roomId) ?? ROOM_PLATES[0];
  const meta = ROOM_POV_META[roomId];
  const rasterOverrides = FLAGSHIP_RASTER_POV_URLS[roomId];

  return ROOM_POV_ORDER.map((povId) => {
    const [label, description] = meta[povId];
    const url =
      povId === 'front'
        ? plate.url
        : rasterOverrides?.[povId] ?? `/assets/rooms/pov/${roomId}_${povId}.svg`;

    return {
      id: povId,
      shortLabel: ROOM_POV_SHORT_LABELS[povId],
      label,
      description,
      url,
      supportsHybridProps: povId !== 'front' || plate.hasHybridSet,
    };
  });
}

export function getRoomPov(roomId: RoomPlateId, povId: RoomPovId): RoomPovDef {
  const list = getRoomPovs(roomId);
  return list.find((p) => p.id === povId) ?? list[0];
}

export function getNextRoomPovId(current: RoomPovId): RoomPovId {
  const idx = ROOM_POV_ORDER.indexOf(current);
  return ROOM_POV_ORDER[(idx + 1) % ROOM_POV_ORDER.length];
}

export function isRasterAssetUrl(url: string): boolean {
  return /\.(jpe?g|png|webp)(?:[?#].*)?$/i.test(url);
}

export function countRasterPovs(roomId: RoomPlateId): number {
  return getRoomPovs(roomId).filter((pov) => isRasterAssetUrl(pov.url)).length;
}

export function hasAllRasterPovs(roomId: RoomPlateId): boolean {
  return countRasterPovs(roomId) === ROOM_POV_ORDER.length;
}

export type PovAuditFilter = 'all' | 'full_raster' | 'has_svg';

export function filterRoomsForAudit(
  rooms: readonly (typeof ROOM_PLATES)[number][],
  districtFilter: 'all' | (typeof ROOM_PLATES)[number]['district'],
  query: string,
  auditFilter: PovAuditFilter = 'all',
  includeStudio = true,
): (typeof ROOM_PLATES)[number][] {
  const q = query.trim().toLowerCase();
  return rooms.filter((room) => {
    if (!includeStudio && room.id === 'studio_sunlit') return false;
    if (districtFilter !== 'all' && room.district !== districtFilter) return false;
    if (auditFilter === 'full_raster' && !hasAllRasterPovs(room.id)) return false;
    if (auditFilter === 'has_svg' && hasAllRasterPovs(room.id)) return false;
    if (!q) return true;
    const povs = getRoomPovs(room.id);
    return (
      room.label.toLowerCase().includes(q) ||
      room.description.toLowerCase().includes(q) ||
      povs.some((p) => p.label.toLowerCase().includes(q))
    );
  });
}

export function getRoomPlateOrderPosition(roomId: RoomPlateId): {index: number; total: number} {
  const idx = ROOM_PLATES.findIndex((r) => r.id === roomId);
  return {
    index: (idx >= 0 ? idx : 0) + 1,
    total: ROOM_PLATES.length,
  };
}

export function getAdjacentRoomPlate(
  currentId: RoomPlateId,
  direction: 'prev' | 'next',
): {plate: (typeof ROOM_PLATES)[number]; index: number; total: number} {
  const total = ROOM_PLATES.length;
  const currentIdx = ROOM_PLATES.findIndex((r) => r.id === currentId);
  const safeIdx = currentIdx >= 0 ? currentIdx : 0;
  const delta = direction === 'next' ? 1 : -1;
  const nextIdx = (safeIdx + delta + total) % total;
  return {
    plate: ROOM_PLATES[nextIdx],
    index: nextIdx + 1,
    total,
  };
}


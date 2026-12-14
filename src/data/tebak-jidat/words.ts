/** Words for Guess It. Safe to extend: used words are remembered by text. */
export const DECK_IDS = ["hewan", "makanan", "benda", "profesi", "peragakan", "tempat", "artis"] as const;
export type DeckId = (typeof DECK_IDS)[number];

export interface Deck {
  id: DeckId;
  name: string;
  hint: string;
  words: string[];
}

const list = (text: string) => text.split(",").map((word) => word.trim());

export const DECKS: Deck[] = [
  {
    id: "hewan",
    name: "Hewan",
    hint: "Darat, laut, udara",
    words: list(
      "Gajah, Jerapah, Kucing, Ayam, Bebek, Kambing, Sapi, Kuda, Monyet, Harimau, Singa, Ular, Buaya, Kura-kura, Kelinci, Tikus, Kanguru, Panda, Koala, Beruang, Zebra, Unta, Badak, Kuda nil, Lumba-lumba, Hiu, Paus, Gurita, Kepiting, Udang, Ikan lele, Katak, Kupu-kupu, Lebah, Semut, Nyamuk, Cicak, Burung hantu, Penguin, Merak",
    ),
  },
  {
    id: "makanan",
    name: "Makanan",
    hint: "Jajanan sampai minuman",
    words: list(
      "Nasi goreng, Sate, Bakso, Mie ayam, Rendang, Gado-gado, Pecel lele, Soto, Rawon, Gudeg, Pempek, Siomay, Batagor, Cireng, Cilok, Seblak, Martabak, Terang bulan, Pisang goreng, Tahu bulat, Tempe mendoan, Kerupuk, Sambal, Ketupat, Lontong, Bubur ayam, Nasi uduk, Ayam geprek, Es teh, Es campur, Cendol, Kopi susu, Wedang jahe, Durian, Rambutan, Semangka, Nanas, Alpukat, Donat, Es krim",
    ),
  },
  {
    id: "benda",
    name: "Benda",
    hint: "Barang sehari-hari",
    words: list(
      "Sendok, Garpu, Piring, Gelas, Wajan, Panci, Kompor, Kulkas, Kipas angin, Setrika, Sapu, Kemoceng, Ember, Gayung, Sikat gigi, Handuk, Bantal, Guling, Selimut, Lemari, Kursi, Meja, Cermin, Jam dinding, Payung, Sandal jepit, Sepatu, Kacamata, Helm, Tas ransel, Dompet, Kunci, Gunting, Penggaris, Penghapus, Senter, Tenda, Gitar, Pengisi daya, Remot TV",
    ),
  },
  {
    id: "profesi",
    name: "Profesi",
    hint: "Pekerjaan orang",
    words: list(
      "Dokter, Perawat, Guru, Dosen, Polisi, Tentara, Pemadam kebakaran, Pilot, Pramugari, Masinis, Sopir angkot, Tukang ojek, Tukang parkir, Tukang cukur, Penjahit, Koki, Pelayan, Kasir, Petani, Nelayan, Peternak, Tukang bangunan, Arsitek, Montir, Fotografer, Pelukis, Penyanyi, Penari, Pesulap, Badut, Pembawa acara, Wartawan, Hakim, Pengacara, Astronot, Penyelam, Atlet, Wasit, Apoteker, Kurir paket",
    ),
  },
  {
    id: "peragakan",
    name: "Peragakan",
    hint: "Petunjuknya pakai gerakan",
    words: list(
      "Sikat gigi, Mandi, Keramas, Menyetrika, Mencuci baju, Menyapu, Memasak, Mengupas bawang, Makan pedas, Meniup lilin, Tidur mendengkur, Bangun kesiangan, Selfie, Main gitar, Main drum, Joget dangdut, Senam, Push up, Lompat tali, Berenang, Memancing, Memanah, Bulu tangkis, Sepak bola, Naik motor, Menyetir mobil, Mendorong mobil mogok, Naik tangga, Dikejar anjing, Digigit nyamuk, Kesetrum, Kebelet pipis, Sakit gigi, Menahan bersin, Kedinginan, Memanjat pohon, Mendayung, Menimang bayi, Upacara bendera, Mencari sinyal",
    ),
  },
  {
    id: "tempat",
    name: "Tempat",
    hint: "Lokasi yang dikenal",
    words: list(
      "Sekolah, Kampus, Perpustakaan, Kantin, Pasar, Minimarket, Bank, Rumah sakit, Apotek, Kantor polisi, Stasiun, Terminal, Bandara, Pelabuhan, Pom bensin, Bengkel, Salon, Bioskop, Museum, Kebun binatang, Taman bermain, Kolam renang, Pantai, Gunung, Air terjun, Hutan, Sawah, Danau, Gua, Lapangan, Stadion, Masjid, Hotel, Warung kopi, Restoran, Dapur, Kamar mandi, Pos ronda, Tempat karaoke, Perkemahan",
    ),
  },
  {
    id: "artis",
    name: "Artis",
    hint: "Penyanyi, aktor, komedian",
    words: list(
      "Raffi Ahmad, Nagita Slavina, Deddy Corbuzier, Raditya Dika, Sule, Andre Taulany, Komeng, Cak Lontong, Tukul Arwana, Denny Cagur, Kiky Saputri, Ernest Prakasa, Ayu Ting Ting, Inul Daratista, Rhoma Irama, Via Vallen, Happy Asmara, Denny Caknan, Iwan Fals, Ariel Noah, Ahmad Dhani, Judika, Anang Hermansyah, Ashanty, Krisdayanti, Agnez Mo, Raisa, Isyana Sarasvati, Tulus, Afgan, Rossa, Bunga Citra Lestari, Maudy Ayunda, Lyodra, Mahalini, Rizky Febian, Tiara Andini, Nadin Amizah, Bernadya, Yura Yunita, Iqbaal Ramadhan, Vino G. Bastian, Reza Rahadian, Nicholas Saputra, Dian Sastrowardoyo, Chelsea Islan, Prilly Latuconsina, Angga Yunanda, Joe Taslim, Iko Uwais, Luna Maya, Cinta Laura, Syahrini, Baim Wong, Atta Halilintar, Ria Ricis, Taylor Swift, Justin Bieber, Ed Sheeran, Bruno Mars, Billie Eilish, Jungkook BTS, Lisa Blackpink, Jackie Chan, Shah Rukh Khan, Tom Holland",
    ),
  },
];

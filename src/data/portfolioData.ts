export const CREATOR_PROFILE = {
  brandWordmark: 'NARA.',
  fullName: 'Nara Pradipta',
  role: 'Visual Creative & Digital Artist',
  tagline: 'DESAIN. ABADIKAN. CERITAKAN.',
  location: 'Bandung & Jakarta, Indonesia',
  availability: 'Available for Creative Projects',
  disciplines: 'Design / Photography / Videography',
  startedYear: '2020',
  editionCode: 'VOL. 05 / 2026',
  portrait: '/src/assets/images/portrait_creator_1798338941770.jpg',
  email: 'hello@narapradipta.id',
  whatsapp: '+62 812 3456 7890',
  instagram: 'https://instagram.com',
  behance: 'https://behance.net',
  linkedin: 'https://linkedin.com',
  shortBio:
    'Mengubah ide menjadi karya visual melalui desain grafis, fotografi editorial, dan videografi sinematik.',
  aboutParagraphs: [
    'Saya adalah seorang kreator visual yang memiliki ketertarikan mendalam pada dunia desain grafis, fotografi, dan videografi.',
    'Melalui eksplorasi ide, komposisi, pencahayaan, dan teknologi digital, saya berupaya menghadirkan karya visual yang kreatif, komunikatif, dan memiliki karakter kuat yang membekas.',
  ],
};

export const PROJECT_CATEGORIES = [
  { id: 'ALL', label: 'All Works', index: '00' },
  { id: 'GRAPHIC DESIGN', label: 'Graphic Design', index: '01' },
  { id: 'PHOTOGRAPHY', label: 'Photography', index: '02' },
  { id: 'VIDEOGRAPHY', label: 'Videography', index: '03' },
  { id: 'PHOTO MANIPULATION', label: 'Photo Manipulation', index: '04' },
  { id: 'MOTION GRAPHICS', label: 'Motion Graphics', index: '05' },
  { id: 'CREATIVE EXPERIMENTS', label: 'Creative Experiments', index: '06' },
] as const;

export interface ProjectItem {
  id: string;
  number: string;
  title: string;
  category: string;
  year: string;
  client: string;
  shortDescription: string;
  image: string;
  aspect: 'portrait' | 'landscape' | 'wide';
  imageFilter?: string;
  overview: string;
  concept: string;
  editingProcess: string;
  finalResult: string;
  deliverables: string[];
  gallery: { src: string; caption: string; filter?: string }[];
}

// Editable placeholder projects — ganti path `image` dan teks sesuai karya asli Anda
export const SELECTED_PROJECTS: ProjectItem[] = [
  {
    id: 'modern-brut-exhibition',
    number: '01',
    title: 'Modern Brut Exhibition System',
    category: 'GRAPHIC DESIGN',
    year: '2026',
    client: 'Galerie Konkret (Konsep Pameran)',
    shortDescription:
      'Sistem identitas visual, poster cetak risograph, dan tipografi brutalist untuk pameran geometri kontemporer.',
    image: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
    aspect: 'portrait',
    overview:
      'Merancang bahasa visual yang berani dengan memadukan grid Swiss ketat, bentuk geometris modular, dan aksen acid lime di atas kertas arsip bertekstur matte.',
    concept:
      'Terinspirasi dari struktur beton ekspos dan pencahayaan ruang galeri modern, setiap komposisi membangun keseimbangan antara ruang kosong yang luas dan ketegasan tipografi.',
    editingProcess:
      'Penyusunan grid modular 12 kolom, pengujian kontras cetak CMYK + spot pantone fluorescent, serta simulasi mockup fotografi alami di ruang beton.',
    finalResult:
      'Menghasilkan rangkaian 6 poster utama, katalog pameran 48 halaman, serta aset media sosial dengan tingkat keterbacaan visual tinggi.',
    deliverables: ['Visual Identity', 'Exhibition Posters', 'Editorial Grid', 'Print Specs'],
    gallery: [
      {
        src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
        caption: 'Poster utama pameran di atas kertas arsip 280gsm.',
      },
      {
        src: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
        caption: 'Referensi ruang arsitektural & cahaya alami.',
      },
    ],
  },
  {
    id: 'after-rain-urban-study',
    number: '02',
    title: 'After Rain: Urban Twilight',
    category: 'PHOTOGRAPHY',
    year: '2025',
    client: 'Personal Editorial Series',
    shortDescription:
      'Esai fotografi jalanan malam hari yang menangkap refleksi cahaya kota, kesunyian, dan ritme urban Asia Tenggara.',
    image: '/src/assets/images/project_street_photo_1798338944680.jpg',
    aspect: 'landscape',
    overview:
      'Dokumentasi visual pascahujan di koridor arsitektur kota modern, mengeksplorasi pertemuan suhu warna hangat dari lampu kafe dan biru senja tropis.',
    concept:
      'Menggunakan satu figur soliter di tengah simetri kolom beton untuk menghadirkan skala ruang serta rasa hening di tengah hiruk pikuk metropolitan.',
    editingProcess:
      'Seleksi frame RAW, penyeimbangan highlight neon pada permukaan aspal basah, penyesuaian split-tone tungsten/teal, serta penambahan grain film 35mm halus.',
    finalResult:
      'Seri 14 foto editorial yang dipamerkan secara digital dan menjadi studi warna utama untuk proyek komersial gaya hidup.',
    deliverables: ['Street Photography', 'RAW Color Grading', 'Editorial Sequencing'],
    gallery: [
      {
        src: '/src/assets/images/project_street_photo_1798338944680.jpg',
        caption: 'Frame 04 — Refleksi senja di bawah koridor beton.',
      },
      {
        src: '/src/assets/images/project_product_still_1798338945259.jpg',
        caption: 'Perangkat analog rangefinder yang digunakan dalam eksplorasi.',
      },
    ],
  },
  {
    id: 'caldera-dawn-film',
    number: '03',
    title: 'Before the Caldera Wakes',
    category: 'VIDEOGRAPHY',
    year: '2026',
    client: 'Independent Short Film',
    shortDescription:
      'Film pendek dokumenter berformat sinematik 16:9 yang merekam perjalanan fajar melintasi punggungan vulkanik Nusantara.',
    image: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
    aspect: 'wide',
    overview:
      'Pengambilan gambar lanskap pegunungan vulkanik Indonesia dalam rentang waktu blue hour hingga golden hour dengan tempo visual kontemplatif.',
    concept:
      'Mengontraskan kegelapan tanah vulkanik di foreground dengan kabut lembut serta kilau matahari pagi yang menembus awan rendah.',
    editingProcess:
      'Offline assembly editing, stabilisasi gerak kamera, konversi Log ke Rec.709, film print emulation, dan penyelarasan soundscape atmosferik.',
    finalResult:
      'Film pendek berdurasi 02:48 dengan rasio anamorphic 2.39:1 yang dirancang untuk pemutaran layar lebar dan portofolio showreel.',
    deliverables: ['Cinematography', 'Directing', 'Color Grading', 'Sound Rhythm'],
    gallery: [
      {
        src: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
        caption: 'Still 01 — Golden hour di atas lautan kabut kaldera.',
      },
      {
        src: '/src/assets/images/project_street_photo_1798338944680.jpg',
        caption: 'Still 02 — Transisi urban menuju alam terbuka.',
      },
    ],
  },
  {
    id: 'silent-concrete-geometry',
    number: '04',
    title: 'Silent Concrete & Shafts',
    category: 'PHOTO MANIPULATION',
    year: '2025',
    client: 'Architectural Visual Study',
    shortDescription:
      'Komposisi visual monokrom dan manipulasi pencahayaan geometris untuk menonjolkan kedalaman struktur beton brutalist.',
    image: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
    aspect: 'portrait',
    overview:
      'Mengolah ulang fotografi arsitektur interior museum melalui kontrol bayangan ekstrem, pembersihan elemen pengganggu, dan penajaman tekstur beton.',
    concept:
      'Cahaya diperlakukan sebagai material bangunan kedua yang memotong bidang horizontal tangga travertine dan dinding masif secara presisi.',
    editingProcess:
      'Retouching perspektif vertikal, dodging & burning selektif pada jalur sinar, serta simulasi nada silver gelatin monokrom bergradasi kaya.',
    finalResult:
      'Karya manipulasi arsitektural yang siap dicetak dalam format besar untuk dekorasi ruang dan referensi editorial.',
    deliverables: ['Composite Retouching', 'Lighting Sculpting', 'Monochrome Print'],
    gallery: [
      {
        src: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
        caption: 'Final render — Geometri bayangan tengah hari.',
      },
      {
        src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
        caption: 'Adaptasi komposisi ke dalam media cetak poster.',
      },
    ],
  },
  {
    id: 'optics-still-life',
    number: '05',
    title: 'Precision Optics Campaign',
    category: 'MOTION GRAPHICS',
    year: '2026',
    client: 'Atelier Optics (Spec Study)',
    shortDescription:
      'Fotografi produk still-life dan urutan motion typography untuk kampanye perangkat optik dan kamera analog.',
    image: '/src/assets/images/project_product_still_1798338945259.jpg',
    aspect: 'landscape',
    overview:
      'Menghadirkan keindahan mekanik kamera rangefinder dan lensa sinema melalui penataan plinth batu kapur serta animasi judul presisi tinggi.',
    concept:
      'Perpaduan kehangatan tekstur batu alam dan presisi dingin aluminium brushed yang bergerak mengikuti kurva easing mekanis.',
    editingProcess:
      'Pencahayaan softbox terarah, fokus stacking untuk ketajaman penuh, serta komposisi motion graphics berbasis keyframe presisi.',
    finalResult:
      'Satu set foto hero komersial beresolusi tinggi dan loop teaser berdurasi 18 detik untuk platform digital.',
    deliverables: ['Commercial Still Life', 'Motion Titles', 'Lighting Design'],
    gallery: [
      {
        src: '/src/assets/images/project_product_still_1798338945259.jpg',
        caption: 'Hero shot — Kamera rangefinder & lensa 25mm.',
      },
      {
        src: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
        caption: 'Frame uji hasil tangkapan optik di lapangan.',
      },
    ],
  },
  {
    id: 'chromatic-study-06',
    number: '06',
    title: 'Nocturne Color Lab 06',
    category: 'CREATIVE EXPERIMENTS',
    year: '2026',
    client: 'Studio Sandbox',
    shortDescription:
      'Eksperimen visual lintas media yang menguji batas kontras warna, tipografi kinetik, dan gradasi film eksperimental.',
    image: '/src/assets/images/project_street_photo_1798338944680.jpg',
    aspect: 'portrait',
    imageFilter: 'contrast(1.18) saturate(1.35) hue-rotate(-14deg)',
    overview:
      'Ruang eksperimen pribadi untuk mencoba kombinasi LUT sinematik, blending layer digital, dan deformasi optik sebelum diterapkan pada proyek klien.',
    concept:
      'Melihat bagaimana perubahan suhu warna secara drastis dapat mengubah emosi cerita yang sama dari melankolis menjadi futuristik.',
    editingProcess:
      'Eksplorasi curva RGB independen, halation glow terkendali pada lampu jalan, dan masking tonal untuk menjaga detail bayangan.',
    finalResult:
      'Kumpulan preset warna internal dan arsip visual yang menjadi pondasi eksplorasi proyek berikutnya.',
    deliverables: ['Experimental Color', 'Custom LUTs', 'Visual R&D'],
    gallery: [
      {
        src: '/src/assets/images/project_street_photo_1798338944680.jpg',
        caption: 'Variasi eksperimental — Shift spektrum malam.',
        filter: 'contrast(1.18) saturate(1.35) hue-rotate(-14deg)',
      },
      {
        src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
        caption: 'Eksplorasi kontras grafis.',
        filter: 'grayscale(1) contrast(1.2)',
      },
    ],
  },
];

export interface PhotoItem {
  id: string;
  title: string;
  genre: 'PORTRAIT' | 'LANDSCAPE' | 'STREET' | 'COMMERCIAL' | 'CREATIVE';
  year: string;
  camera: string;
  settings: string;
  src: string;
  aspectClass: string;
  filter?: string;
}

export const PHOTOGRAPHY_ITEMS: PhotoItem[] = [
  {
    id: 'ph-1',
    title: 'Quiet Studio Presence',
    genre: 'PORTRAIT',
    year: '2026',
    camera: 'Leica SL2 · 50mm f/2',
    settings: '1/160s · f/2.8 · ISO 200',
    src: '/src/assets/images/portrait_creator_1798338941770.jpg',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'ph-2',
    title: 'Volcanic Ridge Dawn',
    genre: 'LANDSCAPE',
    year: '2026',
    camera: 'Full Frame · 24mm f/1.4',
    settings: '1/250s · f/5.6 · ISO 100',
    src: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
    aspectClass: 'aspect-[16/10]',
  },
  {
    id: 'ph-3',
    title: 'Brutalist Atrium Light',
    genre: 'CREATIVE',
    year: '2025',
    camera: 'Rangefinder · 35mm f/2',
    settings: '1/500s · f/8 · ISO 400',
    src: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'ph-4',
    title: 'Rain Slicked Corridor',
    genre: 'STREET',
    year: '2025',
    camera: 'Leica M11 · 35mm f/1.4',
    settings: '1/60s · f/2 · ISO 1600',
    src: '/src/assets/images/project_street_photo_1798338944680.jpg',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'ph-5',
    title: 'Limestone & Anodized Metal',
    genre: 'COMMERCIAL',
    year: '2026',
    camera: 'Medium Format · 80mm',
    settings: '1/125s · f/11 · ISO 100',
    src: '/src/assets/images/project_product_still_1798338945259.jpg',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'ph-6',
    title: 'Gallery Paper Study',
    genre: 'COMMERCIAL',
    year: '2026',
    camera: 'Full Frame · 50mm f/1.8',
    settings: '1/200s · f/4 · ISO 200',
    src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
    aspectClass: 'aspect-[3/4]',
  },
];

export interface VideoItem {
  id: string;
  number: string;
  title: string;
  category: string;
  duration: string;
  year: string;
  aspect: '16:9' | '9:16';
  thumbnail: string;
  description: string;
  role: string;
  filter?: string;
}

export const VIDEO_ITEMS: VideoItem[] = [
  {
    id: 'vid-1',
    number: '01',
    title: 'Caldera — Dawn Atmospheric Reel',
    category: 'CINEMATIC LANDSCAPE FILM',
    duration: '02:48',
    year: '2026',
    aspect: '16:9',
    thumbnail: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
    description:
      'Eksplorasi sinematografi lanskap dataran tinggi Indonesia saat kabut pagi perlahan terangkat di antara tebing vulkanik.',
    role: 'Director · Cinematographer · Colorist',
  },
  {
    id: 'vid-2',
    number: '02',
    title: 'Concrete Rhythm — Vertical Cut',
    category: 'EDITORIAL SHORT · REELS',
    duration: '00:54',
    year: '2026',
    aspect: '9:16',
    thumbnail: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
    description:
      'Rangkaian potongan visual vertikal berirama cepat yang menyoroti pergerakan bayangan pada arsitektur modern.',
    role: 'Editor · Sound Design · Grade',
  },
  {
    id: 'vid-3',
    number: '03',
    title: 'Precision Craft — Optics Teaser',
    category: 'COMMERCIAL PRODUCT VIDEO',
    duration: '01:15',
    year: '2025',
    aspect: '16:9',
    thumbnail: '/src/assets/images/project_product_still_1798338945259.jpg',
    description:
      'Video promosi produk studio dengan fokus pada detail permukaan logam, putaran cincin fokus lensa, dan pencahayaan minimalis.',
    role: 'DOP · Lighting · Motion Titles',
  },
];

export interface ServiceItem {
  number: string;
  title: string;
  description: string;
  deliverables: string;
}

export const SERVICES_LIST: ServiceItem[] = [
  {
    number: '01',
    title: 'GRAPHIC DESIGN',
    description:
      'Mengembangkan identitas visual, poster, desain promosi, manipulasi foto, dan komunikasi grafis yang kuat serta konsisten.',
    deliverables: 'Brand Identity / Posters / Editorial Layouts / Campaign Key Visuals',
  },
  {
    number: '02',
    title: 'PHOTOGRAPHY',
    description:
      'Mengabadikan momen melalui eksplorasi komposisi, pencahayaan, dan pendekatan artistik untuk kebutuhan personal maupun komersial.',
    deliverables: 'Portrait / Street / Architectural / Commercial Product',
  },
  {
    number: '03',
    title: 'VIDEOGRAPHY',
    description:
      'Menghasilkan karya audiovisual melalui pengambilan gambar, penyuntingan, color grading, dan sinematografi bercerita.',
    deliverables: 'Short Films / Event Recaps / Vertical Reels / Product Films',
  },
  {
    number: '04',
    title: 'PHOTO MANIPULATION',
    description:
      'Menggabungkan berbagai elemen visual menjadi komposisi digital yang artistik, presisi, dan realistis.',
    deliverables: 'Composite Art / Retouching / Lighting Sculpting / Key Art',
  },
  {
    number: '05',
    title: 'MOTION GRAPHICS',
    description:
      'Menghidupkan elemen visual melalui animasi, transisi halus, tipografi kinetik, dan gerakan grafis modern.',
    deliverables: 'Kinetic Type / Title Sequences / Logo Reveals / Micro Motion',
  },
];

export interface ExperienceItem {
  id: string;
  period: string;
  organization: string;
  role: string;
  description: string;
  contribution: string;
  image: string;
}

// Template pengalaman organisasi — dapat diganti langsung dengan data asli Anda
export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    id: 'exp-1',
    period: '2024 — PRESENT',
    organization: '[Nama Organisasi / Komunitas Kreatif 01]',
    role: 'Creative Director / Visual Lead',
    description:
      'Mengkoordinasikan arah visual untuk publikasi acara, materi kampanye digital, dan dokumentasi resmi organisasi.',
    contribution: 'Standarisasi sistem desain · Produksi 15+ aset acara · Mentoring anggota baru',
    image: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
  },
  {
    id: 'exp-2',
    period: '2022 — 2024',
    organization: '[Nama Unit Media / UKM Dokumentasi 02]',
    role: 'Lead Photographer & Video Editor',
    description:
      'Bertanggung jawab atas liputan fotografi, pengambilan video dokumentasi, serta penyuntingan konten highlight.',
    contribution: 'Dokumentasi kegiatan tahunan · Alur arsip media · Color grading konsisten',
    image: '/src/assets/images/project_street_photo_1798338944680.jpg',
  },
  {
    id: 'exp-3',
    period: '2020 — 2022',
    organization: '[Nama Proyek Kolaborasi / Komunitas 03]',
    role: 'Graphic Designer Contributor',
    description:
      'Berkontribusi merancang kebutuhan visual media sosial, poster promosi, dan tata letak presentasi kolaborasi.',
    contribution: 'Poster publikasi · Template feed · Eksplorasi tipografi editorial',
    image: '/src/assets/images/project_architecture_photo_1798338944876.jpg',
  },
];

export interface EditingStage {
  number: string;
  title: string;
  description: string;
  technicalNote: string;
  filterCss: string;
  badgeText: string;
}

export const EDITING_STAGES: EditingStage[] = [
  {
    number: '01',
    title: 'IMPORT & SELECTION',
    description: 'Memilih dan mengorganisasi materi visual terbaik berdasarkan komposisi, fokus, dan potensi cerita.',
    technicalNote: 'CULLING · LOG FLAT · RAW 14-BIT',
    filterCss: 'grayscale(0.45) contrast(0.76) brightness(1.06) saturate(0.42)',
    badgeText: 'RAW FLAT',
  },
  {
    number: '02',
    title: 'BASIC CORRECTION',
    description: 'Menyesuaikan pencahayaan, white balance, dynamic range, dan kontras dasar agar detail terjaga.',
    technicalNote: 'EXPOSURE +0.4 · HIGHLIGHTS -38 · SHADOWS +26',
    filterCss: 'contrast(0.95) brightness(1.02) saturate(0.78)',
    badgeText: 'CORRECTED',
  },
  {
    number: '03',
    title: 'CREATIVE EDITING',
    description: 'Mengolah komposisi, membersihkan distraksi, dan mempertegas kedalaman elemen visual utama.',
    technicalNote: 'MASKING · DODGE & BURN · CLARITY +12',
    filterCss: 'contrast(1.1) brightness(0.99) saturate(0.95)',
    badgeText: 'SCULPTED',
  },
  {
    number: '04',
    title: 'COLOR GRADING',
    description: 'Membangun suasana dan karakter warna yang menyatu melalui tonal separation dan curve presisi.',
    technicalNote: 'SPLIT TONE · AMBER HIGHLIGHTS · COOL SHADOWS',
    filterCss: 'contrast(1.14) saturate(1.16) sepia(0.14)',
    badgeText: 'GRADED',
  },
  {
    number: '05',
    title: 'FINAL RENDERING',
    description: 'Penyempurnaan detail akhir, sharpening output, dan ekspor optimal untuk cetak maupun layar digital.',
    technicalNote: 'sRGB / REC.709 · FILM GRAIN · EXPORT MASTER',
    filterCss: 'none',
    badgeText: 'FINAL MASTER',
  },
];

export const CREATIVE_VALUES = [
  {
    number: '01',
    title: 'CREATIVE THINKING',
    description: 'Setiap karya dimulai dari eksplorasi ide yang berani dan riset visual yang mendalam.',
  },
  {
    number: '02',
    title: 'ATTENTION TO DETAIL',
    description: 'Detail kecil dalam tipografi, bayangan, dan ritme membangun kualitas visual berkelas.',
  },
  {
    number: '03',
    title: 'CONTINUOUS LEARNING',
    description: 'Terus berkembang melalui eksperimen teknik baru, perangkat keras, dan pendekatan lintas disiplin.',
  },
  {
    number: '04',
    title: 'VISUAL STORYTELLING',
    description: 'Setiap visual memiliki pesan, emosi, dan cerita yang ingin disampaikan kepada audiens.',
  },
];

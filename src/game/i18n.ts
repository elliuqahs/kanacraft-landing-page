export type Lang = 'en' | 'id';
type Panel = { t: string; b: string[]; link?: [string, string]; tag?: string };
export type Story = { id: string; focus: string | null; anim: string; h: string; b: string[]; links?: [string, string][]; cta?: [string, string]; note?: string };
type Copy = {
  panels: Record<string, Panel>; ui: Record<string, string>; story: Story[];
};
export const COPY: Record<Lang, Copy> = {
  en: {
    panels: {
      sakuin: { t: 'Sakuin', tag: 'Coming soon to Google Play & App Store', b: ['Sakuin keeps every subscription and the card or e-wallet that pays for it in one pocket, and reminds you before each bill.', 'Free to use. Sakuin Pro is a one-time purchase.'], link: ['Visit sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      desk: { t: 'KanaCraft', b: ['This is our workshop. A small room where we build apps for phones, try ideas, and keep what we make on the shelf.', 'Some of it ships. Some of it stays on the workbench a little longer.'] },
      board: { t: 'Note board', b: ['Ideas, bugs and a to-do list that never gets shorter.', 'Want to say hi or work on something together? Leave us a note.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
      window: { t: 'The city', b: ['Rooftops, lights and the odd train. The view follows the time of day where you are.'] },
      door: { t: 'The street', b: ['The street outside opens soon.'] },
      bed: { t: 'Bed', b: ['Naps are part of the process. The cat agrees.'] },
      books: { t: 'Bookshelf', b: ['Books on design and code, and a few novels for the weekend.'] },
      plant: { t: 'Plant', b: ['Still alive. Watered on schedule, unlike the code.'] },
      maker: { t: 'The maker', b: ['Busy, but always happy to see a visitor.'] },
    },
    story: [
      { id: 'top', focus: null, anim: 'terminal', h: 'A small room where we make things.', b: ['KanaCraft is an independent maker’s space. We make small things that might be useful to someone, like apps, libraries and little tools, and share them openly.', '“Kana” means “already there”: ready for the day you need it. Walk around the room, or keep scrolling.'], links: [['See the shelf', '#shelf'], ['Say hi', '#hi']] },
      { id: 'what', focus: 'desk', anim: 'kmp', h: 'What we make', b: ['Apps for Android and iOS, and small Kotlin Multiplatform libraries that other makers can use too.', 'One shared codebase, written once, kept small.'] },
      { id: 'shelf', focus: 'sakuin', anim: 'shelf', h: 'On the shelf', b: ['Everything we finish goes on the shelf. Each one has its own page.'], cta: ['Check the shelf', 'sakuin'] },
      { id: 'how', focus: 'books', anim: 'checks', h: 'How we work', b: ['Make what we need. It starts with something that bugs us in everyday life.', 'Keep it small, so it is easy to build well and easy to look after.', 'Take our time, and share it openly when it feels ready.'] },
      { id: 'room', focus: 'maker', anim: 'keys', h: 'The room', b: ['The one at the desk is the maker. He codes, reads, waters the plant, looks out the window, and goes back to the code.', 'The light outside follows the time where you are.'] },
      { id: 'hi', focus: 'board', anim: 'plane', h: 'What should we make next?', b: ['Tell us what would make your day easier, or just say hi.'], links: [['hello@kanacraft.com', 'mailto:hello@kanacraft.com']] },
    ],
    ui: {
      shot: 'Screenshot', sound: 'Sound', time: 'Time', close: 'Close', more: 'More', lang: 'Bahasa Indonesia',
      walk: 'WASD to walk, or click the floor · click anything to look at it',
      walkTouch: 'Tap the floor to walk · tap anything to look at it',
      near: 'Look', key: 'E', sakuin: 'Shelf', contact: 'Say hi',
    },
  },
  id: {
    panels: {
      sakuin: { t: 'Sakuin', tag: 'Segera hadir di Google Play & App Store', b: ['Sakuin menyimpan semua langganan dan kartu atau e-wallet yang membayarnya dalam satu kantong, lalu mengingatkanmu sebelum setiap tagihan.', 'Gratis dipakai. Sakuin Pro cukup sekali bayar.'], link: ['Kunjungi sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      desk: { t: 'KanaCraft', b: ['Ini workshop kami. Sebuah kamar kecil tempat kami membuat aplikasi untuk HP, mencoba ide, dan memajang hasilnya di rak.', 'Sebagian sudah rilis. Sebagian masih betah di workbench.'] },
      board: { t: 'Papan catatan', b: ['Ide, bug, dan daftar tugas yang tidak pernah berkurang.', 'Mau menyapa atau mengerjakan sesuatu bersama? Tinggalkan catatan untuk kami.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
      window: { t: 'Kota', b: ['Atap-atap gedung, lampu, dan sesekali kereta lewat. Pemandangannya mengikuti waktu di tempatmu.'] },
      door: { t: 'Jalanan', b: ['Jalanan di luar segera dibuka.'] },
      bed: { t: 'Kasur', b: ['Tidur siang itu bagian dari proses. Kucingnya setuju.'] },
      books: { t: 'Rak buku', b: ['Buku desain dan kode, plus beberapa novel untuk akhir pekan.'] },
      plant: { t: 'Tanaman', b: ['Masih hidup. Disiram tepat waktu, tidak seperti kodenya.'] },
      maker: { t: 'Si pembuat', b: ['Sibuk, tapi selalu senang ada tamu.'] },
    },
    story: [
      { id: 'top', focus: null, anim: 'terminal', h: 'Kamar kecil tempat kami membuat sesuatu.', b: ['KanaCraft adalah ruang berkarya yang independen. Kami membuat hal-hal kecil yang mungkin berguna bagi seseorang, seperti aplikasi, library, dan alat sederhana, lalu membagikannya secara terbuka.', '“Kana” berarti “sudah ada”: siap saat kamu membutuhkannya. Silakan jalan-jalan di kamar, atau terus gulir.'], links: [['Lihat rak', '#shelf'], ['Sapa kami', '#hi']] },
      { id: 'what', focus: 'desk', anim: 'kmp', h: 'Yang kami buat', b: ['Aplikasi untuk Android dan iOS, dan library Kotlin Multiplatform kecil yang bisa dipakai pembuat lain juga.', 'Satu kode bersama, ditulis sekali, dibuat tetap kecil.'] },
      { id: 'shelf', focus: 'sakuin', anim: 'shelf', h: 'Di rak', b: ['Semua yang sudah selesai kami taruh di rak. Masing-masing punya halamannya sendiri.'], cta: ['Cek raknya', 'sakuin'] },
      { id: 'how', focus: 'books', anim: 'checks', h: 'Cara kami bekerja', b: ['Membuat yang kami butuhkan. Semuanya berawal dari hal yang mengganggu dalam keseharian.', 'Tetap kecil, supaya mudah dibuat dengan baik dan mudah dirawat.', 'Tidak terburu-buru, dan dibagikan terbuka saat sudah terasa siap.'] },
      { id: 'room', focus: 'maker', anim: 'keys', h: 'Kamarnya', b: ['Yang duduk di meja itu si pembuat. Dia ngoding, membaca, menyiram tanaman, melihat ke luar jendela, lalu kembali ngoding.', 'Cahaya di luar mengikuti waktu di tempatmu.'] },
      { id: 'hi', focus: 'board', anim: 'plane', h: 'Apa yang sebaiknya kami buat berikutnya?', b: ['Ceritakan apa yang bisa membuat harimu lebih mudah, atau sekadar menyapa.'], links: [['hello@kanacraft.com', 'mailto:hello@kanacraft.com']] },
    ],
    ui: {
      shot: 'Screenshot', sound: 'Suara', time: 'Waktu', close: 'Tutup', more: 'Lainnya', lang: 'English',
      walk: 'WASD untuk jalan, atau klik lantai · klik apa saja untuk melihatnya',
      walkTouch: 'Ketuk lantai untuk jalan · ketuk apa saja untuk melihatnya',
      near: 'Lihat', key: 'E', sakuin: 'Rak', contact: 'Sapa kami',
    },
  },
};

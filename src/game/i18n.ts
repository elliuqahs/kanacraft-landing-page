export type Lang = 'en' | 'id';
type Panel = { t: string; b: string[]; link?: [string, string]; tag?: string };
export type Story = { id: string; focus: string | null; k?: string; h: string; b: string[]; link?: [string, string] };
type Copy = {
  panels: Record<string, Panel>; ui: Record<string, string>; story: Story[];
};
export const COPY: Record<Lang, Copy> = {
  en: {
    panels: {
      sakuin: { t: 'Sakuin', tag: 'Coming soon to Google Play & App Store', b: ['Sakuin keeps every subscription and the card or e-wallet that pays for it in one pocket, and reminds you before each bill.', 'Free to use. Sakuin Pro is a one-time purchase.'], link: ['Visit sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      desk: { t: 'KanaCraft', b: ['This is our workshop. A small room in the middle of the city where we build apps for phones, try ideas, and keep what we make on the shelf.', 'Some of it ships. Some of it stays on the workbench a little longer.'] },
      board: { t: 'Note board', b: ['Ideas, bugs and a to-do list that never gets shorter.', 'Want to say hi or work on something together? Leave us a note.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
      window: { t: 'The city', b: ['Cars, lights and the odd train. The view follows the time of day where you are.'] },
      door: { t: 'The street', b: ['The street outside opens soon.'] },
      bed: { t: 'Bed', b: ['Naps are part of the process. The cat agrees.'] },
      books: { t: 'Bookshelf', b: ['Books on design and code, and a few novels for the weekend.'] },
      plant: { t: 'Plant', b: ['Still alive. Watered on schedule, unlike the code.'] },
      maker: { t: 'The maker', b: ['Busy, but always happy to see a visitor.'] },
    },
    story: [
      { id: 'top', focus: null, k: 'KanaCraft', h: 'A small workshop in a kos room, in the middle of the city.', b: ['We build apps for phones, try ideas, and keep what we make on the shelf.', 'Scroll to read, or walk around the room and click anything.'] },
      { id: 'what', focus: 'desk', k: 'What we do', h: 'Apps, made here from the first sketch to the store.', b: ['We design the screens, write the code and ship it ourselves. Some of it ships. Some of it stays on the workbench a little longer.'] },
      { id: 'sakuin', focus: 'sakuin', k: 'On the shelf', h: 'Sakuin', b: ['Sakuin keeps every subscription and the card or e-wallet that pays for it in one pocket, and reminds you before each bill.', 'Free to use. Sakuin Pro is a one-time purchase. Coming soon to Google Play and the App Store.'], link: ['Visit sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      { id: 'how', focus: 'books', k: 'How we work', h: 'Small, useful, and plain.', b: ['We keep each app focused on one job, write in plain words, and try it on real phones before it leaves the room.'] },
      { id: 'hi', focus: 'board', k: 'Say hi', h: 'Leave us a note.', b: ['Want to say hi or work on something together? Our note board is open.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
    ],
    ui: {
      shot: 'Screenshot', sound: 'Sound', time: 'Time', close: 'Close', more: 'More', lang: 'Bahasa Indonesia',
      walk: 'WASD to walk, or click the floor · click anything to look at it',
      walkTouch: 'Tap the floor to walk · tap anything to look at it',
      near: 'Look', key: 'E', sakuin: 'See Sakuin', contact: 'Say hi',
    },
  },
  id: {
    panels: {
      sakuin: { t: 'Sakuin', tag: 'Segera hadir di Google Play & App Store', b: ['Sakuin menyimpan semua langganan dan kartu atau e-wallet yang membayarnya dalam satu kantong, lalu mengingatkanmu sebelum setiap tagihan.', 'Gratis dipakai. Sakuin Pro cukup sekali bayar.'], link: ['Kunjungi sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      desk: { t: 'KanaCraft', b: ['Ini workshop kami. Sebuah kamar kecil di tengah kota tempat kami membuat aplikasi untuk HP, mencoba ide, dan memajang hasilnya di rak.', 'Sebagian sudah rilis. Sebagian masih betah di workbench.'] },
      board: { t: 'Papan catatan', b: ['Ide, bug, dan daftar tugas yang tidak pernah berkurang.', 'Mau menyapa atau mengerjakan sesuatu bersama? Tinggalkan catatan untuk kami.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
      window: { t: 'Kota', b: ['Mobil, lampu, dan sesekali kereta lewat. Pemandangannya mengikuti waktu di tempatmu.'] },
      door: { t: 'Jalanan', b: ['Jalanan di luar segera dibuka.'] },
      bed: { t: 'Kasur', b: ['Tidur siang itu bagian dari proses. Kucingnya setuju.'] },
      books: { t: 'Rak buku', b: ['Buku desain dan kode, plus beberapa novel untuk akhir pekan.'] },
      plant: { t: 'Tanaman', b: ['Masih hidup. Disiram tepat waktu, tidak seperti kodenya.'] },
      maker: { t: 'Si pembuat', b: ['Sibuk, tapi selalu senang ada tamu.'] },
    },
    story: [
      { id: 'top', focus: null, k: 'KanaCraft', h: 'Bengkel kecil di sebuah kamar kos, di tengah kota.', b: ['Kami membuat aplikasi untuk HP, mencoba ide, dan menaruh hasilnya di rak.', 'Gulir untuk membaca, atau jalan-jalan di kamar dan klik apa saja.'] },
      { id: 'what', focus: 'desk', k: 'Yang kami kerjakan', h: 'Aplikasi, dibuat di sini dari sketsa pertama sampai ke toko aplikasi.', b: ['Kami merancang tampilannya, menulis kodenya, dan merilisnya sendiri. Sebagian sudah rilis. Sebagian masih di meja kerja sedikit lebih lama.'] },
      { id: 'sakuin', focus: 'sakuin', k: 'Di rak', h: 'Sakuin', b: ['Sakuin menyimpan semua langganan dan kartu atau e-wallet yang membayarnya dalam satu kantong, lalu mengingatkanmu sebelum setiap tagihan.', 'Gratis dipakai. Sakuin Pro cukup sekali bayar. Segera hadir di Google Play dan App Store.'], link: ['Kunjungi sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      { id: 'how', focus: 'books', k: 'Cara kami bekerja', h: 'Kecil, berguna, dan jelas.', b: ['Setiap aplikasi kami fokus pada satu tugas, memakai kata-kata yang mudah, dan kami coba di HP sungguhan sebelum keluar dari kamar.'] },
      { id: 'hi', focus: 'board', k: 'Sapa kami', h: 'Tinggalkan catatan.', b: ['Mau menyapa atau mengerjakan sesuatu bersama? Papan catatan kami terbuka.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
    ],
    ui: {
      shot: 'Screenshot', sound: 'Suara', time: 'Waktu', close: 'Tutup', more: 'Lainnya', lang: 'English',
      walk: 'WASD untuk jalan, atau klik lantai · klik apa saja untuk melihatnya',
      walkTouch: 'Ketuk lantai untuk jalan · ketuk apa saja untuk melihatnya',
      near: 'Lihat', key: 'E', sakuin: 'Lihat Sakuin', contact: 'Sapa kami',
    },
  },
};

export type Lang = 'en' | 'id';
type Panel = { t: string; b: string[]; link?: [string, string]; tag?: string };
type Copy = {
  panels: Record<string, Panel>; ui: Record<string, string>;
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
    ui: {
      shot: 'Screenshot', sound: 'Sound', time: 'Time', close: 'Close', more: 'More', lang: 'Bahasa Indonesia',
      walk: 'Arrow keys or WASD to walk, or click the floor · click anything to look at it',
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
    ui: {
      shot: 'Screenshot', sound: 'Suara', time: 'Waktu', close: 'Tutup', more: 'Lainnya', lang: 'English',
      walk: 'Tombol panah atau WASD untuk jalan, atau klik lantai · klik apa saja untuk melihatnya',
      walkTouch: 'Ketuk lantai untuk jalan · ketuk apa saja untuk melihatnya',
      near: 'Lihat', key: 'E', sakuin: 'Lihat Sakuin', contact: 'Sapa kami',
    },
  },
};

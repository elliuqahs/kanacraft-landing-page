export type Lang = 'en' | 'id';
type Panel = { t: string; b: string[]; link?: [string, string]; tag?: string };
type Copy = {
  panels: Record<string, Panel>; ui: Record<string, string>; cats: Record<string, string>;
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
      look: 'Look', build: 'Build', erase: 'Eraser', undo: 'Undo', redo: 'Redo', shot: 'Screenshot', sound: 'Sound', time: 'Time', close: 'Close', more: 'More',
      reset: 'Reset room', export: 'Export room', import: 'Import room', lang: 'Bahasa Indonesia',
      hintLook: 'Click anything in the room to look at it · drag to move around',
      hintBuild: 'Click to place · R rotate · V another design · Esc cancel',
      hintSelect: 'Drag to move · R rotate · V another design · Delete to remove · Esc done',
      hintPick: 'Pick something to place, or click a piece to move it',
      hintErase: 'Click a piece to remove it · Esc done', fixed: 'This one stays in the room',
      blocked: "Doesn't fit there",
    },
    cats: { furniture: 'Furniture', plants: 'Plants', decor: 'Decor', lights: 'Lights' },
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
      look: 'Lihat', build: 'Hias', erase: 'Hapus', undo: 'Urungkan', redo: 'Ulangi', shot: 'Screenshot', sound: 'Suara', time: 'Waktu', close: 'Tutup', more: 'Lainnya',
      reset: 'Reset kamar', export: 'Ekspor kamar', import: 'Impor kamar', lang: 'English',
      hintLook: 'Klik apa saja di kamar untuk melihatnya · geser untuk berkeliling',
      hintBuild: 'Klik untuk menaruh · R putar · V desain lain · Esc batal',
      hintSelect: 'Geser untuk memindah · R putar · V desain lain · Delete untuk hapus · Esc selesai',
      hintPick: 'Pilih barang untuk ditaruh, atau klik barang di kamar untuk memindahnya',
      hintErase: 'Klik barang untuk menghapusnya · Esc selesai', fixed: 'Barang ini tetap di kamar',
      blocked: 'Tidak muat di situ',
    },
    cats: { furniture: 'Perabot', plants: 'Tanaman', decor: 'Dekorasi', lights: 'Lampu' },
  },
};

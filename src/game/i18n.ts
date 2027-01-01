export type Lang = 'en' | 'id';
type Panel = { t: string; b: string[]; link?: [string, string]; tag?: string };
export type Story = { id: string; focus: string | null; art?: string; h: string; b: string[]; projects?: { t: string; d: string; href: string }[]; links?: [string, string][]; note?: string };
type Copy = {
  panels: Record<string, Panel>; ui: Record<string, string>; story: Story[];
};
export const COPY: Record<Lang, Copy> = {
  en: {
    panels: {
      sakuin: { t: 'Sakuin', tag: 'Coming soon to Google Play & App Store', b: ['Sakuin keeps every subscription and the card or e-wallet that pays for it in one pocket, and reminds you before each bill.', 'Free to use. Sakuin Pro is a one-time purchase.'], link: ['Visit sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/'] },
      desk: { t: 'KanaCraft', b: ['This is our workshop. A small kos room in the middle of the city where we build apps for phones, try ideas, and keep what we make on the shelf.', 'Some of it ships. Some of it stays on the workbench a little longer.'] },
      board: { t: 'Note board', b: ['Ideas, bugs and a to-do list that never gets shorter.', 'Want to say hi or work on something together? Leave us a note.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
      window: { t: 'The city', b: ['Rooftops, lights and the odd train. The view follows the time of day where you are.'] },
      door: { t: 'The street', b: ['The street outside opens soon.'] },
      bed: { t: 'Bed', b: ['Naps are part of the process. The cat agrees.'] },
      books: { t: 'Bookshelf', b: ['Books on design and code, and a few novels for the weekend.'] },
      plant: { t: 'Plant', b: ['Still alive. Watered on schedule, unlike the code.'] },
      maker: { t: 'The maker', b: ['Busy, but always happy to see a visitor.'] },
    },
    story: [
      { id: 'top', focus: null, h: 'A small room where we make apps.', b: ['KanaCraft is a small workshop in a kos room in the middle of the city. We make apps for phones, one at a time, from the first sketch to the store.', 'This page is the room itself. Walk around, or keep scrolling.'], links: [['See the shelf', '#shelf'], ['Say hi', '#hi']] },
      { id: 'what', focus: 'desk', art: 'desk', h: 'What we make', b: ['Apps for Android and iOS. We do the whole thing ourselves: the idea, the screens, the code, and the release.', 'After launch we keep fixing and improving what is already out there.'] },
      { id: 'shelf', focus: 'sakuin', art: 'pedestal', h: 'On the shelf', b: ['Every app we finish goes on the shelf. Each one has its own page.'], projects: [{ t: 'Sakuin', d: 'Subscriptions, and the card that pays for each one.', href: 'https://sakuin.kanacraft.com/' }] },
      { id: 'how', focus: 'books', art: 'bookshelf', h: 'How we work', b: ['We keep each app small and focused on one job.', 'Buttons and messages are written in plain words.', 'Nothing leaves the room before it has run on a real phone.'] },
      { id: 'room', focus: 'maker', art: 'maker', h: 'The room', b: ['The one at the desk is the maker. He codes, reads, waters the plant, looks out the window, and goes back to the code.', 'The light outside follows the time where you are.'], note: 'WASD to walk · E to look · or click anywhere' },
      { id: 'hi', focus: 'board', art: 'plant', h: 'Say hi', b: ['Building something, or have a question about one of our apps? Write to us.'], links: [['hello@kanacraft.com', 'mailto:hello@kanacraft.com']] },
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
      desk: { t: 'KanaCraft', b: ['Ini workshop kami. Sebuah kamar kos kecil di tengah kota tempat kami membuat aplikasi untuk HP, mencoba ide, dan memajang hasilnya di rak.', 'Sebagian sudah rilis. Sebagian masih betah di workbench.'] },
      board: { t: 'Papan catatan', b: ['Ide, bug, dan daftar tugas yang tidak pernah berkurang.', 'Mau menyapa atau mengerjakan sesuatu bersama? Tinggalkan catatan untuk kami.'], link: ['hello@kanacraft.com', 'mailto:hello@kanacraft.com'] },
      window: { t: 'Kota', b: ['Atap-atap gedung, lampu, dan sesekali kereta lewat. Pemandangannya mengikuti waktu di tempatmu.'] },
      door: { t: 'Jalanan', b: ['Jalanan di luar segera dibuka.'] },
      bed: { t: 'Kasur', b: ['Tidur siang itu bagian dari proses. Kucingnya setuju.'] },
      books: { t: 'Rak buku', b: ['Buku desain dan kode, plus beberapa novel untuk akhir pekan.'] },
      plant: { t: 'Tanaman', b: ['Masih hidup. Disiram tepat waktu, tidak seperti kodenya.'] },
      maker: { t: 'Si pembuat', b: ['Sibuk, tapi selalu senang ada tamu.'] },
    },
    story: [
      { id: 'top', focus: null, h: 'Kamar kecil tempat kami membuat aplikasi.', b: ['KanaCraft adalah bengkel kecil di sebuah kamar kos di tengah kota. Kami membuat aplikasi untuk HP, satu per satu, dari sketsa pertama sampai ke toko aplikasi.', 'Halaman ini adalah kamarnya. Silakan jalan-jalan, atau terus gulir ke bawah.'], links: [['Lihat rak', '#shelf'], ['Sapa kami', '#hi']] },
      { id: 'what', focus: 'desk', art: 'desk', h: 'Yang kami buat', b: ['Aplikasi untuk Android dan iOS. Semuanya kami kerjakan sendiri: ide, tampilan, kode, sampai rilis.', 'Setelah rilis, kami terus memperbaiki dan menyempurnakan yang sudah ada.'] },
      { id: 'shelf', focus: 'sakuin', art: 'pedestal', h: 'Di rak', b: ['Setiap aplikasi yang selesai kami taruh di rak. Masing-masing punya halamannya sendiri.'], projects: [{ t: 'Sakuin', d: 'Langganan, dan kartu yang membayar masing-masing.', href: 'https://sakuin.kanacraft.com/' }] },
      { id: 'how', focus: 'books', art: 'bookshelf', h: 'Cara kami bekerja', b: ['Setiap aplikasi kami buat kecil dan fokus pada satu tugas.', 'Tombol dan pesan ditulis dengan kata-kata yang mudah dipahami.', 'Tidak ada yang keluar dari kamar sebelum jalan di HP sungguhan.'] },
      { id: 'room', focus: 'maker', art: 'maker', h: 'Kamarnya', b: ['Yang duduk di meja itu si pembuat. Dia ngoding, membaca, menyiram tanaman, melihat ke luar jendela, lalu kembali ngoding.', 'Cahaya di luar mengikuti waktu di tempatmu.'], note: 'WASD untuk jalan · E untuk melihat · atau klik di mana saja' },
      { id: 'hi', focus: 'board', art: 'plant', h: 'Sapa kami', b: ['Sedang membuat sesuatu, atau punya pertanyaan soal aplikasi kami? Tulis saja ke kami.'], links: [['hello@kanacraft.com', 'mailto:hello@kanacraft.com']] },
    ],
    ui: {
      shot: 'Screenshot', sound: 'Suara', time: 'Waktu', close: 'Tutup', more: 'Lainnya', lang: 'English',
      walk: 'WASD untuk jalan, atau klik lantai · klik apa saja untuk melihatnya',
      walkTouch: 'Ketuk lantai untuk jalan · ketuk apa saja untuk melihatnya',
      near: 'Lihat', key: 'E', sakuin: 'Rak', contact: 'Sapa kami',
    },
  },
};

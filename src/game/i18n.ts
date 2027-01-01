export type Lang = 'en' | 'id';
type Panel = { t: string; b: string[]; link?: [string, string]; tag?: string };
export type Story = { id: string; focus: string | null; k?: string; h: string; b: string[]; tag?: string; chips?: string[]; list?: { i: string; t: string; d: string }[]; links?: [string, string][]; keys?: [string, string][] };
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
      { id: 'top', focus: null, k: 'KanaCraft', h: 'A small workshop in a kos room, in the middle of the city.', b: ['We build apps for phones, try ideas, and keep what we make on the shelf. This page is the room itself: scroll to read, or walk around and click anything.'], chips: ['Mobile apps', 'UI design', 'Android & iOS'], links: [['See what is on the shelf', '#sakuin'], ['Say hi', '#hi']] },
      { id: 'what', focus: 'desk', k: 'What we do', h: 'Apps, made here from the first sketch to the store.', b: ['We design the screens, write the code and ship it ourselves. Some of it ships. Some of it stays on the workbench a little longer.'], list: [
        { i: 'pencil', t: 'Idea and design', d: 'We sketch the flow, try it on paper, then design every screen and state.' },
        { i: 'code', t: 'Build', d: 'We write the app and test it on real phones, not only in a simulator.' },
        { i: 'rocket', t: 'Ship and care', d: 'We publish to the stores and keep improving it after launch.' },
      ] },
      { id: 'sakuin', focus: 'sakuin', k: 'On the shelf', h: 'Sakuin', tag: 'Coming soon to Google Play & App Store', b: ['Sakuin keeps every subscription and the card or e-wallet that pays for it in one pocket, and reminds you before each bill.'], list: [
        { i: 'list', t: 'Every subscription in one list', d: 'Streaming, cloud storage, apps, memberships.' },
        { i: 'card', t: 'Which card pays what', d: 'Link each subscription to the card or e-wallet it is charged to.' },
        { i: 'bell', t: 'Reminders before each bill', d: 'A nudge before the charge, not after it.' },
        { i: 'split', t: 'Split a plan', d: 'Share a family or group plan and see who owes what.' },
      ], links: [['Visit sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/']], chips: ['Free to use', 'Sakuin Pro: one-time purchase'] },
      { id: 'how', focus: 'books', k: 'How we work', h: 'Small, useful, and plain.', b: ['A few rules we keep on the note board:'], list: [
        { i: 'one', t: 'One job per app', d: 'Each app does one thing well instead of many things halfway.' },
        { i: 'chat', t: 'Plain words', d: 'Buttons and messages you understand the first time you read them.' },
        { i: 'phone', t: 'Real phones', d: 'Nothing leaves the room before it has run on a real phone.' },
      ] },
      { id: 'room', focus: 'maker', k: 'About this room', h: 'Say hi to the maker.', b: ['He codes at the desk, checks the bookshelf, waters the plant and looks out the window, then goes back to the code. The view and the light follow the time of day where you are.'], keys: [['W A S D', 'walk'], ['E', 'look at what is next to you'], ['Click', 'walk there and look']] },
      { id: 'hi', focus: 'board', k: 'Say hi', h: 'Leave us a note.', b: ['Tell us what you are building, ask about an app, or just say hi.'], links: [['hello@kanacraft.com', 'mailto:hello@kanacraft.com']], list: [{ i: 'mail', t: 'Questions about Sakuin', d: 'sakuin@kanacraft.com' }] },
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
      { id: 'top', focus: null, k: 'KanaCraft', h: 'Bengkel kecil di sebuah kamar kos, di tengah kota.', b: ['Kami membuat aplikasi untuk HP, mencoba ide, dan menaruh hasilnya di rak. Halaman ini adalah kamarnya: gulir untuk membaca, atau jalan-jalan dan klik apa saja.'], chips: ['Aplikasi mobile', 'Desain UI', 'Android & iOS'], links: [['Lihat isi rak', '#sakuin'], ['Sapa kami', '#hi']] },
      { id: 'what', focus: 'desk', k: 'Yang kami kerjakan', h: 'Aplikasi, dibuat di sini dari sketsa pertama sampai ke toko aplikasi.', b: ['Kami merancang tampilannya, menulis kodenya, dan merilisnya sendiri. Sebagian sudah rilis. Sebagian masih di meja kerja sedikit lebih lama.'], list: [
        { i: 'pencil', t: 'Ide dan desain', d: 'Kami membuat sketsa alur, mencobanya di kertas, lalu mendesain setiap layar dan kondisinya.' },
        { i: 'code', t: 'Pembuatan', d: 'Kami menulis aplikasinya dan mengujinya di HP sungguhan, bukan hanya di simulator.' },
        { i: 'rocket', t: 'Rilis dan rawat', d: 'Kami merilis ke toko aplikasi dan terus memperbaikinya setelah rilis.' },
      ] },
      { id: 'sakuin', focus: 'sakuin', k: 'Di rak', h: 'Sakuin', tag: 'Segera hadir di Google Play & App Store', b: ['Sakuin menyimpan semua langganan dan kartu atau e-wallet yang membayarnya dalam satu kantong, lalu mengingatkanmu sebelum setiap tagihan.'], list: [
        { i: 'list', t: 'Semua langganan dalam satu daftar', d: 'Streaming, penyimpanan cloud, aplikasi, keanggotaan.' },
        { i: 'card', t: 'Kartu mana bayar apa', d: 'Hubungkan setiap langganan dengan kartu atau e-wallet yang ditagih.' },
        { i: 'bell', t: 'Pengingat sebelum tagihan', d: 'Diingatkan sebelum ditagih, bukan sesudahnya.' },
        { i: 'split', t: 'Patungan paket', d: 'Bagi paket keluarga atau grup dan lihat siapa yang belum bayar.' },
      ], links: [['Kunjungi sakuin.kanacraft.com', 'https://sakuin.kanacraft.com/']], chips: ['Gratis dipakai', 'Sakuin Pro: cukup sekali bayar'] },
      { id: 'how', focus: 'books', k: 'Cara kami bekerja', h: 'Kecil, berguna, dan jelas.', b: ['Beberapa aturan yang kami tempel di papan catatan:'], list: [
        { i: 'one', t: 'Satu aplikasi, satu tugas', d: 'Setiap aplikasi mengerjakan satu hal dengan baik, bukan banyak hal setengah-setengah.' },
        { i: 'chat', t: 'Kata-kata yang jelas', d: 'Tombol dan pesan yang langsung dipahami sejak pertama dibaca.' },
        { i: 'phone', t: 'HP sungguhan', d: 'Tidak ada yang keluar dari kamar sebelum jalan di HP sungguhan.' },
      ] },
      { id: 'room', focus: 'maker', k: 'Tentang kamar ini', h: 'Sapa si pembuat.', b: ['Dia ngoding di meja, mengecek rak buku, menyiram tanaman, melihat ke luar jendela, lalu kembali ngoding. Pemandangan dan cahayanya ikut waktu di tempatmu.'], keys: [['W A S D', 'jalan'], ['E', 'lihat yang ada di dekatmu'], ['Klik', 'jalan ke sana dan lihat']] },
      { id: 'hi', focus: 'board', k: 'Sapa kami', h: 'Tinggalkan catatan.', b: ['Ceritakan apa yang sedang kamu buat, tanya soal aplikasi, atau sekadar menyapa.'], links: [['hello@kanacraft.com', 'mailto:hello@kanacraft.com']], list: [{ i: 'mail', t: 'Pertanyaan tentang Sakuin', d: 'sakuin@kanacraft.com' }] },
    ],
    ui: {
      shot: 'Screenshot', sound: 'Suara', time: 'Waktu', close: 'Tutup', more: 'Lainnya', lang: 'English',
      walk: 'WASD untuk jalan, atau klik lantai · klik apa saja untuk melihatnya',
      walkTouch: 'Ketuk lantai untuk jalan · ketuk apa saja untuk melihatnya',
      near: 'Lihat', key: 'E', sakuin: 'Lihat Sakuin', contact: 'Sapa kami',
    },
  },
};

import GameClient from '@/components/GameClient';

export default function Home() {
  return (
    <main>
      <section className="sr" aria-label="KanaCraft">
        <h1>KanaCraft</h1>
        <p>KanaCraft is our workshop: a small room in the city where we build useful apps, try ideas, and put what we make on the shelf.</p>
        <h2>On the shelf</h2>
        <p>Sakuin keeps every subscription and the card or e-wallet that pays for it in one pocket, and reminds you before each bill. <a href="https://sakuin.kanacraft.com/">sakuin.kanacraft.com</a></p>
        <h2>Say hello</h2>
        <p><a href="mailto:hello@kanacraft.com">hello@kanacraft.com</a></p>
      </section>
      <GameClient />
    </main>
  );
}

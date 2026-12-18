import { ShooterGame } from "@/components/game/shooter-game";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_top,#0c2340,#05070d_70%)] px-4 py-6">
      <ShooterGame />
    </main>
  );
}

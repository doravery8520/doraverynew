"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bomb, Heart, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { Game, H, W, type HudState, type InputState } from "@/game/engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Phase = "title" | "playing" | "paused" | "over";

const HS_KEY = "game01-highscore";
const HS_EVENT = "game01-highscore-change";

function subscribeHighScore(cb: () => void) {
  window.addEventListener(HS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(HS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const getHighScore = () => Number(localStorage.getItem(HS_KEY) ?? 0);
const getServerHighScore = () => 0;

function saveHighScore(score: number) {
  if (score > getHighScore()) {
    localStorage.setItem(HS_KEY, String(score));
    window.dispatchEvent(new Event(HS_EVENT));
  }
}

const KEY_MAP: Record<string, keyof InputState> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  Space: "fire",
  KeyZ: "fire",
  KeyJ: "fire",
  KeyX: "bomb",
  KeyK: "bomb",
};

const fmt = (n: number) => n.toString().padStart(7, "0");

export function ShooterGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const phaseRef = useRef<Phase>("title");
  const [phase, setPhaseState] = useState<Phase>("title");
  const [hud, setHud] = useState<HudState>({ score: 0, lives: 3, area: 1, power: 1 });
  const [lastScore, setLastScore] = useState(0);
  const highScore = useSyncExternalStore(
    subscribeHighScore,
    getHighScore,
    getServerHighScore,
  );

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const start = useCallback(() => {
    gameRef.current?.reset();
    setPhase("playing");
  }, [setPhase]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === "playing") setPhase("paused");
    else if (phaseRef.current === "paused") setPhase("playing");
  }, [setPhase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const game = new Game({
      onHud: setHud,
      onGameOver: (score) => {
        saveHighScore(score);
        setLastScore(score);
        setPhase("over");
      },
    });
    gameRef.current = game;

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const ph = phaseRef.current;
      if (ph === "playing") game.update(dt);
      else if (ph === "title") game.idle(dt);
      game.render(ctx, ph !== "title");
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      const k = KEY_MAP[e.code];
      if (k) {
        game.input[k] = true;
        e.preventDefault();
      }
      if (e.code === "KeyP" || e.code === "Escape") togglePause();
      if (e.code === "Enter") {
        const ph = phaseRef.current;
        if (ph === "title" || ph === "over") start();
        else if (ph === "paused") togglePause();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = KEY_MAP[e.code];
      if (k) game.input[k] = false;
    };
    const onBlur = () => {
      for (const k of Object.keys(game.input) as (keyof InputState)[]) {
        game.input[k] = false;
      }
      if (phaseRef.current === "playing") setPhase("paused");
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [setPhase, start, togglePause]);

  const toGame = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const game = gameRef.current;
    if (!game || phaseRef.current !== "playing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    game.pointer = { active: true, ...toGame(e) };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const game = gameRef.current;
    if (!game?.pointer.active) return;
    game.pointer = { active: true, ...toGame(e) };
  };
  const onPointerUp = () => {
    if (gameRef.current) gameRef.current.pointer.active = false;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {/* HUD */}
      <div className="flex w-full items-center justify-between gap-2 font-mono text-sm">
        <div className="flex flex-col">
          <span className="text-[10px] tracking-widest text-muted-foreground">SCORE</span>
          <span className="text-lg font-bold tabular-nums">{fmt(hud.score)}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Badge variant="secondary">AREA {hud.area}</Badge>
          <Badge variant="outline" className="gap-1">
            <Zap className="size-3 text-amber-400" />
            PWR {hud.power}
          </Badge>
          <Badge variant="outline" className="gap-1">
            {Array.from({ length: Math.max(0, hud.lives) }).map((_, i) => (
              <Heart key={i} className="size-3 fill-rose-500 text-rose-500" />
            ))}
            {hud.lives <= 0 && "—"}
          </Badge>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] tracking-widest text-muted-foreground">HI-SCORE</span>
          <span className="text-lg font-bold tabular-nums">
            {fmt(Math.max(highScore, hud.score))}
          </span>
        </div>
      </div>

      {/* 게임 화면 */}
      <div className="relative overflow-hidden rounded-xl border border-border shadow-2xl shadow-sky-950/50">
        <canvas
          ref={canvasRef}
          className="block aspect-[3/4] h-[min(72vh,640px)] w-auto touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        {phase !== "playing" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 p-6 backdrop-blur-[2px]">
            {phase === "title" && (
              <Card className="w-full max-w-xs text-center">
                <CardHeader>
                  <CardTitle className="font-mono text-2xl tracking-widest">
                    STRATO STRIKE
                  </CardTitle>
                  <CardDescription>
                    하늘의 적은 레이저로, 땅의 적은 폭탄으로 격파하세요.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-1 text-left text-xs text-muted-foreground">
                  <p>
                    <b className="text-foreground">이동</b> 방향키 / WASD
                  </p>
                  <p>
                    <b className="text-foreground">레이저</b> Space / Z (누르고 있기)
                  </p>
                  <p>
                    <b className="text-foreground">폭탄</b> X — 조준점 위치에 떨어짐
                  </p>
                  <p>
                    <b className="text-foreground">일시정지</b> P / Esc
                  </p>
                  <p>
                    <b className="text-foreground">터치</b> 드래그 이동 + 자동 사격
                  </p>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" size="lg" onClick={start}>
                    <Play /> 게임 시작 (Enter)
                  </Button>
                </CardFooter>
              </Card>
            )}
            {phase === "paused" && (
              <Card className="w-full max-w-xs text-center">
                <CardHeader>
                  <CardTitle className="font-mono text-2xl tracking-widest">PAUSED</CardTitle>
                  <CardDescription>잠시 쉬어가는 중</CardDescription>
                </CardHeader>
                <CardFooter className="flex-col gap-2">
                  <Button className="w-full" onClick={togglePause}>
                    <Play /> 계속하기
                  </Button>
                  <Button className="w-full" variant="outline" onClick={start}>
                    <RotateCcw /> 처음부터
                  </Button>
                </CardFooter>
              </Card>
            )}
            {phase === "over" && (
              <Card className="w-full max-w-xs text-center">
                <CardHeader>
                  <CardTitle className="font-mono text-2xl tracking-widest text-rose-400">
                    GAME OVER
                  </CardTitle>
                  <CardDescription>
                    {lastScore >= highScore && lastScore > 0
                      ? "🎉 신기록 달성!"
                      : "다시 도전해 보세요"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="font-mono">
                  <div className="text-3xl font-bold tabular-nums">{fmt(lastScore)}</div>
                  <div className="text-xs text-muted-foreground">
                    최고 점수 {fmt(highScore)}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" size="lg" onClick={start}>
                    <RotateCcw /> 다시 하기 (Enter)
                  </Button>
                </CardFooter>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* 하단 컨트롤 */}
      <div className="flex w-full gap-2">
        <Button
          variant="secondary"
          className="h-12 flex-1"
          disabled={phase !== "playing"}
          onPointerDown={() => gameRef.current?.requestBomb()}
        >
          <Bomb /> 폭탄 (X)
        </Button>
        <Button
          variant="outline"
          className="h-12"
          disabled={phase === "title" || phase === "over"}
          onClick={togglePause}
        >
          {phase === "paused" ? <Play /> : <Pause />}
        </Button>
      </div>
    </div>
  );
}

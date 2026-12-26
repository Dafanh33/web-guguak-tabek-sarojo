"use client";

import { useRef, useState } from "react";
import { Camera, Crosshair, RotateCcw, ChevronUp, ChevronDown } from "lucide-react";

interface StickVec {
  x: number;
  y: number;
}

interface DualTouchJoysticksProps {
  leftStickRef: React.MutableRefObject<StickVec>;
  rightStickRef: React.MutableRefObject<StickVec>;
  gimbalTouchRef: React.MutableRefObject<number>;
  onToggleCamera: () => void;
  onMarkPoint: () => void;
  onResetPosition: () => void;
  cameraLabel: string;
}

function VirtualStickPad({
  title,
  subLabel,
  vecRef,
}: {
  title: string;
  subLabel: string;
  vecRef: React.MutableRefObject<StickVec>;
}) {
  const [knob, setKnob] = useState<StickVec>({ x: 0, y: 0 });
  const originRef = useRef<{ x: number; y: number; pointerId: number | null }>({
    x: 0,
    y: 0,
    pointerId: null,
  });
  const maxR = 44;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (originRef.current.pointerId !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    originRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      pointerId: e.pointerId,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (originRef.current.pointerId !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (originRef.current.pointerId !== e.pointerId) return;
    originRef.current.pointerId = null;
    setKnob({ x: 0, y: 0 });
    vecRef.current = { x: 0, y: 0 };
  }

  function updateStick(clientX: number, clientY: number) {
    const dx = clientX - originRef.current.x;
    const dy = clientY - originRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * clamped;
    const ny = Math.sin(angle) * clamped;
    setKnob({ x: nx, y: ny });
    // +y is up on stick (inverted screen Y)
    vecRef.current = { x: nx / maxR, y: -ny / maxR };
  }

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#171513]/45 backdrop-blur-md border-2 border-amber-300/55 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-2xl"
        aria-label={title}
      >
        {/* Crosshair guide rings */}
        <div className="pointer-events-none absolute inset-3 rounded-full border border-white/15" />
        <div className="pointer-events-none absolute w-full h-px bg-white/15" />
        <div className="pointer-events-none absolute h-full w-px bg-white/15" />
        <div
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-amber-300 to-songket border-2 border-white shadow-lg"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
      <div className="px-2.5 py-0.5 rounded-full bg-[#171513]/75 border border-amber-300/30 text-[10px] font-semibold text-amber-100 text-center">
        {title} · <span className="text-stone-300 font-normal">{subLabel}</span>
      </div>
    </div>
  );
}

export function DualTouchJoysticks({
  leftStickRef,
  rightStickRef,
  gimbalTouchRef,
  onToggleCamera,
  onMarkPoint,
  onResetPosition,
  cameraLabel,
}: DualTouchJoysticksProps) {
  return (
    <>
      {/* Left Stick: Throttle (Up/Down) & Yaw (Left/Right) */}
      <div className="fixed bottom-5 left-4 sm:left-6 z-30">
        <VirtualStickPad
          title="Throttle & Yaw"
          subLabel="Naik/Turun · Putar"
          vecRef={leftStickRef}
        />
      </div>

      {/* Right Stick: Pitch (Forward/Back) & Roll (Left/Right) */}
      <div className="fixed bottom-5 right-4 sm:right-6 z-30">
        <VirtualStickPad
          title="Pitch & Roll"
          subLabel="Maju/Mundur · Geser"
          vecRef={rightStickRef}
        />
      </div>

      {/* Quick Touch Action Bar (Right Edge Center) */}
      <div className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2">
        <button
          type="button"
          onPointerDown={() => (gimbalTouchRef.current = 1)}
          onPointerUp={() => (gimbalTouchRef.current = 0)}
          onPointerLeave={() => (gimbalTouchRef.current = 0)}
          className="w-11 h-11 rounded-xl bg-[#171513]/75 hover:bg-emeraldNagari backdrop-blur-md border border-amber-300/40 text-white flex flex-col items-center justify-center shadow-lg"
          title="Dongak Gimbal"
          aria-label="Dongak gimbal ke atas"
        >
          <ChevronUp className="w-4 h-4 text-amber-300" />
          <span className="text-[8px] font-bold">GMB</span>
        </button>
        <button
          type="button"
          onPointerDown={() => (gimbalTouchRef.current = -1)}
          onPointerUp={() => (gimbalTouchRef.current = 0)}
          onPointerLeave={() => (gimbalTouchRef.current = 0)}
          className="w-11 h-11 rounded-xl bg-[#171513]/75 hover:bg-emeraldNagari backdrop-blur-md border border-amber-300/40 text-white flex flex-col items-center justify-center shadow-lg"
          title="Tunduk Gimbal"
          aria-label="Tunduk gimbal ke bawah"
        >
          <ChevronDown className="w-4 h-4 text-amber-300" />
          <span className="text-[8px] font-bold">GMB</span>
        </button>
        <button
          type="button"
          onClick={onToggleCamera}
          className="w-11 h-11 rounded-xl bg-[#171513]/75 hover:bg-emeraldNagari backdrop-blur-md border border-amber-300/40 text-white flex flex-col items-center justify-center shadow-lg"
          title="Ganti Kamera"
          aria-label="Ganti kamera"
        >
          <Camera className="w-4 h-4 text-emerald-300" />
          <span className="text-[8px] font-bold">{cameraLabel}</span>
        </button>
        <button
          type="button"
          onClick={onMarkPoint}
          className="w-11 h-11 rounded-xl bg-songket-gold hover:bg-tanahLiek border border-amber-200/70 text-white flex flex-col items-center justify-center shadow-lg"
          title="Tandai Titik GPS"
          aria-label="Tandai titik GPS dari udara"
        >
          <Crosshair className="w-4 h-4" />
          <span className="text-[8px] font-bold">PIN</span>
        </button>
        <button
          type="button"
          onClick={onResetPosition}
          className="w-11 h-11 rounded-xl bg-[#171513]/75 hover:bg-marawa backdrop-blur-md border border-amber-300/40 text-white flex flex-col items-center justify-center shadow-lg"
          title="Reset Posisi Drone"
          aria-label="Reset posisi drone"
        >
          <RotateCcw className="w-4 h-4 text-amber-200" />
          <span className="text-[8px] font-bold">RST</span>
        </button>
      </div>
    </>
  );
}

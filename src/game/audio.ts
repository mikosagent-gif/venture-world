let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, gain: number, type: OscillatorType = "square") {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

export function unlockAudio() {
  audio();
}

export function playChime(
  kind: "enter" | "quest" | "kill" | "deny" | "hit" | "xp" | "level" | "boss" | "crit" | "chest" | "profit",
  muted: boolean,
) {
  if (muted) return;
  if (kind === "enter") {
    tone(523, 0, 0.12, 0.05);
    tone(784, 0.1, 0.16, 0.045);
  } else if (kind === "quest") {
    tone(523, 0, 0.1, 0.05);
    tone(659, 0.09, 0.1, 0.05);
    tone(784, 0.18, 0.18, 0.05);
  } else if (kind === "kill") {
    tone(392, 0, 0.12, 0.045, "triangle");
    tone(311, 0.1, 0.18, 0.04, "triangle");
  } else if (kind === "hit") {
    tone(180, 0, 0.08, 0.04, "sawtooth");
    tone(420, 0.04, 0.06, 0.03, "square");
  } else if (kind === "xp") {
    tone(660, 0, 0.08, 0.04, "triangle");
    tone(880, 0.07, 0.12, 0.04, "triangle");
  } else if (kind === "level") {
    tone(523, 0, 0.1, 0.05);
    tone(659, 0.1, 0.1, 0.05);
    tone(784, 0.2, 0.1, 0.05);
    tone(1046, 0.3, 0.22, 0.05);
  } else if (kind === "crit") {
    tone(880, 0, 0.08, 0.05);
    tone(1174, 0.07, 0.1, 0.05);
    tone(1568, 0.16, 0.16, 0.045);
  } else if (kind === "chest") {
    tone(330, 0, 0.08, 0.04, "triangle");
    tone(494, 0.08, 0.08, 0.04, "triangle");
    tone(659, 0.16, 0.18, 0.05, "triangle");
  } else if (kind === "profit") {
    tone(392, 0, 0.1, 0.04, "triangle");
    tone(523, 0.09, 0.14, 0.045, "triangle");
  } else if (kind === "boss") {
    tone(110, 0, 0.16, 0.05, "sawtooth");
    tone(146, 0.12, 0.18, 0.045, "sawtooth");
    tone(196, 0.26, 0.24, 0.04, "triangle");
  } else {
    tone(220, 0, 0.12, 0.04, "sawtooth");
  }
}

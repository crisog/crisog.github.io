import type { Weather } from "./weather";
import {
  defineCue,
  play,
  setEnabled,
  start,
  type Handle,
} from "@anaarsonist/ruido";
import {
  air,
  click,
  knock,
  noise,
  thud,
  tick,
  tone,
} from "@anaarsonist/ruido/layers";

const key = defineCue({
  vary: { pitch: 0.035, level: 0.06 },
  layers: [
    click(2200, { peak: 0.23, decay: 0.018 }),
    knock(330, { peak: 0.09, decay: 0.044, offset: 0.005 }),
    thud(560, { peak: 0.44, decay: 0.11, offset: 0.009 }),
    click(1650, { peak: 0.24, decay: 0.026, offset: 0.14 }),
    knock(490, { peak: 0.043, decay: 0.033, offset: 0.145 }),
  ],
});

const ignition = defineCue({
  layers: [
    thud(290, { peak: 0.36, decay: 0.38, offset: 0.18 }),
    air(3100, 740, { attack: 0.04, decay: 0.7, peak: 0.125, offset: 0.21 }),
    tick(3900, { peak: 0.08, offset: 0.26, pan: -0.3 }),
    tick(2700, { peak: 0.06, offset: 0.31, pan: 0.23 }),
    tick(4600, { peak: 0.04, offset: 0.38, pan: -0.1 }),
  ],
});

const shutdown = defineCue({
  layers: [
    air(1250, 240, { peak: 0.11, attack: 0.08, decay: 0.38, offset: 0.08 }),
    thud(350, { peak: 0.26, decay: 0.12, offset: 0.35 }),
    tick(1300, { peak: 0.12, offset: 0.36 }),
  ],
});

const drop = defineCue({
  room: 0,
  vary: { pitch: 0.32, level: 0.35 },
  layers: [
    noise({ frequency: 2700, q: 1.7, peak: 0.072, decay: 0.027 }),
    knock(810, { peak: 0.019, decay: 0.035 }),
  ],
});

function ambience(weather?: Weather) {
  const { rain = 0, wind = 0, storm = false } = weather ?? {};
  return defineCue({
    room: 0,
    layers: [
      noise({
        color: "pink",
        frequency: 390,
        q: 0.68,
        peak: 0.031 + wind * 0.055,
        attack: 0.9,
        sustain: 0.8,
        release: 0.55,
        tremolo: { rate: 0.17, depth: 0.08 + wind * 0.45 },
      }),
      tone({
        frequency: 120,
        attack: 0.86,
        peak: 0.006,
        sustain: 0.75,
        release: 0.5,
      }),
      noise({
        color: "pink",
        type: "bandpass",
        frequency: 1950,
        q: 0.56,
        peak: rain * 0.115,
        attack: 0.8,
        sustain: 0.92,
        release: 0.45,
        pan: -0.38,
        tremolo: { rate: 0.57, depth: 0.1 },
      }),
      noise({
        color: "brown",
        frequency: 105,
        peak: storm ? 0.085 : 0,
        attack: 1.2,
        sustain: 0.8,
        release: 0.55,
        tremolo: { rate: 0.082, depth: 0.93 },
      }),
    ],
  });
}

type SoundParams = {
  control: HTMLButtonElement;
  isPowered: () => boolean;
};

export function setupSound({ control, isPowered }: SoundParams) {
  let background: Handle | undefined;
  let room = ambience();
  let rain = 0;
  let patter: number | undefined;
  function scheduleDrop() {
    if (!rain) {
      return;
    }
    patter = window.setTimeout(
      () => {
        play(drop, { pan: Math.random() - 0.7 });
        scheduleDrop();
      },
      (45 + Math.random() * 155) / rain,
    );
  }

  function updateSound() {
    clearTimeout(patter);
    control.hidden = Boolean(document.getElementById("reader"));
    const audible = !control.hidden && !document.hidden;
    setEnabled(audible);
    if (audible && isPowered() && control.ariaPressed === "true") {
      background ??= start(room);
      scheduleDrop();
      return;
    }
    if (isPowered()) {
      background?.stop();
    } else {
      background?.release();
    }
    background = undefined;
  }

  updateSound();
  document.addEventListener("astro:after-swap", updateSound);
  document.addEventListener("click", (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest("#desktop a:not([data-article]), #desktop summary")
    ) {
      play("type", { volume: 0.36 });
    }
  });
  control.addEventListener("click", () => {
    control.ariaPressed = String(control.ariaPressed !== "true");
    updateSound();
  });
  document.addEventListener("visibilitychange", updateSound);

  return {
    setWeather(weather?: Weather) {
      background?.release();
      background = undefined;
      rain = weather?.rain ?? 0;
      room = ambience(weather);
      updateSound();
    },
    playPower() {
      play(key, { pan: 0.24 });
      play(isPowered() ? ignition : shutdown);
      updateSound();
    },
  };
}

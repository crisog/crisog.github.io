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

const fan = defineCue({
  room: 0,
  layers: [
    noise({
      color: "pink",
      frequency: 390,
      q: 0.68,
      peak: 0.066,
      attack: 0.9,
      sustain: 0.8,
      release: 0.55,
      tremolo: { rate: 0.32, depth: 0.08 },
    }),
    tone({
      frequency: 75,
      glideTo: 119,
      glideTime: 0.85,
      attack: 0.86,
      peak: 0.006,
      sustain: 0.75,
      release: 0.5,
    }),
  ],
});

type SoundParams = {
  control: HTMLButtonElement;
  isPowered: () => boolean;
};

export function setupSound({ control, isPowered }: SoundParams) {
  let motor: Handle | undefined;

  function updateSound() {
    control.hidden = Boolean(document.getElementById("reader"));
    const audible = !control.hidden && !document.hidden;
    setEnabled(audible);
    if (audible && isPowered() && control.ariaPressed === "true") {
      motor ??= start(fan);
      return;
    }
    if (isPowered()) {
      motor?.stop();
    } else {
      motor?.release();
    }
    motor = undefined;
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

  return () => {
    play(key, { pan: 0.24 });
    play(isPowered() ? ignition : shutdown);
    updateSound();
  };
}

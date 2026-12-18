const FORECAST =
  "https://api.open-meteo.com/v1/forecast?latitude=18.4861&longitude=-69.9312&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&timezone=America/Santo_Domingo";

export type Weather = {
  cloud: number;
  rain: number;
  wind: number;
  storm: boolean;
  humidity: number;
  temperature: number;
};

async function conditions(): Promise<Weather | undefined> {
  const response = await fetch(FORECAST, {
    signal: AbortSignal.timeout(6000),
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) {
    return;
  }

  const { current } = await response.json();
  if (!current) {
    return;
  }
  const {
    temperature_2m: temperature,
    relative_humidity_2m: humidity,
    precipitation,
    weather_code: code,
    wind_speed_10m: speed,
  } = current;
  if (
    ![temperature, humidity, precipitation, code, speed].every(Number.isFinite)
  ) {
    return;
  }

  // WMO codes distinguish drizzle and showers even when the interval total rounds to zero.
  const storm = code >= 95;
  const showers = code >= 80 && code <= 82;
  const wet = (code >= 51 && code <= 67) || showers || storm;
  const rain = Math.min(
    1,
    Math.max(wet ? 0.22 : 0, Math.sqrt(precipitation / 3)),
  );
  const cloud = code <= 3 ? code / 3 : 1;
  return {
    cloud: Math.max(cloud, rain),
    rain,
    wind: Math.min(speed / 45, 1),
    storm,
    temperature,
    humidity,
  };
}

export function watchWeather(apply: (weather?: Weather) => void) {
  let next = 0;
  async function refresh() {
    if (
      document.hidden ||
      document.getElementById("reader") ||
      Date.now() < next
    ) {
      return;
    }
    next = Date.now() + 15 * 60_000;
    apply(await conditions().catch(() => undefined));
  }
  refresh();
  setInterval(refresh, 60_000);
  document.addEventListener("visibilitychange", refresh);
  document.addEventListener("astro:page-load", refresh);
}

// What is happening now: sun, weather, air and headlines. Everything that
// comes from outside is treated as plain text and plain numbers.
const AT = [80.0499, 15.5057];
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const get = async (u) => {
  const r = await fetch(u, { signal: AbortSignal.timeout(12000), credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
};

/** Direction to the sun over Ongole: x east, y south, z up. */
export function sun(when = new Date()) {
  const rad = Math.PI / 180, d = when / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * rad, L = 280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  const e = (23.439 - 0.00000036 * d) * rad, l = L * rad, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l));
  const H = (((18.697374558 + 24.06570982441908 * d) * 15 + AT[0]) % 360) * rad - ra, p = AT[1] * rad;
  const z = Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H);
  return [-Math.cos(dec) * Math.sin(H), -(Math.sin(dec) * Math.cos(p) - Math.cos(dec) * Math.sin(p) * Math.cos(H)), z];
}

const SKY = [[0, "Clear"], [1, "Mostly clear"], [2, "Partly cloudy"], [3, "Cloudy"], [48, "Fog"], [57, "Drizzle"], [67, "Rain"], [77, "Snow"], [82, "Showers"], [99, "Thunderstorm"]];
const AIR = [[50, "good"], [100, "moderate"], [150, "poor for sensitive groups"], [200, "unhealthy"], [300, "very unhealthy"], [999, "hazardous"]];
const upTo = (list, v) => list.find(([top]) => v <= top)?.[1] ?? "";

/** Current weather from Open-Meteo; parts that fail are null. */
export async function weather() {
  const q = `latitude=${AT[1]}&longitude=${AT[0]}&timezone=Asia%2FKolkata`;
  const [w, a] = await Promise.allSettled([
    get(`https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,precipitation`),
    get(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi,pm2_5`),
  ]);
  const c = w.value?.current ?? {}, air = num(a.value?.current?.us_aqi, 0, 999), code = num(c.weather_code, 0, 99);
  const temp = num(c.temperature_2m, -20, 60);
  if (temp === null && air === null) throw new Error("no weather");
  return { temp, code, sky: code === null ? "" : upTo(SKY, code), cloud: num(c.cloud_cover, 0, 100), wind: num(c.wind_speed_10m, 0, 400), rain: num(c.precipitation, 0, 500), air, airWord: air === null ? "" : upTo(AIR, air) };
}

/** Headlines gathered by scripts/build_news.py. */
export async function news() {
  const d = await get(new URL("data/news.json", document.baseURI));
  return { at: new Date(d.at), items: (Array.isArray(d.items) ? d.items : []).filter((s) => typeof s.title === "string" && /^https:\/\//.test(s.url)).map((s) => ({ ...s, at: new Date(s.at) })) };
}
export const ago = (t) => {
  const h = (Date.now() - t) / 36e5;
  return h < 1 ? "just now" : h < 24 ? `${Math.round(h)} h ago` : h < 48 ? "yesterday" : h < 24 * 14 ? `${Math.round(h / 24)} days ago` : t.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
};

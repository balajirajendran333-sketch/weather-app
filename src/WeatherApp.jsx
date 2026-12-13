import React, { useState, useEffect, useCallback, useRef } from "react";

/* ---------------------------------------------------------
   Sky Almanac — a weather app that reads like a hand-kept
   record of the sky, not a SaaS dashboard.

   UPDATE: the background now animates to match the live
   weather of whichever city you search (Madurai, London, ...):
   rain, storm + lightning, snow, fog, drifting clouds,
   a glowing sun by day, a moon and twinkling stars by night.
--------------------------------------------------------- */

const FONT_LINK_ID = "sky-almanac-fonts";
function useFonts() {
  useEffect(() => {
    if (document.getElementById(FONT_LINK_ID)) return;
    const link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,500;0,9..144,600;1,9..144,500&family=Space+Grotesk:wght@400;500;600&display=swap";
    document.head.appendChild(link);
  }, []);
}

// --- Weather code -> description / palette / glyph family -----------------
const WMO = {
  0: { label: "Clear sky", mood: "clear" },
  1: { label: "Mostly clear", mood: "clear" },
  2: { label: "Partly cloudy", mood: "cloud" },
  3: { label: "Overcast", mood: "cloud" },
  45: { label: "Fog", mood: "fog" },
  48: { label: "Rime fog", mood: "fog" },
  51: { label: "Light drizzle", mood: "rain" },
  53: { label: "Drizzle", mood: "rain" },
  55: { label: "Dense drizzle", mood: "rain" },
  56: { label: "Freezing drizzle", mood: "rain" },
  57: { label: "Freezing drizzle", mood: "rain" },
  61: { label: "Light rain", mood: "rain" },
  63: { label: "Rain", mood: "rain" },
  65: { label: "Heavy rain", mood: "rain" },
  66: { label: "Freezing rain", mood: "rain" },
  67: { label: "Freezing rain", mood: "rain" },
  71: { label: "Light snow", mood: "snow" },
  73: { label: "Snow", mood: "snow" },
  75: { label: "Heavy snow", mood: "snow" },
  77: { label: "Snow grains", mood: "snow" },
  80: { label: "Light showers", mood: "rain" },
  81: { label: "Showers", mood: "rain" },
  82: { label: "Violent showers", mood: "rain" },
  85: { label: "Snow showers", mood: "snow" },
  86: { label: "Snow showers", mood: "snow" },
  95: { label: "Thunderstorm", mood: "storm" },
  96: { label: "Thunderstorm, hail", mood: "storm" },
  99: { label: "Thunderstorm, hail", mood: "storm" },
};
const moodOf = (code) => (WMO[code] ? WMO[code].mood : "cloud");
const labelOf = (code) => (WMO[code] ? WMO[code].label : "Unsettled");

// --- Sky gradients per mood / time-of-day ---------------------------------
function skyGradient(mood, isDay) {
  const skies = {
    clear: isDay
      ? "linear-gradient(180deg,#1D4E5C 0%,#2A6478 45%,#3E7F92 100%)"
      : "linear-gradient(180deg,#0F1E2B 0%,#1C2F3E 55%,#2D4455 100%)",
    cloud: isDay
      ? "linear-gradient(180deg,#334E5D 0%,#4A6B7B 55%,#6C8896 100%)"
      : "linear-gradient(180deg,#152833 0%,#213D4E 55%,#2F536E 100%)",
    rain: isDay
      ? "linear-gradient(180deg,#2A4557 0%,#456577 55%,#688291 100%)"
      : "linear-gradient(180deg,#0E1B2A 0%,#1D2D3B 55%,#2F485D 100%)",
    snow: isDay
      ? "linear-gradient(180deg,#4D6F82 0%,#7A98AE 55%,#B9C9D7 100%)"
      : "linear-gradient(180deg,#111F2A 0%,#233949 55%,#3E5869 100%)",
    fog: isDay
      ? "linear-gradient(180deg,#556F7C 0%,#7B90A0 55%,#A9B7BF 100%)"
      : "linear-gradient(180deg,#141D27 0%,#263640 55%,#3C4F5D 100%)",
    storm: isDay
      ? "linear-gradient(180deg,#283B4B 0%,#4A5D6D 55%,#78899A 100%)"
      : "linear-gradient(180deg,#0B121A 0%,#171F2B 55%,#263749 100%)",
  };
  return skies[mood] || skies.cloud;
}

// --- Hand-drafted weather glyphs (inline SVG, single ink color) ----------
function SkyGlyph({ mood, isDay, size = 88, stroke = "#F7F5F0" }) {
  const common = { fill: "none", stroke, strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };
  const S = size;
  if (mood === "clear" && isDay) {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        <circle cx="50" cy="52" r="20" {...common} />
        {[...Array(8)].map((_, i) => {
          const a = (i * Math.PI) / 4;
          const x1 = 50 + Math.cos(a) * 30, y1 = 52 + Math.sin(a) * 30;
          const x2 = 50 + Math.cos(a) * 38, y2 = 52 + Math.sin(a) * 38;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} {...common} />;
        })}
      </svg>
    );
  }
  if (mood === "clear" && !isDay) {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        <path d="M62 30a24 24 0 1 0 8 40 20 20 0 0 1-8-40z" {...common} />
        <circle cx="72" cy="26" r="1.4" fill={stroke} />
        <circle cx="80" cy="38" r="1" fill={stroke} />
        <circle cx="66" cy="20" r="1" fill={stroke} />
      </svg>
    );
  }
  if (mood === "cloud") {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        {!isDay && <circle cx="30" cy="38" r="12" {...common} opacity="0.6" />}
        {isDay && <circle cx="30" cy="36" r="13" {...common} opacity="0.7" />}
        <path d="M28 66h38a14 14 0 0 0 2-27.8A20 20 0 0 0 30 44a13 13 0 0 0-2 22z" {...common} />
      </svg>
    );
  }
  if (mood === "rain") {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        <path d="M26 54h38a14 14 0 0 0 2-27.8A20 20 0 0 0 28 32a13 13 0 0 0-2 22z" {...common} />
        <line x1="34" y1="68" x2="30" y2="80" {...common} />
        <line x1="50" y1="68" x2="46" y2="80" {...common} />
        <line x1="66" y1="68" x2="62" y2="80" {...common} />
      </svg>
    );
  }
  if (mood === "snow") {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        <path d="M26 50h38a14 14 0 0 0 2-27.8A20 20 0 0 0 28 28a13 13 0 0 0-2 22z" {...common} />
        {[[34, 74], [50, 78], [66, 74]].map(([x, y], i) => (
          <g key={i}>
            <line x1={x} y1={y - 6} x2={x} y2={y + 6} {...common} />
            <line x1={x - 6} y1={y} x2={x + 6} y2={y} {...common} />
            <line x1={x - 4} y1={y - 4} x2={x + 4} y2={y + 4} {...common} />
            <line x1={x - 4} y1={y + 4} x2={x + 4} y2={y - 4} {...common} />
          </g>
        ))}
      </svg>
    );
  }
  if (mood === "fog") {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        {[38, 50, 62, 74].map((y, i) => (
          <line key={i} x1={22 + (i % 2) * 6} y1={y} x2={78 - (i % 2) * 6} y2={y} {...common} />
        ))}
      </svg>
    );
  }
  if (mood === "storm") {
    return (
      <svg width={S} height={S} viewBox="0 0 100 100">
        <path d="M26 48h38a14 14 0 0 0 2-27.8A20 20 0 0 0 28 26a13 13 0 0 0-2 22z" {...common} />
        <path d="M54 58l-12 18h10l-8 16 20-22h-10l8-12z" fill={stroke} stroke="none" />
      </svg>
    );
  }
  return null;
}

// --- Small line-chart for the hourly temperature strip --------------------
function TempPath({ values, width, height, stroke }) {
  if (!values.length) return null;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max - min || 1;
  const step = width / (values.length - 1 || 1);
  const pts = values.map((v, i) => {
    const x = i * step;
    const y = height - ((v - min) / range) * (height - 12) - 6;
    return [x, y];
  });
  const d = pts.map(([x, y], i) => (i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`)).join(" ");
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.85" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill={stroke} />
      ))}
    </svg>
  );
}

/* =========================================================
   WEATHER BACKGROUND EFFECTS
   The component below renders the animated elements, and
   WEATHER_CSS (injected once via <style>) draws and animates
   them. Everything is pointer-events:none and sits behind
   the content.
========================================================= */

// Deterministic pseudo-random number (0..1) so each particle is different
// but stays stable between re-renders.
const rand = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const WEATHER_CSS = `
.weather-effects {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
  animation: fxFadeIn 1.2s ease both;
}
@keyframes fxFadeIn { from { opacity: 0; } to { opacity: 1; } }

/* ---------- Drifting clouds (cloud / rain / storm / snow / fog) ---------- */
.fx-cloud {
  position: absolute;
  left: 0;
  width: 46vw;
  min-width: 260px;
  max-width: 620px;
  height: 120px;
  border-radius: 50%;
  filter: blur(26px);
  background: var(--cloud-color);
  animation: cloudDrift var(--dur) linear var(--delay) infinite;
  will-change: transform;
}
@keyframes cloudDrift {
  from { transform: translateX(-100%) scale(var(--scale)); }
  to   { transform: translateX(105vw) scale(var(--scale)); }
}
.weather-effects-cloud { --cloud-color: rgba(255,255,255,0.20); }
.weather-effects-cloud.weather-effects-night { --cloud-color: rgba(190,210,230,0.12); }
.weather-effects-rain,
.weather-effects-storm { --cloud-color: rgba(18,30,42,0.42); }
.weather-effects-snow { --cloud-color: rgba(255,255,255,0.22); }
.weather-effects-snow.weather-effects-night { --cloud-color: rgba(190,210,230,0.12); }
.weather-effects-fog { --cloud-color: rgba(255,255,255,0.16); }

/* ---------- Rain + storm drops ---------- */
.weather-effects-rain .weather-particle,
.weather-effects-storm .weather-particle {
  position: absolute;
  top: -12vh;
  left: var(--x);
  width: 1.5px;
  height: var(--len);
  opacity: var(--op);
  background: linear-gradient(to bottom, rgba(214,236,255,0), rgba(214,236,255,0.85));
  transform: rotate(12deg);
  animation: rainFall var(--dur) linear var(--delay) infinite;
  will-change: transform;
}
@keyframes rainFall {
  from { transform: translate3d(0, -12vh, 0) rotate(12deg); }
  to   { transform: translate3d(-26vh, 118vh, 0) rotate(12deg); }
}

/* ---------- Storm lightning ---------- */
.lightning-flash {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 60% 20%, rgba(235,245,255,0.95), rgba(200,220,255,0.35) 55%, rgba(200,220,255,0) 80%);
  opacity: 0;
  animation: lightning 8s linear infinite;
}
@keyframes lightning {
  0%, 88%, 100% { opacity: 0; }
  89%  { opacity: 0.75; }
  90%  { opacity: 0.05; }
  91%  { opacity: 0.55; }
  93%  { opacity: 0; }
}

/* ---------- Snow ---------- */
.weather-effects-snow .weather-particle {
  position: absolute;
  top: -8vh;
  left: var(--x);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: rgba(255,255,255,0.92);
  opacity: var(--op);
  animation: snowFall var(--dur) linear var(--delay) infinite;
  will-change: transform;
}
@keyframes snowFall {
  0%   { transform: translate3d(0, -8vh, 0); }
  50%  { transform: translate3d(var(--sway), 50vh, 0); }
  100% { transform: translate3d(calc(var(--sway) * -1), 112vh, 0); }
}

/* ---------- Fog ---------- */
.fog-bank {
  position: absolute;
  left: -20%;
  width: 140%;
  height: 34%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255,255,255,0.34), rgba(255,255,255,0) 70%);
  filter: blur(28px);
  will-change: transform;
}
.fog-bank-one { top: 12%; animation: fogDrift 26s ease-in-out infinite alternate; }
.fog-bank-two { top: 52%; animation: fogDrift 34s ease-in-out -12s infinite alternate-reverse; }
@keyframes fogDrift {
  from { transform: translateX(-9%); }
  to   { transform: translateX(9%); }
}

/* ---------- Clear day: sun ---------- */
.sun-glow {
  position: absolute;
  top: -170px;
  right: -130px;
  width: 540px;
  height: 540px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255,228,140,0.80) 0%, rgba(255,204,104,0.38) 30%, rgba(255,204,104,0) 66%);
  animation: sunPulse 7s ease-in-out infinite;
}
.sun-glow::before {
  content: "";
  position: absolute;
  inset: -45%;
  border-radius: 50%;
  background: repeating-conic-gradient(from 0deg, rgba(255,236,170,0.20) 0deg 5deg, rgba(255,236,170,0) 5deg 18deg);
  -webkit-mask-image: radial-gradient(circle, #000 0%, transparent 62%);
  mask-image: radial-gradient(circle, #000 0%, transparent 62%);
  animation: sunSpin 90s linear infinite;
}
@keyframes sunPulse {
  0%, 100% { transform: scale(1);    opacity: 0.92; }
  50%      { transform: scale(1.07); opacity: 1; }
}
@keyframes sunSpin { to { transform: rotate(360deg); } }

/* ---------- Clear night: moon + stars ---------- */
.moon-glow {
  position: absolute;
  top: 40px;
  right: 9%;
  width: 260px;
  height: 260px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(226,238,255,0.55) 0%, rgba(190,214,255,0.20) 32%, rgba(190,214,255,0) 68%);
  animation: sunPulse 9s ease-in-out infinite;
}
.weather-effects-clear.weather-effects-night .weather-particle {
  position: absolute;
  top: var(--y);
  left: var(--x);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: #F2F7FF;
  animation: twinkle var(--dur) ease-in-out var(--delay) infinite;
}
@keyframes twinkle {
  0%, 100% { opacity: 0.15; transform: scale(0.8); }
  50%      { opacity: 1;    transform: scale(1.25); }
}

/* ---------- Respect reduced-motion preferences ---------- */
@media (prefers-reduced-motion: reduce) {
  .weather-effects *,
  .weather-effects { animation-duration: 0.001s !important; animation-iteration-count: 1 !important; }
  .weather-particle { display: none; }
}
`;

function WeatherEffects({ mood, isDay }) {
  // How many particles each kind of weather needs
  let particleCount = 0;
  if (mood === "rain") particleCount = 70;
  else if (mood === "storm") particleCount = 110;
  else if (mood === "snow") particleCount = 46;
  else if (mood === "clear" && !isDay) particleCount = 50; // stars

  const cloudCount = ["cloud", "rain", "storm", "snow"].includes(mood) ? 5 : mood === "fog" ? 2 : 0;

  const particles = Array.from({ length: particleCount }, (_, i) => {
    const r1 = rand(i + 1), r2 = rand(i + 101), r3 = rand(i + 201), r4 = rand(i + 301);
    let style = { "--x": `${(r1 * 120).toFixed(1)}%`, "--op": (0.35 + r4 * 0.55).toFixed(2) };

    if (mood === "rain" || mood === "storm") {
      const speed = mood === "storm" ? 0.55 + r2 * 0.35 : 0.85 + r2 * 0.6;
      style["--dur"] = `${speed.toFixed(2)}s`;
      style["--delay"] = `-${(r3 * speed).toFixed(2)}s`;
      style["--len"] = `${Math.round(14 + r2 * 22)}px`;
    } else if (mood === "snow") {
      const dur = 7 + r2 * 8;
      style["--x"] = `${(r1 * 100).toFixed(1)}%`;
      style["--dur"] = `${dur.toFixed(1)}s`;
      style["--delay"] = `-${(r3 * dur).toFixed(1)}s`;
      style["--size"] = `${(2 + r4 * 4).toFixed(1)}px`;
      style["--sway"] = `${Math.round(-40 + r2 * 80)}px`;
    } else {
      // stars
      style["--x"] = `${(r1 * 100).toFixed(1)}%`;
      style["--y"] = `${(r2 * 65).toFixed(1)}%`;
      style["--size"] = `${(1 + r4 * 2).toFixed(1)}px`;
      style["--dur"] = `${(2.5 + r3 * 4).toFixed(1)}s`;
      style["--delay"] = `-${(r3 * 5).toFixed(1)}s`;
    }
    return <span key={i} className="weather-particle" style={style} />;
  });

  const clouds = Array.from({ length: cloudCount }, (_, i) => {
    const dur = 70 + rand(i + 501) * 60;
    return (
      <div
        key={i}
        className="fx-cloud"
        style={{
          top: `${(2 + rand(i + 601) * 40).toFixed(1)}%`,
          "--scale": (0.8 + rand(i + 701) * 0.9).toFixed(2),
          "--dur": `${dur.toFixed(0)}s`,
          "--delay": `-${(rand(i + 801) * dur).toFixed(0)}s`,
        }}
      />
    );
  });

  return (
    <div
      key={`${mood}-${isDay ? "day" : "night"}`}
      className={`weather-effects weather-effects-${mood} ${isDay ? "weather-effects-day" : "weather-effects-night"}`}
      aria-hidden="true"
    >
      {mood === "clear" && (isDay ? <div className="sun-glow" /> : <div className="moon-glow" />)}
      {clouds}
      {mood === "fog" && (
        <>
          <div className="fog-bank fog-bank-one" />
          <div className="fog-bank fog-bank-two" />
        </>
      )}
      {mood === "storm" && <div className="lightning-flash" />}
      {particles}
    </div>
  );
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function WeatherApp() {
  useFonts();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [place, setPlace] = useState(null); // {name, admin1, country, lat, lon}
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | error | ready
  const [errorMsg, setErrorMsg] = useState("");
  const [unit, setUnit] = useState("c"); // c | f
  const [locationStatus, setLocationStatus] = useState("idle"); // idle | locating | ready | denied
  const debounceRef = useRef(null);
  const locationRequestRef = useRef(0);

  const requestCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setLocationStatus("denied");
      return;
    }

    const requestId = ++locationRequestRef.current;
    setLocationStatus("locating");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const currentPlace = {
          name: "Current location",
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        try {
          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`
          );
          if (response.ok) {
            const location = await response.json();
            currentPlace.name = location.locality || location.city || location.localityInfo?.administrative?.[0]?.name || currentPlace.name;
            currentPlace.admin1 = location.principalSubdivision;
            currentPlace.country = location.countryName;
          }
        } catch (e) {
          // Weather still works when reverse geocoding is unavailable.
        }
        if (requestId !== locationRequestRef.current) return;
        setPlace(currentPlace);
        setLocationStatus("ready");
      },
      () => {
        if (requestId === locationRequestRef.current) setLocationStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, []);

  // Start with a useful forecast while the browser asks for location access.
  useEffect(() => {
    setPlace({ name: "London", admin1: "England", country: "United Kingdom", latitude: 51.5074, longitude: -0.1278 });
    requestCurrentLocation();
  }, [requestCurrentLocation]);

  // Geocode search-as-you-type
  useEffect(() => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`
        );
        const json = await res.json();
        setSuggestions(json.results || []);
        setShowSuggest(true);
      } catch (e) {
        setSuggestions([]);
      }
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const loadWeather = useCallback(async (p) => {
    if (!p) return;
    setStatus("loading");
    setErrorMsg("");
    try {
      const params = new URLSearchParams({
        latitude: p.latitude,
        longitude: p.longitude,
        current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day",
        hourly: "temperature_2m,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "7",
      });
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!res.ok) throw new Error("Forecast service unavailable.");
      const json = await res.json();
      setData(json);
      setStatus("ready");
    } catch (e) {
      setStatus("error");
      setErrorMsg(e.message || "Couldn't fetch weather.");
    }
  }, []);

  useEffect(() => {
    if (place) loadWeather(place);
  }, [place, loadWeather]);

  const chooseSuggestion = (s) => {
    // A searched city takes priority over a location request already in flight.
    locationRequestRef.current += 1;
    setPlace(s);
    setQuery("");
    setSuggestions([]);
    setShowSuggest(false);
  };

  const c2f = (c) => (c * 9) / 5 + 32;
  const fmtTemp = (c) => (c == null ? "—" : Math.round(unit === "c" ? c : c2f(c)) + "°");

  const mood = data ? moodOf(data.current?.weather_code) : "clear";
  const isDay = data ? !!data.current?.is_day : true;
  const bg = skyGradient(mood, isDay);
  const ink = "#EAF7FF";
  const inkSoft = "rgba(234, 247, 255, 0.7)";
  const hairline = "rgba(234, 247, 255, 0.18)";

  // Build next-12-hours slice aligned to "now"
  let hourly = [];
  if (data?.hourly?.time) {
    const nowISO = data.current?.time;
    let startIdx = data.hourly.time.findIndex((t) => t === nowISO);
    if (startIdx < 0) startIdx = 0;
    hourly = data.hourly.time.slice(startIdx, startIdx + 12).map((t, i) => ({
      time: t,
      temp: data.hourly.temperature_2m[startIdx + i],
      code: data.hourly.weather_code[startIdx + i],
    }));
  }

  const daily = data?.daily?.time
    ? data.daily.time.map((t, i) => ({
        date: t,
        max: data.daily.temperature_2m_max[i],
        min: data.daily.temperature_2m_min[i],
        code: data.daily.weather_code[i],
        pop: data.daily.precipitation_probability_max?.[i],
      }))
    : [];

  return (
    <div
      style={{
        fontFamily: "'Space Grotesk', sans-serif",
        background: bg,
        minHeight: "100vh",
        width: "100%",
        color: ink,
        transition: "background 900ms ease",
        display: "flex",
        justifyContent: "center",
        padding: "0",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Injects the CSS that draws and animates the weather effects */}
      <style>{WEATHER_CSS}</style>

      {/* Animated background that follows the current weather of the searched city */}
      <WeatherEffects mood={mood} isDay={isDay} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 760, padding: "40px 28px 64px" }}>
        {/* Masthead */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            borderBottom: `1px solid ${hairline}`,
            paddingBottom: 14,
            marginBottom: 34,
          }}
        >
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 20, letterSpacing: "0.01em" }}>
            Sky Almanac
          </div>
          <button
            onClick={() => setUnit((u) => (u === "c" ? "f" : "c"))}
            style={{
              background: "none",
              border: `1px solid ${hairline}`,
              borderRadius: 20,
              padding: "5px 14px",
              color: ink,
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 13,
              cursor: "pointer",
            }}
            aria-label="Toggle temperature unit"
          >
            °C / °F — {unit === "c" ? "C" : "F"}
          </button>
          <button
            onClick={requestCurrentLocation}
            disabled={locationStatus === "locating"}
            style={{
              background: "none",
              border: `1px solid ${hairline}`,
              borderRadius: 20,
              padding: "5px 14px",
              color: ink,
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 13,
              cursor: locationStatus === "locating" ? "wait" : "pointer",
              opacity: locationStatus === "locating" ? 0.65 : 1,
            }}
            aria-label="Use my current location"
          >
            {locationStatus === "locating" ? "Locating…" : "Use my location"}
          </button>
        </div>

        {locationStatus === "denied" && (
          <div style={{ fontSize: 12.5, color: inkSoft, marginTop: -22, marginBottom: 22 }}>
            Location access is unavailable. Showing London; allow location access to track your local weather.
          </div>
        )}

        {/* Search */}
        <div style={{ position: "relative", marginBottom: 44 }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => suggestions.length && setShowSuggest(true)}
            placeholder="Search a city — try “Madurai” or “Kyoto”"
            style={{
              width: "100%",
              background: "transparent",
              border: "none",
              borderBottom: `1px solid ${hairline}`,
              padding: "10px 2px",
              fontSize: 17,
              fontFamily: "'Space Grotesk', sans-serif",
              color: ink,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
          {showSuggest && suggestions.length > 0 && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 4px)",
                left: 0,
                right: 0,
                background: ink === "#16213E" ? "#F7F5F0" : "#16213E",
                color: ink === "#16213E" ? "#16213E" : "#F7F5F0",
                border: `1px solid ${hairline}`,
                borderRadius: 8,
                overflow: "hidden",
                zIndex: 10,
                boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
              }}
            >
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  onClick={() => chooseSuggestion(s)}
                  style={{
                    padding: "10px 14px",
                    cursor: "pointer",
                    fontSize: 14,
                    borderBottom: i < suggestions.length - 1 ? "1px solid rgba(128,128,128,0.15)" : "none",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(128,128,128,0.12)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {s.name}
                  <span style={{ opacity: 0.6 }}>
                    {s.admin1 ? `, ${s.admin1}` : ""}, {s.country}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {status === "loading" && (
          <div style={{ fontSize: 15, color: inkSoft, padding: "40px 0" }}>Reading the sky…</div>
        )}

        {status === "error" && (
          <div style={{ fontSize: 15, padding: "40px 0" }}>
            Couldn't reach the forecast. {errorMsg} Try searching again.
          </div>
        )}

        {status === "ready" && data && (
          <>
            {/* Current conditions hero */}
            <div style={{ display: "flex", alignItems: "flex-start", gap: 28, marginBottom: 46, flexWrap: "wrap" }}>
              <SkyGlyph mood={mood} isDay={isDay} size={96} stroke={ink} />
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 14, color: inkSoft, marginBottom: 2 }}>
                  {place?.name}
                  {place?.admin1 ? `, ${place.admin1}` : ""}
                  {place?.country ? ` · ${place.country}` : ""}
                </div>
                <div
                  style={{
                    fontFamily: "'Fraunces', serif",
                    fontWeight: 500,
                    fontSize: "clamp(64px, 12vw, 108px)",
                    lineHeight: 1,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {fmtTemp(data.current.temperature_2m)}
                </div>
                <div style={{ fontSize: 16, marginTop: 6 }}>{labelOf(data.current.weather_code)}</div>
                <div style={{ fontSize: 13.5, color: inkSoft, marginTop: 10, display: "flex", gap: 18, flexWrap: "wrap" }}>
                  <span>Feels like {fmtTemp(data.current.apparent_temperature)}</span>
                  <span>Humidity {Math.round(data.current.relative_humidity_2m)}%</span>
                  <span>Wind {Math.round(data.current.wind_speed_10m)} km/h</span>
                </div>
              </div>
            </div>

            {/* Hourly strip */}
            <div style={{ marginBottom: 46 }}>
              <div style={{ fontSize: 13, color: inkSoft, marginBottom: 14, fontStyle: "italic", fontFamily: "'Fraunces', serif" }}>
                Next twelve hours
              </div>
              <div style={{ display: "flex", overflowX: "auto", gap: 22, paddingBottom: 6 }}>
                {hourly.map((h, i) => (
                  <div key={i} style={{ minWidth: 46, textAlign: "center", flexShrink: 0 }}>
                    <div style={{ fontSize: 12, color: inkSoft, marginBottom: 8 }}>
                      {i === 0 ? "Now" : new Date(h.time).toLocaleTimeString([], { hour: "numeric" })}
                    </div>
                    <div style={{ fontSize: 14, marginBottom: 6 }}>{fmtTemp(h.temp)}</div>
                    <SkyGlyph mood={moodOf(h.code)} isDay={isDay} size={26} stroke={ink} />
                  </div>
                ))}
              </div>
              {hourly.length > 1 && (
                <div style={{ marginTop: 10, opacity: 0.85 }}>
                  <TempPath
                    values={hourly.map((h) => h.temp)}
                    width={Math.max(hourly.length * 46 + hourly.length * 22, 300)}
                    height={40}
                    stroke={ink}
                  />
                </div>
              )}
            </div>

            {/* Seven-day ledger */}
            <div>
              <div style={{ fontSize: 13, color: inkSoft, marginBottom: 4, fontStyle: "italic", fontFamily: "'Fraunces', serif" }}>
                Seven-day record
              </div>
              <div>
                {daily.map((d, i) => {
                  const dt = new Date(d.date + "T00:00:00");
                  const dayLabel = i === 0 ? "Today" : DAY_NAMES[dt.getDay()];
                  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                        padding: "14px 0",
                        borderBottom: i < daily.length - 1 ? `1px solid ${hairline}` : "none",
                      }}
                    >
                      <div style={{ width: 64, fontSize: 14 }}>{dayLabel}</div>
                      <SkyGlyph mood={moodOf(d.code)} isDay={true} size={30} stroke={ink} />
                      <div style={{ flex: 1, fontSize: 13.5, color: inkSoft }}>{labelOf(d.code)}</div>
                      {d.pop != null && (
                        <div style={{ fontSize: 12.5, color: inkSoft, width: 44, textAlign: "right" }}>
                          {d.pop}%
                        </div>
                      )}
                      <div style={{ width: 96, textAlign: "right", fontSize: 14 }}>
                        <span>{fmtTemp(d.max)}</span>
                        <span style={{ color: inkSoft, marginLeft: 8 }}>{fmtTemp(d.min)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: 46, fontSize: 11.5, color: inkSoft }}>
              Data from Open‑Meteo. Local time {new Date(data.current.time).toLocaleString()}.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ================================================
//  PUT YOUR API KEY HERE (OpenWeatherMap)
// ================================================
const API_KEY = "";
// ================================================

const BASE = "https://api.openweathermap.org/data/2.5";
const POPULAR = ["Mumbai", "Delhi", "Kolkata", "Bengaluru", "Chennai", "Hyderabad"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

let city = "Kolkata";
let forecast = null;
let chartMode = "today";

const $ = (id) => document.getElementById(id);
const round = (n) => Math.round(n);

const ICONS = {
  Clear: "☀️", Clouds: "☁️", Rain: "🌧️", Drizzle: "🌦️",
  Thunderstorm: "⛈️", Snow: "❄️", Mist: "🌫️", Haze: "🌫️",
  Smoke: "🌫️", Fog: "🌫️", Dust: "🌫️",
};
const icon = (main) => ICONS[main] || "🌤️";

// ---------- API ----------
async function api(path, q) {
  if (!API_KEY) throw new Error("Add your API key at the top of script.js");
  const url = `${BASE}/${path}?q=${encodeURIComponent(q)},IN&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status === 404 ? `Couldn't find "${q}" in India` : "Weather request failed");
  return res.json();
}

function setStatus(msg = "") { $("status").textContent = msg; }

// ---------- Load a city ----------
async function loadCity(name) {
  try {
    setStatus("");
    const [now, fc] = await Promise.all([api("weather", name), api("forecast", name)]);
    city = now.name;
    forecast = fc;
    renderNow(now);
    renderDays(fc);
    renderChart();
  } catch (err) {
    setStatus(err.message);
  }
}

// ---------- Render: current weather ----------
function renderNow(d) {
  $("cityName").textContent = `⌖ ${d.name}, India`;
  $("nowIcon").textContent = icon(d.weather[0].main);
  $("nowTemp").textContent = `${round(d.main.temp)}°`;
  $("nowDesc").textContent = d.weather[0].description;
  $("nowHL").textContent = `H: ${round(d.main.temp_max)}°   L: ${round(d.main.temp_min)}°`;

  $("dFeels").textContent = `${round(d.main.feels_like)}°`;
  $("dHumidity").textContent = `${d.main.humidity}%`;
  $("dWind").textContent = `${round(d.wind.speed * 3.6)} km/h`;
  $("dClouds").textContent = `${d.clouds.all}%`;
  $("dVis").textContent = `${(d.visibility / 1000).toFixed(0)} km`;
  $("dPressure").textContent = `${d.main.pressure} hPa`;
}

// ---------- Helpers: group 3-hour forecast into days (city local time) ----------
function localDate(dt, tz) { return new Date((dt + tz) * 1000); }

function groupByDay(fc) {
  const tz = fc.city.timezone;
  const map = {};
  fc.list.forEach((item) => {
    const d = localDate(item.dt, tz);
    const key = d.toISOString().slice(0, 10);
    (map[key] ||= { date: d, items: [] }).items.push(item);
  });
  return Object.values(map);
}

// ---------- Render: daily cards ----------
function renderDays(fc) {
  const days = groupByDay(fc).slice(0, 5);
  $("days").innerHTML = days.map((day, i) => {
    const temps = day.items.map((x) => x.main.temp);
    const mid = day.items[Math.floor(day.items.length / 2)].weather[0];
    return `
      <div class="day ${i === 0 ? "active" : ""}">
        <span class="d-name">${i === 0 ? "Today" : DAYS[day.date.getUTCDay()]}</span>
        <span class="d-icon">${icon(mid.main)}</span>
        <span class="d-cond">${mid.description}</span>
        <span class="d-temp">${round(Math.max(...temps))}° <small>${round(Math.min(...temps))}°</small></span>
      </div>`;
  }).join("");
}

// ---------- Render: temperature chart (plain SVG) ----------
function renderChart() {
  if (!forecast) return;
  const tz = forecast.city.timezone;
  let points;

  if (chartMode === "today") {
    points = forecast.list.slice(0, 8).map((x) => {
      const h = localDate(x.dt, tz).getUTCHours();
      const label = `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
      return { label, value: x.main.temp };
    });
  } else {
    points = groupByDay(forecast).slice(0, 5).map((day) => ({
      label: DAYS[day.date.getUTCDay()],
      value: day.items.reduce((s, x) => s + x.main.temp, 0) / day.items.length,
    }));
  }

  const W = 600, H = 220, padX = 30, padTop = 20, padBottom = 30;
  const vals = points.map((p) => p.value);
  const min = Math.min(...vals) - 2, max = Math.max(...vals) + 2;
  const x = (i) => padX + (i * (W - padX * 2)) / (points.length - 1);
  const y = (v) => padTop + ((max - v) / (max - min)) * (H - padTop - padBottom);

  // smooth line through the points
  let d = `M ${x(0)} ${y(points[0].value)}`;
  for (let i = 1; i < points.length; i++) {
    const cx = (x(i - 1) + x(i)) / 2;
    d += ` C ${cx} ${y(points[i - 1].value)}, ${cx} ${y(points[i].value)}, ${x(i)} ${y(points[i].value)}`;
  }
  const area = `${d} L ${x(points.length - 1)} ${H - padBottom} L ${x(0)} ${H - padBottom} Z`;

  $("chart").innerHTML = `
    <defs>
      <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e8a84c" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#e8a84c" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    <path d="${area}" fill="url(#fill)"/>
    <path d="${d}" fill="none" stroke="#e8a84c" stroke-width="2"/>
    ${points.map((p, i) => `
      <circle cx="${x(i)}" cy="${y(p.value)}" r="3.5" fill="#fff"/>
      <text x="${x(i)}" y="${y(p.value) - 10}" text-anchor="middle">${round(p.value)}°</text>
      <text x="${x(i)}" y="${H - 8}" text-anchor="middle">${p.label}</text>`).join("")}`;
}

// ---------- Popular Indian cities ----------
async function loadPopular() {
  const results = await Promise.allSettled(POPULAR.map((c) => api("weather", c)));
  $("popular").innerHTML = results.map((r, i) => {
    const temp = r.status === "fulfilled" ? `${round(r.value.main.temp)}°` : "--°";
    const ic = r.status === "fulfilled" ? icon(r.value.weather[0].main) : "☁️";
    return `
      <button class="loc" data-city="${POPULAR[i]}">
        <div class="dot">${ic}</div>
        <div><b>${POPULAR[i]}</b><span>${temp}</span></div>
      </button>`;
  }).join("");
}

// ---------- Events ----------
$("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("searchInput").value.trim();
  if (q) loadCity(q);
});

$("popular").addEventListener("click", (e) => {
  const btn = e.target.closest(".loc");
  if (btn) loadCity(btn.dataset.city);
});

document.querySelectorAll(".tab").forEach((tab) =>
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    chartMode = tab.dataset.mode;
    renderChart();
  })
);

// ---------- Start ----------
loadCity(city);
loadPopular().catch(() => {});
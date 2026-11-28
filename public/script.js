/* ============================================================
   SKYVIEW WEATHER DASHBOARD
   Frontend: HTML + CSS + JavaScript
   Backend: Node.js + Express
   Weather API: OpenWeatherMap

   API KEY IS STORED IN SERVER .env
   NEVER PUT YOUR API KEY IN THIS FILE.
============================================================ */

"use strict";

/* ============================================================
1. CONFIGURATION
============================================================ */

const DEFAULT_CITY = "Kolkata";

const API = {
    weather: "/api/weather",
    forecast: "/api/forecast"
};

const POPULAR_CITIES = [
    "Kanpur",
    "Mumbai",
    "Delhi",
    "Kolkata",
    "Bengaluru",
    "Chennai",
    "Hyderabad"
];

const ICONS = {
    Clear: "☀️",
    Clouds: "☁️",
    Rain: "🌧️",
    Drizzle: "🌦️",
    Thunderstorm: "⛈️",
    Snow: "❄️",
    Mist: "🌫️",
    Smoke: "🌫️",
    Haze: "🌫️",
    Dust: "🌫️",
    Fog: "🌫️"
};


/* ============================================================
2. APPLICATION STATE
============================================================ */

let currentWeather = null;
let forecastData = null;
let popularWeather = [];

let temperatureUnit = "C";

let requestController = null;
let searchRequestId = 0;


/* ============================================================
3. DOM HELPERS
============================================================ */

const $ = (id) => document.getElementById(id);

function setText(id, value) {
    const element = $(id);
    if (element) {
        element.textContent = value;
    }
}

function setAllText(id, value) {
    document.querySelectorAll(`[id="${id}"]`).forEach(element => {
        element.textContent = value;
    });
}

function showStatus(message, error = false) {
    const element = $("status");
    if (!element) return;

    element.textContent = message;
    element.style.color = error ? "#ff8c8c" : "#b7d8e9";
}

function getIcon(condition) {
    return ICONS[condition] || "🌤️";
}


/* ============================================================
4. TEMPERATURE AND WEATHER HELPERS
============================================================ */

function convertTemperature(celsius) {
    if (temperatureUnit === "F") {
        return (celsius * 9 / 5) + 32;
    }
    return celsius;
}

function formatTemperature(value) {
    if (value === undefined || value === null) {
        return "--°";
    }
    return `${Math.round(convertTemperature(value))}°`;
}

function formatWind(speed) {
    if (speed === undefined || speed === null) {
        return "--";
    }
    if (temperatureUnit === "F") {
        return `${(speed * 2.237).toFixed(1)} mph`;
    }
    return `${(speed * 3.6).toFixed(1)} km/h`;
}

function formatVisibility(meters) {
    if (meters === undefined || meters === null) {
        return "--";
    }
    return temperatureUnit === "F"
        ? `${(meters / 1609.34).toFixed(1)} mi`
        : `${(meters / 1000).toFixed(1)} km`;
}

function formatTime(timestamp, timezone) {
    const date = new Date((timestamp + timezone) * 1000);
    const hours = date.getUTCHours();
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");
    const suffix = hours >= 12 ? "PM" : "AM";

    return `${hours % 12 || 12}:${minutes} ${suffix}`;
}

function getLocalDate(timestamp, timezone) {
    return new Date((timestamp + timezone) * 1000);
}


/* ============================================================
5. BACKEND API CONNECTION
============================================================ */

async function fetchWeather(endpoint, location, signal = null) {
    const params = new URLSearchParams();

    if (typeof location === "string") {
        params.set("q", location);
    } else if (location.id) {
        params.set("id", location.id);
    } else if (
        Number.isFinite(location.lat) &&
        Number.isFinite(location.lon)
    ) {
        params.set("lat", location.lat);
        params.set("lon", location.lon);
    } else {
        throw new Error("Invalid city or location.");
    }

    const response = await fetch(
        `${endpoint}?${params.toString()}`,
        {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store",
            signal
        }
    );

    let data;
    try {
        data = await response.json();
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(
            data.message || `Weather API error (${response.status})`
        );
    }

    return data;
}


/* ============================================================
6. LOAD CITY WEATHER
============================================================ */

async function loadCity(location) {
    const requestId = ++searchRequestId;

    if (requestController) {
        requestController.abort();
    }

    requestController = new AbortController();
    const { signal } = requestController;

    showStatus("Fetching weather information...");

    try {
        const [weather, forecast] = await Promise.all([
            fetchWeather(API.weather, location, signal),
            fetchWeather(API.forecast, location, signal)
        ]);

        if (requestId !== searchRequestId) {
            return;
        }

        currentWeather = weather;
        forecastData = forecast;

        renderDashboard();

        showStatus(`Weather updated for ${weather.name}.`);
    } catch (error) {
        if (error.name === "AbortError" || requestId !== searchRequestId) {
            return;
        }

        console.error("Weather loading error:", error);
        showStatus(error.message || "Unable to load weather.", true);
    }
}


/* ============================================================
7. CURRENT WEATHER
============================================================ */

function renderCurrentWeather() {
    if (!currentWeather) return;

    const weather = currentWeather;
    const details = weather.main;
    const condition = weather.weather?.[0];

    setText("cityLabel", weather.name);
    setText("nowTemp", formatTemperature(details.temp));
    setText("nowDesc", condition?.description || "Unknown");
    setText("nowIcon", getIcon(condition?.main));

    setText(
        "nowHL",
        `H: ${formatTemperature(details.temp_max)}  L: ${formatTemperature(details.temp_min)}`
    );

    setAllText("dFeels", formatTemperature(details.feels_like));
    setAllText("dWind", formatWind(weather.wind?.speed));
    setAllText("dHumidity", `${details.humidity}%`);
    setAllText("dPressure", `${details.pressure} hPa`);
    setAllText("dClouds", `${weather.clouds?.all ?? 0}%`);
    setAllText("dVis", formatVisibility(weather.visibility));

    updateCityClock();
}


/* ============================================================
8. CITY LOCAL CLOCK
============================================================ */

function updateCityClock() {
    if (!currentWeather) return;

    const timezone = currentWeather.timezone;
    const local = getLocalDate(Date.now() / 1000, timezone);

    const dayName = local.toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC"
    });

    const hours = local.getUTCHours();
    const minutes = String(local.getUTCMinutes()).padStart(2, "0");
    const time = `${hours % 12 || 12}:${minutes} ${hours >= 12 ? "PM" : "AM"}`;

    setText("currentDay", dayName);
    setText("currentTime", time);
}


/* ============================================================
9. GROUP FORECAST BY DAY
============================================================ */

function groupForecastByDay() {
    if (!forecastData?.list) return [];

    const timezone = forecastData.city.timezone;
    const groups = {};

    forecastData.list.forEach(item => {
        const date = getLocalDate(item.dt, timezone);
        const key = date.toISOString().slice(0, 10);

        if (!groups[key]) {
            groups[key] = {
                date,
                items: []
            };
        }

        groups[key].items.push(item);
    });

    return Object.values(groups);
}


/* ============================================================
10. FIVE-DAY FORECAST CARDS
============================================================ */

function renderForecast() {
    const container = $("days");
    if (!container || !forecastData) return;

    const days = groupForecastByDay().slice(0, 5);

    if (!days.length) {
        container.innerHTML = "<p>Forecast data unavailable.</p>";
        return;
    }

    container.innerHTML = days.map((day, index) => {
        const temperatures = day.items.map(item => item.main.temp);
        const high = Math.max(...temperatures);
        const low = Math.min(...temperatures);
        const middle = day.items[Math.floor(day.items.length / 2)];

        const dateName = index === 0
            ? "Today"
            : day.date.toLocaleDateString("en-US", {
                weekday: "short",
                timeZone: "UTC"
            });

        return `
            <article class="day ${index === 0 ? "active" : ""}">
                <span class="d-name">${dateName}</span>
                <span class="d-icon">${getIcon(middle.weather[0].main)}</span>
                <span class="d-cond">${middle.weather[0].description}</span>
                <span class="d-temp">
                    ${formatTemperature(high)}
                    <small>${formatTemperature(low)}</small>
                </span>
            </article>
        `;
    }).join("");
}


/* ============================================================
11. WEATHER OVERVIEW
============================================================ */

function renderOverview() {
    if (!currentWeather) return;

    const weather = currentWeather;

    setAllText("dHumidity", `${weather.main.humidity}%`);
    setAllText("dWind", formatWind(weather.wind?.speed));
    setAllText("dVis", formatVisibility(weather.visibility));
    setAllText("dClouds", `${weather.clouds?.all ?? 0}%`);
}


/* ============================================================
12. CITY MAP
============================================================ */

function renderCityMap() {
    if (!currentWeather?.coord) return;

    const latitude = currentWeather.coord.lat;
    const longitude = currentWeather.coord.lon;

    const deltaLat = 0.10;
    const deltaLon = 0.15;

    const bbox = [
        longitude - deltaLon,
        latitude - deltaLat,
        longitude + deltaLon,
        latitude + deltaLat
    ].join(",");

    const map = $("cityMap");
    const openMap = $("openMap");

    if (map) {
        map.src =
            "https://www.openstreetmap.org/export/embed.html" +
            `?bbox=${bbox}` +
            "&layer=mapnik" +
            `&marker=${latitude}%2C${longitude}`;
    }

    if (openMap) {
        openMap.href =
            `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=12/${latitude}/${longitude}`;
    }

    setText("mapCity", currentWeather.name);
}


/* ============================================================
13. RAIN PROBABILITY CHART
============================================================ */

function renderRainChart() {
    const svg = $("rainChart");
    if (!svg || !forecastData?.list) return;

    const points = forecastData.list.slice(0, 8);
    if (!points.length) return;

    const W = 320;
    const H = 190;
    const left = 38;
    const right = 12;
    const top = 15;
    const bottom = 28;

    const chartWidth = W - left - right;
    const chartHeight = H - top - bottom;

    const x = index =>
        left + index * chartWidth / Math.max(points.length - 1, 1);

    const getProbability = item => Math.round((item.pop || 0) * 100);
    const y = value => top + (1 - value / 100) * chartHeight;

    const values = points.map(getProbability);
    let line = `M ${x(0)} ${y(values[0])}`;

    for (let i = 1; i < points.length; i++) {
        const mid = (x(i - 1) + x(i)) / 2;
        line +=
            ` C ${mid} ${y(values[i - 1])},` +
            ` ${mid} ${y(values[i])},` +
            ` ${x(i)} ${y(values[i])}`;
    }

    const timezone = forecastData.city.timezone;
    const labels = points.map(item => {
        const date = getLocalDate(item.dt, timezone);
        return `${date.getUTCHours() % 12 || 12}${date.getUTCHours() >= 12 ? "PM" : "AM"}`;
    });

    svg.innerHTML = `
        <defs>
            <linearGradient id="rainFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#77c5ec" stop-opacity=".3"/>
                <stop offset="100%" stop-color="#77c5ec" stop-opacity="0"/>
            </linearGradient>
        </defs>

        ${[0, 50, 100].map(value => `
            <line
                x1="${left}"
                y1="${y(value)}"
                x2="${W - right}"
                y2="${y(value)}"
                stroke="rgba(255,255,255,.12)"
                stroke-dasharray="3 4"
            />
            <text x="2" y="${y(value) + 4}">${value}%</text>
        `).join("")}

        <path
            d="${line} L ${x(points.length - 1)} ${H - bottom} L ${x(0)} ${H - bottom} Z"
            fill="url(#rainFill)"
        />

        <path
            d="${line}"
            fill="none"
            stroke="#77c5ec"
            stroke-width="2"
        />

        ${points.map((item, index) => `
            <line
                x1="${x(index)}"
                y1="${y(values[index])}"
                x2="${x(index)}"
                y2="${H - bottom}"
                stroke="#b7d8e9"
                stroke-width="2"
                opacity=".7"
            />
            <circle
                cx="${x(index)}"
                cy="${y(values[index])}"
                r="3"
                fill="#ffffff"
            />
            <text x="${x(index)}" y="${H - 7}" text-anchor="middle">
                ${labels[index]}
            </text>
        `).join("")}
    `;
}


/* ============================================================
14. POPULAR CITY WEATHER
============================================================ */

async function loadPopularCities() {
    const container = $("popular");
    if (!container) return;

    container.innerHTML =
        `<p class="loading-card">Loading city weather...</p>`;

    const results = await Promise.allSettled(
        POPULAR_CITIES.map(city => fetchWeather(API.weather, city))
    );

    popularWeather = results.map(result =>
        result.status === "fulfilled" ? result.value : null
    );

    renderPopularCities();
}

function renderPopularCities() {
    const container = $("popular");
    if (!container) return;

    container.innerHTML = POPULAR_CITIES.map((city, index) => {
        const weather = popularWeather[index];

        return `
            <button class="loc" type="button" data-city="${city}">
                <div>
                    <b>${city}</b>
                    <span>
                        ${weather ? weather.weather[0].description : "Weather unavailable"}
                    </span>
                </div>
                <div class="dot">
                    ${weather ? getIcon(weather.weather[0].main) : "☁️"}
                </div>
                <strong>
                    ${weather ? formatTemperature(weather.main.temp) : "--°"}
                </strong>
            </button>
        `;
    }).join("");
}


/* ============================================================
15. TEMPERATURE UNIT TOGGLE
============================================================ */

function toggleTemperatureUnit() {
    temperatureUnit = temperatureUnit === "C" ? "F" : "C";
    renderDashboard();
    showStatus(`Temperature unit changed to °${temperatureUnit}.`);
}

/* ============================================================
16. GEOLOCATION (AUTO-PROMPT & DEVICE LOCATION)
============================================================ */

async function loadMyLocation(fallbackToDefault = false) {
    if (!navigator.geolocation) {
        showStatus("Geolocation is not supported by this browser.", true);
        if (fallbackToDefault) loadCity(DEFAULT_CITY);
        return;
    }

    // Check if the user previously blocked location in browser settings
    if (navigator.permissions && navigator.permissions.query) {
        try {
            const permission = await navigator.permissions.query({ name: "geolocation" });
            if (permission.state === "denied") {
                showStatus("Location is blocked in your browser settings. Showing default city.", true);
                if (fallbackToDefault && !currentWeather) loadCity(DEFAULT_CITY);
                return;
            }
        } catch {
            // Ignore if browser doesn't support permissions query for geolocation
        }
    }

    showStatus("Requesting location permission...");

    const handleSuccess = (position) => {
        const { latitude, longitude } = position.coords;
        loadCity({
            lat: latitude,
            lon: longitude
        });
    };

    const handleError = (error) => {
        let message = "Unable to detect your location.";

        if (error.code === 1) {
            message = "Location permission denied. Showing default city.";
        } else if (error.code === 2) {
            message = "Location unavailable. Check device location settings.";
        } else if (error.code === 3) {
            message = "Location request timed out. Showing default city.";
        }

        showStatus(message, true);

        if (fallbackToDefault && !currentWeather) {
            loadCity(DEFAULT_CITY);
        }
    };

    // Try high accuracy first; if it times out on a desktop/laptop, fall back to standard accuracy
    navigator.geolocation.getCurrentPosition(
        handleSuccess,
        (error) => {
            if (error.code === 3) {
                navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
                    enableHighAccuracy: false,
                    timeout: 8000,
                    maximumAge: 0
                });
            } else {
                handleError(error);
            }
        },
        {
            enableHighAccuracy: true,
            timeout: 6000,
            maximumAge: 0 // Always fetch fresh coordinates instead of 5-minute-old cache
        }
    );
}


/* ============================================================
17. MAIN DASHBOARD RENDERER
============================================================ */

function renderDashboard() {
    if (!currentWeather || !forecastData) return;

    renderCurrentWeather();
    renderForecast();
    renderOverview();
    renderCityMap();
    renderRainChart();
    renderPopularCities();
}


/* ============================================================
18. SEARCH EVENT
============================================================ */

function initializeSearch() {
    const form = $("searchForm");
    const input = $("searchInput");

    if (!form || !input) {
        console.error("Search form or input is missing.");
        return;
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        const city = input.value.trim();

        if (!city) {
            showStatus("Please enter a city name.", true);
            return;
        }

        loadCity(city);
    });
}


/* ============================================================
19. POPULAR CITY CLICK EVENT
============================================================ */

function initializePopularCities() {
    const container = $("popular");
    if (!container) return;

    container.addEventListener("click", event => {
        const button = event.target.closest("[data-city]");
        if (!button) return;

        loadCity(button.dataset.city);
    });
}


/* ============================================================
20. UNIT & LOCATION BUTTON EVENTS
============================================================ */

function initializeUnitButton() {
    const button = document.querySelector(".unit-toggle");
    if (button) {
        button.addEventListener("click", toggleTemperatureUnit);
    }
}

function initializeLocationButton() {
    // Supports either id="myLocationBtn" or class="location-btn" in HTML
    const button = $("myLocationBtn") || document.querySelector(".location-btn");
    if (button) {
        button.addEventListener("click", () => loadMyLocation(false));
    }
}


/* ============================================================
21. INITIALIZE APPLICATION
============================================================ */

function initializeSkyview() {
    console.log("Skyview initializing...");

    initializeSearch();
    initializePopularCities();
    initializeUnitButton();
    initializeLocationButton();

    // Ask user for location permission & load their local weather (with fallback)
    loadMyLocation(true);

    // Load popular cities separately
    loadPopularCities();

    // Refresh local clock
    setInterval(updateCityClock, 30000);

    console.log("Skyview initialization complete.");
}


/* ============================================================
22. START APPLICATION
============================================================ */

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeSkyview);
} else {
    initializeSkyview();
}
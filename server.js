
/* =========================================================
   CLOUDY WEATHER APPLICATION
   Backend: Node.js + Express
   API: OpenWeatherMap
   Frontend: public/
========================================================= */

const express = require("express");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

// Support both environment variable names.
const API_KEY =
    process.env.OPENWEATHER_API_KEY ||
    process.env.API_KEY;

// Frontend directory
const PUBLIC_DIR = path.join(__dirname, "public");

// =========================================================
// 1. MIDDLEWARE
// =========================================================

app.disable("x-powered-by");

app.use(express.json({ limit: "10kb" }));

app.use(express.static(PUBLIC_DIR, {
    extensions: ["html"],
    maxAge: process.env.NODE_ENV === "production"
        ? "1d"
        : 0
}));


// =========================================================
// 2. API CACHE
// =========================================================

const cache = new Map();

const CACHE_DURATION = 5 * 60 * 1000;

function getCache(key) {

    const item = cache.get(key);

    if (!item) return null;

    if (Date.now() - item.time > CACHE_DURATION) {

        cache.delete(key);

        return null;

    }

    return item.data;

}

function setCache(key, data) {

    cache.set(key, {
        data,
        time: Date.now()
    });

    // Prevent unlimited cache growth.
    if (cache.size > 300) {

        const oldest = cache.keys().next().value;

        cache.delete(oldest);

    }

}


// =========================================================
// 3. WEATHER API REQUEST
// =========================================================

async function weatherRequest(endpoint, params) {

    if (!API_KEY) {

        const error = new Error(
            "OpenWeather API key is missing. Configure API_KEY in your .env file."
        );

        error.status = 500;

        throw error;

    }

    const url = new URL(
        `https://api.openweathermap.org/data/2.5/${endpoint}`
    );

    url.searchParams.set("appid", API_KEY);

    url.searchParams.set("units", "metric");

    Object.entries(params).forEach(([key, value]) => {

        url.searchParams.set(key, String(value));

    });

    const cacheKey = url.pathname + "?" + url.searchParams
        .toString()
        .replace(API_KEY, "HIDDEN");

    const cached = getCache(cacheKey);

    if (cached) return cached;

    let response;

    try {

        response = await fetch(url, {
            signal: AbortSignal.timeout(12000)
        });

    } catch (error) {

        const err = new Error(
            "Unable to connect to OpenWeather. Please try again."
        );

        err.status = 504;

        throw err;

    }

    const data = await response.json();

    if (!response.ok) {

        const error = new Error(
            data.message || "Weather provider request failed."
        );

        error.status = response.status;

        throw error;

    }

    setCache(cacheKey, data);

    return data;

}


// =========================================================
// 4. READ LOCATION PARAMETERS
// =========================================================

function getLocation(req) {

    const { q, city, id, lat, lon } = req.query;

    // Search by city name.

    const cityName = String(q || city || "").trim();

    if (cityName) {

        if (cityName.length > 100) {

            throw Object.assign(
                new Error("City name is too long."),
                { status: 400 }
            );

        }

        return {
            q: cityName
        };

    }

    // Search by OpenWeather city ID.

    if (id !== undefined) {

        const cityId = Number(id);

        if (!Number.isSafeInteger(cityId) || cityId <= 0) {

            throw Object.assign(
                new Error("Invalid city ID."),
                { status: 400 }
            );

        }

        return {
            id: cityId
        };

    }

    // Search by GPS coordinates.

    if (lat !== undefined || lon !== undefined) {

        const latitude = Number(lat);

        const longitude = Number(lon);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {

            throw Object.assign(
                new Error("Invalid geographic coordinates."),
                { status: 400 }
            );

        }

        return {
            lat: latitude,
            lon: longitude
        };

    }

    throw Object.assign(
        new Error("Provide a city name, city ID, or coordinates."),
        { status: 400 }
    );

}


// =========================================================
// 5. WEATHER API ROUTES
// =========================================================

const endpoints = ["weather", "forecast"];

for (const endpoint of endpoints) {

    app.get(`/api/${endpoint}`, async (req, res) => {

        try {

            const location = getLocation(req);

            const weather = await weatherRequest(
                endpoint,
                location
            );

            res.set(
                "Cache-Control",
                "public, max-age=60"
            );

            res.json(weather);

        } catch (error) {

            console.error(
                `${endpoint} API error:`,
                error.message
            );

            const status = error.status || 500;

            res.status(status).json({

                message:
                    status === 401
                        ? "Invalid OpenWeather API key."
                        : status === 404
                        ? "City or location not found."
                        : error.message

            });

        }

    });

}


// =========================================================
// 6. HEALTH CHECK
// =========================================================

app.get("/api/health", (req, res) => {

    res.json({

        status: "online",

        application: "Cloudy Weather",

        apiConfigured: Boolean(API_KEY),

        timestamp: new Date().toISOString()

    });

});


// =========================================================
// 7. INVALID API ROUTES
// =========================================================

app.use("/api", (req, res) => {

    res.status(404).json({

        message: "API endpoint not found."

    });

});


// =========================================================
// 8. FRONTEND ROUTING
// =========================================================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(PUBLIC_DIR, "index.html")
    );

});


// =========================================================
// 9. SERVER ERROR HANDLING
// =========================================================

app.use((err, req, res, next) => {

    console.error("Server error:", err);

    res.status(500).json({

        message: "Internal server error."

    });

});


// =========================================================
// 10. START SERVER
// =========================================================

app.listen(PORT, () => {

    console.log("------------------------------------");

    console.log("       CLOUDY WEATHER SERVER");

    console.log("------------------------------------");

    console.log(`Server: http://localhost:${PORT}`);

    console.log(`Frontend: ${PUBLIC_DIR}`);

    console.log(
        `Weather API: ${API_KEY ? "Configured" : "Missing API KEY"}`
    );

    console.log("------------------------------------");

});

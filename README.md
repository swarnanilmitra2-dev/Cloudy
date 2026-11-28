# ☁️ Cloudy — Modern Live Weather Forecast Application

**Cloudy** is a sleek, full-stack weather forecasting web application designed to deliver real-time meteorological insights with clarity and speed. Built with a focus on intuitive user experience, it transforms complex atmospheric data into clean, digestible visual cards, allowing users to monitor current conditions, hourly precipitation probabilities, and multi-day forecasts at a glance.

Powered by a lightweight and resilient Node.js and Express backend, Cloudy acts as a secure proxy to the OpenWeatherMap API. By keeping API credentials safely stored on the server and implementing an intelligent in-memory caching system, the application ensures rapid response times, reduced external API calls, and reliable performance even during peak usage.

The frontend interface embraces modern dashboard design principles, featuring interactive maps, visual wind and humidity metrics, quick-access panels for major cities, and effortless unit switching between Celsius (`°C`) and Fahrenheit (`°F`). Whether you are checking local air pressure before a commute or exploring weather patterns across the globe, Cloudy adapts to your needs.

To ensure comfortable viewing in any environment—from bright outdoor sunlight to late-night browsing—Cloudy includes a seamless **Dark & Light Mode toggle** right in the header. Combined with responsive layouts and flexible location lookups via city name, city ID, or GPS coordinates, Cloudy offers a polished and dependable weather experience across devices.

---

## 🎨 Theme Preview (Dark & Light Mode)

Cloudy features a built-in theme switcher button in the top-left navigation bar, allowing users to toggle between **Dark Mode** and **Light Mode** instantaneously.

<details open>
  <summary><b>🌙 Dark Mode (Click to collapse/expand)</b></summary>
  <br>
  <img src="./Cloudy.jpg" alt="Cloudy Weather App - Dark Mode" width="100%" />
</details>

<details>
  <summary><b>☀️ Light Mode (Click to expand)</b></summary>
  <br>
  <img src="./Cloudy%202.jpg" alt="Cloudy Weather App - Light Mode" width="100%" />
</details>

---

## 🛠️ Tech Stack

Cloudy is built using a streamlined, modern JavaScript stack that prioritizes performance, security, and maintainability:

* **Backend Runtime & Framework:** **Node.js ($\ge 18$)** & **Express.js (`v5.3.0`)** using native ES Modules (`"type": "module"`) for routing, static file serving, and API proxying.
* **Weather Data Provider:** **OpenWeatherMap REST API** (`/weather` and `/forecast` endpoints) delivering real-time metrics and 5-day / 3-hour forecasts.
* **Environment & Security:** **`dotenv`** for secure environment variable management, alongside strict input validation, request timeouts (`12s`), and disabled `x-powered-by` headers.
* **Performance Caching:** Custom **In-Memory `Map` Cache** with a 5-minute TTL (Time-To-Live) and automatic eviction (capped at 300 entries) to prevent rate-limiting and speed up repeat queries.
* **Frontend Interface:** Responsive **HTML5, CSS3, and Vanilla JavaScript** featuring dynamic theme switching (Dark/Light mode), interactive city maps, and real-time data visualization.

---

## ✨ 4 Key Features

1. **Comprehensive Multi-Day & Hourly Insights**
   View real-time temperature, "Feels like" metrics, wind speed bars, relative humidity, atmospheric pressure, hourly rain probability graphs, and a 5-day forecast—all toggleable between **°C** and **°F**.
2. **Adaptive Dark & Light Mode Toggle**
   Switch effortlessly between a high-contrast, eye-friendly dark theme and a crisp, daylight-optimized light theme using the interactive toggle switch in the header.
3. **Smart Server-Side Caching & API Security**
   All OpenWeatherMap requests are routed through the Express backend, keeping your API key hidden from the client while serving cached responses in milliseconds for repeated searches.
4. **Flexible Location Search & Interactive Map**
   Search weather conditions worldwide by **City Name**, **OpenWeather City ID**, or **GPS Coordinates (`lat`/`lon`)**, complete with an interactive map to explore surrounding areas and quick-view cards for popular cities.

---

## 📁 Project Structure

```text
cloudy/
├── public/               # Static frontend assets (HTML, CSS, client-side JS)
│   └── index.html        # Main dashboard entry point
├── server.js             # Express server, API routes, validation & caching logic
├── package.json          # Project metadata, scripts, and dependencies
├── Cloudy.jpg            # Dark mode UI preview
├── Cloudy 2.jpg          # Light mode UI preview
├── .env                  # Environment variables (not committed to version control)
└── README.md             # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** `v18.0.0` or higher
* An active API key from [OpenWeatherMap](https://openweathermap.org/api)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/cloudy.git
   cd cloudy
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the root directory and add your OpenWeatherMap API key:
   ```env
   PORT=3000
   OPENWEATHER_API_KEY=your_openweathermap_api_key_here
   NODE_ENV=development
   ```
   *(Note: The server supports both `OPENWEATHER_API_KEY` and `API_KEY` variable names.)*

4. **Start the application:**
   ```bash
   npm start
   ```
   The server will start at `http://localhost:3000`.

---

## 🔌 API Endpoints

| Method | Endpoint | Query Parameters | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/weather` | `?q={city}` or `?id={cityId}` or `?lat={lat}&lon={lon}` | Fetches current weather conditions in metric units. |
| `GET` | `/api/forecast` | `?q={city}` or `?id={cityId}` or `?lat={lat}&lon={lon}` | Fetches the 5-day / 3-hour weather forecast. |
| `GET` | `/api/health` | *None* | Returns server status, timestamp, and API configuration check. |

---

## 📄 License

This project is licensed under the **ISC License**.

const API_KEY = "d4e5bf2e3b8a7cff877c93124ace6640";

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const statusMessage = document.getElementById("statusMessage");
const mainGrid = document.getElementById("mainGrid");

const cityNameEl = document.getElementById("cityName");
const dateNowEl = document.getElementById("dateNow");
const weatherIconEl = document.getElementById("weatherIcon");
const tempEl = document.getElementById("temp");

const feelsLikeEl = document.getElementById("feelsLike");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const precipEl = document.getElementById("precip");

const dailyCardsEl = document.getElementById("dailyCards");
const hourlyListEl = document.getElementById("hourlyList");

const iconMap = {
  "01d": "icon-sunny.webp",
  "02d": "icon-partly-cloudy.webp",
  "02n": "icon-partly-cloudy-night.webp",
  "03d": "icon-overcast.webp",
  "03n": "icon-overcast.webp",
  "04d": "icon-overcast.webp",
  "04n": "icon-overcast.webp",
  "09d": "icon-drizzle.webp",
  "09n": "icon-drizzle.webp",
  "10d": "icon-rain.webp",
  "10n": "icon-rain.webp",
  "11d": "icon-storm.webp",
  "11n": "icon-storm.webp",
  "13d": "icon-snow.webp",
  "13n": "icon-snow.webp",
  "50d": "icon-fog.webp",
  "50n": "icon-fog.webp"
};

function getIconPath(code) {
  const filename = iconMap[code] || "icon-sunny.webp";
  return `assets/images/${filename}`;
}

function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDay(date) {
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

function formatHour(date) {
  return date.toLocaleTimeString("en-US", { hour: "numeric", hour12: true });
}

async function getCoordinates(city) {
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.length) throw new Error("City not found");
  return { lat: data[0].lat, lon: data[0].lon, name: data[0].name, country: data[0].country };
}

async function getCurrentWeather(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  return res.json();
}

async function getForecast(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
  const res = await fetch(url);
  return res.json();
}

function renderCurrentWeather(data, locationName) {
  cityNameEl.textContent = locationName;
  dateNowEl.textContent = formatDate(new Date());
  weatherIconEl.src = getIconPath(data.weather[0].icon);
  weatherIconEl.alt = data.weather[0].description;
  tempEl.textContent = `${Math.round(data.main.temp)}°`;

  feelsLikeEl.textContent = `${Math.round(data.main.feels_like)}°`;
  humidityEl.textContent = `${data.main.humidity}%`;
  windEl.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
  precipEl.textContent = data.rain ? `${data.rain["1h"] || 0} mm` : "0 mm";
}

function renderHourly(forecastList) {
  hourlyListEl.innerHTML = "";
  const next8 = forecastList.slice(0, 8);
  next8.forEach(item => {
    const date = new Date(item.dt * 1000);
    const row = document.createElement("div");
    row.className = "hourly-row";
    row.innerHTML = `
      <div class="hour-left">
        <img src="${getIconPath(item.weather[0].icon)}" alt="${item.weather[0].description}">
        <span>${formatHour(date)}</span>
      </div>
      <span>${Math.round(item.main.temp)}°</span>
    `;
    hourlyListEl.appendChild(row);
  });
}

function renderDaily(forecastList) {
  dailyCardsEl.innerHTML = "";

  const dailyMap = {};
  forecastList.forEach(item => {
    const date = new Date(item.dt * 1000);
    const key = date.toDateString();
    if (!dailyMap[key]) dailyMap[key] = [];
    dailyMap[key].push(item);
  });

  const days = Object.keys(dailyMap).slice(0, 7);

  days.forEach(dayKey => {
    const entries = dailyMap[dayKey];
    const temps = entries.map(e => e.main.temp);
    const high = Math.round(Math.max(...temps));
    const low = Math.round(Math.min(...temps));
    const iconPath = getIconPath(entries[Math.floor(entries.length / 2)].weather[0].icon);
    const dayName = formatDay(new Date(dayKey));

    const card = document.createElement("div");
    card.className = "day-card";
    card.innerHTML = `
      <div class="day-name">${dayName}</div>
      <div class="day-icon"><img src="${iconPath}" alt="weather icon"></div>
      <div class="day-temps"><span>${high}°</span> ${low}°</div>
    `;
    dailyCardsEl.appendChild(card);
  });
}

async function loadWeather(city) {
  statusMessage.textContent = "Loading...";
  mainGrid.classList.add("hidden");

  try {
    const location = await getCoordinates(city);
    const locationLabel = `${location.name}, ${location.country}`;

    const [current, forecast] = await Promise.all([
      getCurrentWeather(location.lat, location.lon),
      getForecast(location.lat, location.lon)
    ]);

    renderCurrentWeather(current, locationLabel);
    renderHourly(forecast.list);
    renderDaily(forecast.list);

    statusMessage.textContent = "";
    mainGrid.classList.remove("hidden");
  } catch (err) {
    statusMessage.textContent = err.message || "Something went wrong fetching weather data.";
    mainGrid.classList.add("hidden");
  }
}

searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (city) loadWeather(city);
});

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const city = cityInput.value.trim();
    if (city) loadWeather(city);
  }
});
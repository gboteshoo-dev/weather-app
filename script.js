const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-search");
const searchButton = document.querySelector("#search-button");
const locationButton = document.querySelector("#location-button");
const searchMessage = document.querySelector("#search-message");
const unitToggle = document.querySelector("#unit-toggle");
const forecastRow = document.querySelector("#forecast-row");
const favoritesList = document.querySelector("#favorites-list");
const favoritesCount = document.querySelector("#favorites-count");
const emptyFavorites = document.querySelector("#empty-favorites");
const saveCityButton = document.querySelector("#save-city-button");

const FAVORITES_KEY = "skycast-favourite-cities";
const LAST_CITY_KEY = "skycast-last-city";
const UNIT_KEY = "skycast-temperature-unit";

let unit = readUnit();
let latestWeather = null;
let currentPlace = null;
let favorites = readFavorites();

function readUnit() {
  try {
    return localStorage.getItem(UNIT_KEY) === "F" ? "F" : "C";
  } catch {
    return "C";
  }
}

function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (place) =>
        place &&
        typeof place.name === "string" &&
        Number.isFinite(Number(place.latitude)) &&
        Number.isFinite(Number(place.longitude)),
    );
  } catch (error) {
    console.warn("Could not read saved favourite cities:", error);
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (error) {
    searchMessage.textContent =
      "Your browser could not save favourites. Check your storage settings.";
  }
}

function saveLastCity(place) {
  try {
    localStorage.setItem(LAST_CITY_KEY, JSON.stringify(place));
  } catch (error) {
    console.warn("Could not remember the last city:", error);
  }
}

function readLastCity() {
  try {
    const place = JSON.parse(localStorage.getItem(LAST_CITY_KEY) || "null");
    if (
      place &&
      typeof place.name === "string" &&
      Number.isFinite(Number(place.latitude)) &&
      Number.isFinite(Number(place.longitude))
    )
      return place;
  } catch (error) {
    console.warn("Could not restore the last city:", error);
  }
  return null;
}

function toFahrenheit(celsius) {
  return (celsius * 9) / 5 + 32;
}

function formatTemperature(celsius) {
  const value = unit === "C" ? celsius : toFahrenheit(celsius);
  return `${Math.round(value)}°${unit}`;
}

function getWeatherDetails(code) {
  if (code === 0)
    return { description: "Clear sky", emoji: "☀️", background: "sunny" };
  if ([1, 2].includes(code))
    return {
      description: "Mainly clear / partly cloudy",
      emoji: "🌤️",
      background: "cloudy",
    };
  if (code === 3)
    return { description: "Overcast", emoji: "☁️", background: "cloudy" };
  if ([45, 48].includes(code))
    return { description: "Fog", emoji: "🌫️", background: "cloudy" };
  if ([51, 53, 55, 56, 57].includes(code))
    return { description: "Drizzle", emoji: "🌦️", background: "rainy" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { description: "Rain", emoji: "🌧️", background: "rainy" };
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { description: "Snow", emoji: "❄️", background: "cloudy" };
  if ([95, 96, 99].includes(code))
    return { description: "Thunderstorm", emoji: "⛈️", background: "rainy" };
  return { description: "Mixed conditions", emoji: "🌥️", background: "cloudy" };
}

function getWeatherEmoji(code) {
  return getWeatherDetails(Number(code)).emoji;
}

async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(
      "Location search is temporarily unavailable. Please try again.",
    );
  const data = await response.json();
  if (!data.results || data.results.length === 0) return null;
  const place = data.results[0];
  return {
    name: place.name,
    country: place.country || "",
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

async function getWeather(lat, lon) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "7",
  }).toString();
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(
      "Weather information is temporarily unavailable. Please try again.",
    );
  return response.json();
}

function mapWeatherData(place, apiData) {
  const current = apiData.current;
  const details = getWeatherDetails(current.weather_code);
  return {
    city: place.name,
    country: place.country || "",
    latitude: Number(place.latitude),
    longitude: Number(place.longitude),
    current: {
      temperature: current.temperature_2m,
      condition: details.description,
      weatherCode: current.weather_code,
      windSpeed: current.wind_speed_10m,
      humidity: current.relative_humidity_2m,
    },
    daily: apiData.daily.time.map((date, index) => ({
      date,
      weatherCode: apiData.daily.weather_code[index],
      max: apiData.daily.temperature_2m_max[index],
      min: apiData.daily.temperature_2m_min[index],
    })),
  };
}

function renderCurrent(data) {
  const current = data.current;
  const details = getWeatherDetails(current.weatherCode);
  document.querySelector("#city-name").textContent = data.country
    ? `${data.city}, ${data.country}`
    : data.city;
  document.querySelector("#weather-description").textContent =
    current.condition;
  document.querySelector("#current-icon").textContent = getWeatherEmoji(
    current.weatherCode,
  );
  document.querySelector("#current-temperature").textContent =
    formatTemperature(current.temperature).replace(`°${unit}`, "");
  document.querySelector("#current-unit").textContent = `°${unit}`;
  document.querySelector("#wind-speed").textContent =
    `${Math.round(current.windSpeed)} km/h`;
  document.querySelector("#humidity").textContent = `${current.humidity}%`;
  document.querySelector("#feels-like").textContent = formatTemperature(
    current.temperature,
  );
  updatePageBackground(details.background);
  saveCityButton.disabled = !currentPlace;
  updateSaveButton();
}

function renderForecast(days) {
  forecastRow.innerHTML = days
    .map((day) => {
      const date = new Date(`${day.date}T12:00:00`);
      const dayName = date.toLocaleDateString("en", { weekday: "short" });
      const details = getWeatherDetails(day.weatherCode);
      return `
      <article class="forecast-card">
        <p class="forecast-day">${dayName}</p>
        <span class="forecast-icon" aria-hidden="true">${details.emoji}</span>
        <p class="forecast-condition">${details.description}</p>
        <p class="forecast-temperatures"><strong>${formatTemperature(day.max)}</strong><span>${formatTemperature(day.min)}</span></p>
      </article>`;
    })
    .join("");
}

function updatePageBackground(condition) {
  document.body.classList.remove(
    "weather-sunny",
    "weather-cloudy",
    "weather-rainy",
  );
  document.body.classList.add(`weather-${condition}`);
}

function isFavorite(place) {
  return favorites.some(
    (saved) =>
      saved.name.trim().toLowerCase() === place.name.trim().toLowerCase() ||
      (Number(saved.latitude).toFixed(3) ===
        Number(place.latitude).toFixed(3) &&
        Number(saved.longitude).toFixed(3) ===
          Number(place.longitude).toFixed(3)),
  );
}

function updateSaveButton() {
  if (!currentPlace) {
    saveCityButton.textContent = "＋ Save city";
    saveCityButton.disabled = true;
    return;
  }
  const alreadySaved = isFavorite(currentPlace);
  saveCityButton.textContent = alreadySaved ? "✓ Saved" : "＋ Save city";
  saveCityButton.disabled = alreadySaved;
}

function renderFavorites() {
  favoritesList.innerHTML = "";
  emptyFavorites.hidden = favorites.length > 0;
  favoritesCount.textContent = `${favorites.length} saved`;

  favorites.forEach((place, index) => {
    const chip = document.createElement("div");
    chip.className = "favorite-chip";

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.className = "favorite-load";
    loadButton.textContent = place.name;
    loadButton.setAttribute("aria-label", `Load weather for ${place.name}`);
    loadButton.addEventListener("click", () =>
      loadWeatherByCoordinates(place, "Loading saved city..."),
    );

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "favorite-remove";
    removeButton.textContent = "×";
    removeButton.setAttribute(
      "aria-label",
      `Remove ${place.name} from favourites`,
    );
    removeButton.addEventListener("click", () => {
      favorites.splice(index, 1);
      saveFavorites();
      renderFavorites();
      updateSaveButton();
    });

    chip.append(loadButton, removeButton);
    favoritesList.append(chip);
  });
}

function renderDashboard(data) {
  renderCurrent(data);
  renderForecast(data.daily);
}

function setLoading(isLoading, message) {
  searchButton.disabled = isLoading;
  locationButton.disabled = isLoading;
  searchButton.textContent = isLoading ? "Loading..." : "Search →";
  if (message) searchMessage.textContent = message;
}

async function loadWeatherByCoordinates(
  place,
  loadingMessage = "Loading weather...",
) {
  setLoading(true, loadingMessage);
  try {
    const apiData = await getWeather(place.latitude, place.longitude);
    currentPlace = {
      name: place.name,
      country: place.country || "",
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
    };
    latestWeather = mapWeatherData(currentPlace, apiData);
    renderDashboard(latestWeather);
    saveLastCity(currentPlace);
    searchMessage.textContent = `Live weather for ${place.name}${place.country ? `, ${place.country}` : ""}.`;
  } catch (error) {
    console.error("Weather request failed:", error);
    searchMessage.textContent =
      error instanceof TypeError
        ? "Network error. Check your internet connection and try again."
        : error.message || "Something went wrong. Please try again.";
  } finally {
    setLoading(false);
  }
}

async function loadWeatherForCity(city) {
  const trimmedCity = city.trim();
  if (!trimmedCity) {
    searchMessage.textContent = "Please enter a city name.";
    cityInput.focus();
    return;
  }
  setLoading(true, "Loading weather...");
  try {
    const place = await getCoordinates(trimmedCity);
    if (!place) {
      searchMessage.textContent =
        "City not found. Check the spelling and try another city.";
      return;
    }
    const apiData = await getWeather(place.latitude, place.longitude);
    currentPlace = place;
    latestWeather = mapWeatherData(place, apiData);
    renderDashboard(latestWeather);
    saveLastCity(currentPlace);
    searchMessage.textContent = `Live weather for ${place.name}${place.country ? `, ${place.country}` : ""}.`;
  } catch (error) {
    console.error("Weather request failed:", error);
    searchMessage.textContent =
      error instanceof TypeError
        ? "Network error. Check your internet connection and try again."
        : error.message || "Something went wrong. Please try again.";
  } finally {
    setLoading(false);
  }
}

saveCityButton.addEventListener("click", () => {
  if (!currentPlace || isFavorite(currentPlace)) return;
  favorites.push({
    name: currentPlace.name,
    country: currentPlace.country,
    latitude: currentPlace.latitude,
    longitude: currentPlace.longitude,
  });
  saveFavorites();
  renderFavorites();
  updateSaveButton();
  searchMessage.textContent = `${currentPlace.name} has been saved to your favourite cities.`;
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadWeatherForCity(cityInput.value);
});

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch (error) {
    console.warn("Could not save unit:", error);
  }
  unitToggle.textContent = unit === "C" ? "Show °F" : "Show °C";
  if (latestWeather) renderDashboard(latestWeather);
});

locationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    searchMessage.textContent =
      "Your browser does not support location sharing. Search for a city instead.";
    return;
  }
  setLoading(true, "Finding your location...");
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const place = {
        name: "Your location",
        country: "",
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      await loadWeatherByCoordinates(
        place,
        "Loading weather for your location...",
      );
    },
    (error) => {
      setLoading(false);
      searchMessage.textContent =
        error.code === error.PERMISSION_DENIED
          ? "Location permission was denied. You can search for a city instead."
          : "We couldn't get your location. Please search for a city instead.";
    },
    { enableHighAccuracy: false, timeout: 10000 },
  );
});

renderFavorites();
unitToggle.textContent = unit === "C" ? "Show °F" : "Show °C";
const lastCity = readLastCity();
if (lastCity) {
  loadWeatherByCoordinates(lastCity, "Restoring your last searched city...");
}

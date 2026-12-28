const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-search");
const searchButton = document.querySelector("#search-button");
const locationButton = document.querySelector("#location-button");
const searchMessage = document.querySelector("#search-message");
const unitToggle = document.querySelector("#unit-toggle");
const forecastRow = document.querySelector("#forecast-row");

let unit = "C";
let latestWeather = null;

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
      "We couldn't find that location service. Please try again.",
    );
  const data = await response.json();
  console.log("Geocoding response:", data);

  if (!data.results || data.results.length === 0) {
    return null;
  }

  const place = data.results[0];
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    name: place.name,
    country: place.country || "",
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
  const data = await response.json();
  console.log("Weather response:", data);
  return data;
}

function mapWeatherData(place, apiData) {
  const current = apiData.current;
  const currentDetails = getWeatherDetails(current.weather_code);

  return {
    city: place.name,
    country: place.country || "",
    current: {
      temperature: current.temperature_2m,
      condition: currentDetails.description,
      weatherCode: current.weather_code,
      windSpeed: current.wind_speed_10m,
      humidity: current.relative_humidity_2m,
      feelsLike: current.temperature_2m,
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
    formatTemperature(current.temperature);
  document.querySelector("#current-unit").textContent = "";
  document.querySelector("#wind-speed").textContent =
    `${Math.round(current.windSpeed)} km/h`;
  document.querySelector("#humidity").textContent = `${current.humidity}%`;
  document.querySelector("#feels-like").textContent = formatTemperature(
    current.feelsLike,
  );
  document.querySelector("#feels-unit").textContent = "";
  updatePageBackground(details.background);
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
        <p class="forecast-temperatures">
          <strong>${formatTemperature(day.max)}</strong>
          <span>${formatTemperature(day.min)}</span>
        </p>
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

function renderDashboard(data) {
  renderCurrent(data);
  renderForecast(data.daily);
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  locationButton.disabled = isLoading;
  searchButton.textContent = isLoading ? "Loading..." : "Search →";
}

async function loadWeatherForCity(city) {
  const trimmedCity = city.trim();
  if (!trimmedCity) {
    searchMessage.textContent = "Please enter a city name.";
    cityInput.focus();
    return;
  }

  setLoading(true);
  searchMessage.textContent = "Loading weather...";
  try {
    const place = await getCoordinates(trimmedCity);
    if (!place) {
      searchMessage.textContent =
        "City not found. Check the spelling and try another city.";
      return;
    }

    const apiData = await getWeather(place.latitude, place.longitude);
    latestWeather = mapWeatherData(place, apiData);
    renderDashboard(latestWeather);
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

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadWeatherForCity(cityInput.value);
});

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  unitToggle.textContent = unit === "C" ? "Show °F" : "Show °C";
  if (latestWeather) renderDashboard(latestWeather);
});

locationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    searchMessage.textContent =
      "Your browser does not support location sharing. Search for a city instead.";
    return;
  }

  setLoading(true);
  searchMessage.textContent = "Finding your location...";
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const apiData = await getWeather(latitude, longitude);
        const place = { name: "Your location", country: "" };
        latestWeather = mapWeatherData(place, apiData);
        renderDashboard(latestWeather);
        searchMessage.textContent =
          "Showing live weather for your current location.";
      } catch (error) {
        console.error("Location weather request failed:", error);
        searchMessage.textContent =
          error instanceof TypeError
            ? "Network error. Check your internet connection and try again."
            : error.message || "Could not load weather for your location.";
      } finally {
        setLoading(false);
      }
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

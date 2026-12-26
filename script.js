const sampleWeather = {
  current: {
    city: "Lagos, Nigeria",
    temperature: 29,
    condition: "partly cloudy",
    windSpeed: 12,
    humidity: 74,
    feelsLike: 32,
  },
  daily: [
    { date: "2026-12-26", condition: "sunny", max: 31, min: 25 },
    { date: "2026-12-27", condition: "cloudy", max: 29, min: 24 },
    { date: "2026-12-28", condition: "rain", max: 27, min: 23 },
    { date: "2026-12-29", condition: "showers", max: 28, min: 23 },
    { date: "2026-12-30", condition: "sunny", max: 32, min: 25 },
    { date: "2026-12-31", condition: "cloudy", max: 30, min: 24 },
    { date: "2027-01-01", condition: "clear", max: 31, min: 25 },
  ],
};

let unit = "C";
let displayedCity = sampleWeather.current.city;
const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-search");
const searchMessage = document.querySelector("#search-message");
const unitToggle = document.querySelector("#unit-toggle");

function toFahrenheit(c) {
  return Math.round((c * 9) / 5 + 32);
}
function formatTemperature(c) {
  return unit === "C" ? Math.round(c) : toFahrenheit(c);
}

function getWeatherEmoji(condition) {
  const emojis = {
    sunny: "☀️",
    clear: "🌤️",
    cloudy: "☁️",
    "partly cloudy": "⛅",
    rain: "🌧️",
    showers: "🌦️",
    storm: "⛈️",
    snow: "❄️",
  };
  return emojis[condition.toLowerCase()] || "🌡️";
}

function updatePageBackground(condition) {
  document.body.classList.remove(
    "weather-sunny",
    "weather-cloudy",
    "weather-rainy",
  );

  if (condition.includes("sunny") || condition.includes("clear")) {
    document.body.classList.add("weather-sunny");
  } else if (
    condition.includes("rain") ||
    condition.includes("showers") ||
    condition.includes("storm")
  ) {
    document.body.classList.add("weather-rainy");
  } else {
    document.body.classList.add("weather-cloudy");
  }
}

function renderCurrent(data) {
  document.querySelector("#city-name").textContent = displayedCity;
  document.querySelector("#weather-description").textContent =
    data.condition.replace(/^./, (c) => c.toUpperCase());
  document.querySelector("#current-icon").textContent = getWeatherEmoji(
    data.condition,
  );
  document.querySelector("#current-temperature").textContent =
    formatTemperature(data.temperature);
  document.querySelector("#current-unit").textContent = `°${unit}`;
  document.querySelector("#wind-speed").textContent = `${data.windSpeed} km/h`;
  document.querySelector("#humidity").textContent = `${data.humidity}%`;
  document.querySelector("#feels-like").textContent = formatTemperature(
    data.feelsLike,
  );
  document.querySelector("#feels-unit").textContent = `°${unit}`;
  updatePageBackground(data.condition);
}

function renderForecast(days) {
  document.querySelector("#forecast-row").innerHTML = days
    .map((day) => {
      const weekday = new Date(`${day.date}T12:00:00`).toLocaleDateString(
        "en-IN",
        { weekday: "short" },
      );
      const condition = day.condition.replace(/^./, (c) => c.toUpperCase());
      return `<article class="forecast-card">
      <p class="forecast-day">${weekday}</p>
      <span class="forecast-icon" aria-hidden="true">${getWeatherEmoji(day.condition)}</span>
      <p class="forecast-condition">${condition}</p>
      <p class="forecast-temperatures"><strong>${formatTemperature(day.max)}°</strong><span>${formatTemperature(day.min)}°</span></p>
    </article>`;
    })
    .join("");
}

function renderDashboard() {
  renderCurrent(sampleWeather.current);
  renderForecast(sampleWeather.daily);
  unitToggle.textContent = unit === "C" ? "Show °F" : "Show °C";
  unitToggle.setAttribute(
    "aria-label",
    unit === "C" ? "Switch to Fahrenheit" : "Switch to Celsius",
  );
}

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  renderDashboard();
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    searchMessage.textContent = "Please enter a city name before searching.";
    cityInput.focus();
    return;
  }
  displayedCity = city;
  document.querySelector("#city-name").textContent = city;
  searchMessage.textContent = `Showing sample weather for ${city}. Live weather data is not connected yet.`;
  cityInput.value = "";
});

renderDashboard();

const sampleCities = {
  lagos: {
    name: "Lagos, Nigeria",
    temperature: 29,
    description: "Partly cloudy",
    icon: "⛅",
    wind: "12 km/h",
    humidity: "74%",
    feels: "32°",
  },
  london: {
    name: "London, United Kingdom",
    temperature: 16,
    description: "Light rain",
    icon: "🌧️",
    wind: "18 km/h",
    humidity: "81%",
    feels: "14°",
  },
  tokyo: {
    name: "Tokyo, Japan",
    temperature: 22,
    description: "Mostly sunny",
    icon: "🌤️",
    wind: "9 km/h",
    humidity: "58%",
    feels: "23°",
  },
  nairobi: {
    name: "Nairobi, Kenya",
    temperature: 24,
    description: "Clear skies",
    icon: "☀️",
    wind: "11 km/h",
    humidity: "49%",
    feels: "24°",
  },
};

const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-search");
const searchMessage = document.querySelector("#search-message");

function displayWeather(city) {
  document.querySelector("#city-name").textContent = city.name;
  document.querySelector("#current-temperature").textContent = city.temperature;
  document.querySelector("#weather-description").textContent = city.description;
  document.querySelector("#current-icon").textContent = city.icon;
  document.querySelector("#wind-speed").textContent = city.wind;
  document.querySelector("#humidity").textContent = city.humidity;
  document.querySelector("#feels-like").textContent = city.feels;
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const searchTerm = cityInput.value.trim().toLowerCase();
  const city = sampleCities[searchTerm];

  if (city) {
    displayWeather(city);
    searchMessage.textContent = `Showing sample weather for ${city.name}.`;
  } else {
    searchMessage.textContent =
      "Sample data is available for Lagos, London, Tokyo and Nairobi.";
  }
});

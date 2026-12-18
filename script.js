// Open-Meteo: free weather API, no API key needed (https://open-meteo.com)
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const DEFAULT_CITY = "Chisinau";

const root = document.getElementById("root");
const popup = document.getElementById("popup");
const closeButton = document.getElementById("close");
const textInput = document.getElementById("text-input");
const form = document.getElementById("form");
const formError = document.getElementById("form-error");

let store = {
  city: DEFAULT_CITY,
  temperature: 0,
  observationTime: "00:00",
  isDay: true,
  description: "",
  weatherCode: 0,
  properties: {},
};

// WMO weather codes -> text + icon (https://open-meteo.com/en/docs)
const getWeatherInfo = (code) => {
  if (code === 0) return { text: "Clear sky", icon: "sunny.png" };
  if (code === 1) return { text: "Mainly clear", icon: "partly.png" };
  if (code === 2) return { text: "Partly cloudy", icon: "partly.png" };
  if (code === 3) return { text: "Overcast", icon: "cloud.png" };
  if (code === 45 || code === 48) return { text: "Fog", icon: "fog.png" };
  if (code >= 51 && code <= 57) return { text: "Drizzle", icon: "cloud.png" };
  if (code >= 61 && code <= 67) return { text: "Rain", icon: "cloud.png" };
  if (code >= 71 && code <= 77) return { text: "Snow", icon: "cloud.png" };
  if (code >= 80 && code <= 82) return { text: "Rain showers", icon: "cloud.png" };
  if (code === 85 || code === 86) return { text: "Snow showers", icon: "cloud.png" };
  if (code >= 95) return { text: "Thunderstorm", icon: "cloud.png" };
  return { text: "Unknown", icon: "the.png" };
};

const findCity = async (name) => {
  const params = new URLSearchParams({ name, count: 1, language: "en" });
  const response = await fetch(`${GEOCODING_URL}?${params}`);
  if (!response.ok) throw new Error("Geocoding request failed");

  const data = await response.json();
  if (!data.results || data.results.length === 0) return null;
  return data.results[0];
};

const fetchWeather = async ({ latitude, longitude }) => {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "is_day",
      "weather_code",
      "cloud_cover",
      "pressure_msl",
      "wind_speed_10m",
      "visibility",
      "uv_index",
    ].join(","),
    timezone: "auto",
  });
  const response = await fetch(`${FORECAST_URL}?${params}`);
  if (!response.ok) throw new Error("Weather request failed");
  return response.json();
};

const updateStore = (city, data) => {
  const current = data.current;
  const weather = getWeatherInfo(current.weather_code);

  store = {
    ...store,
    city: city.name,
    temperature: Math.round(current.temperature_2m),
    observationTime: current.time.slice(11, 16),
    isDay: current.is_day === 1,
    description: weather.text,
    weatherCode: current.weather_code,
    properties: {
      cloudcover: {
        title: "cloud cover",
        value: `${current.cloud_cover}%`,
        icon: "cloud.png",
      },
      humidity: {
        title: "humidity",
        value: `${current.relative_humidity_2m}%`,
        icon: "humidity.png",
      },
      windSpeed: {
        title: "wind speed",
        value: `${Math.round(current.wind_speed_10m)} km/h`,
        icon: "wind.png",
      },
      pressure: {
        title: "pressure",
        value: `${Math.round(current.pressure_msl)} hPa`,
        icon: "gauge.png",
      },
      uvIndex: {
        title: "uv index",
        value: `${current.uv_index.toFixed(1)} / 11+`,
        icon: "uv-index.png",
      },
      visibility: {
        title: "visibility",
        value: `${(current.visibility / 1000).toFixed(1)} km`,
        icon: "visibility.png",
      },
    },
  };
};

// Returns true if the city was found and the weather was shown
const loadWeather = async (cityName) => {
  const city = await findCity(cityName);
  if (!city) return false;

  const data = await fetchWeather(city);
  updateStore(city, data);
  renderComponent();
  return true;
};

const renderProperty = (properties) => {
  return Object.values(properties)
    .map(({ title, value, icon }) => {
      return `<div class="property">
              <div class="property-icon">
                <img src="./img/icons/${icon}" alt="${title}">
              </div>
              <div class="property-info">
                <div class="property-info__value">${value}</div>
                <div class="property-info__description">${title}</div>
              </div>
            </div>`;
    })
    .join("");
};

const markup = () => {
  const { city, description, observationTime, temperature, isDay, weatherCode, properties } =
    store;
  const containerClass = isDay ? "is-day" : "";
  const { icon } = getWeatherInfo(weatherCode);

  return `<div class="container ${containerClass}">
              <div class="top">
                <div class="city">
                  <div class="city-subtitle">Weather Today in</div>
                  <button type="button" class="city-title" id="city" title="Change city">
                    <span>${city}</span>
                  </button>
                </div>
                <div class="city-info">
                  <div class="top-left">
                    <img class="icon" src="./img/${icon}" alt="${description}" />
                    <div class="description">${description}</div>
                  </div>

                  <div class="top-right">
                    <div class="city-info__subtitle">as of ${observationTime}</div>
                    <div class="city-info__title">${temperature}°C</div>
                  </div>
                </div>
              </div>
            <div id="properties">${renderProperty(properties)}</div>
          </div>`;
};

const renderError = (message) => {
  root.innerHTML = `<div class="error-state">
      <p>${message}</p>
      <button type="button" class="form-submit" id="retry">Try again</button>
    </div>`;
  document.getElementById("retry").addEventListener("click", () => {
    root.innerHTML = '<div class="loader"></div>';
    init();
  });
};

const openPopup = () => {
  formError.textContent = "";
  popup.classList.add("active");
  textInput.focus();
};

const closePopup = () => {
  popup.classList.remove("active");
};

const renderComponent = () => {
  root.innerHTML = markup();
  document.getElementById("city").addEventListener("click", openPopup);
};

const handleSubmit = async (e) => {
  e.preventDefault();
  const value = textInput.value.trim();
  if (!value) return;

  formError.textContent = "";
  try {
    const found = await loadWeather(value);
    if (!found) {
      formError.textContent = `City "${value}" was not found. Check the spelling.`;
      return;
    }
    // Save only a city that really exists
    localStorage.setItem("query", value);
    textInput.value = "";
    closePopup();
  } catch (err) {
    formError.textContent = "No connection to the weather service. Try again.";
  }
};

const init = async () => {
  const savedCity = localStorage.getItem("query");
  try {
    const found = await loadWeather(savedCity || DEFAULT_CITY);
    if (!found) {
      // A bad saved value must not block the app forever
      localStorage.removeItem("query");
      await loadWeather(DEFAULT_CITY);
    }
  } catch (err) {
    renderError("Could not load the weather. Check your internet connection.");
  }
};

form.addEventListener("submit", handleSubmit);
closeButton.addEventListener("click", closePopup);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePopup();
});

init();

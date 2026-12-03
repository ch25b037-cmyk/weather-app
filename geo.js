const cityInput = document.querySelector("#city");
const searchButton = document.querySelector("#search");
const weatherPlace = document.querySelector("#weather-place");
const weatherDate = document.querySelector("#weather-date");
const weatherIcon = document.querySelector("#weather-icon");
const weatherTemperature = document.querySelector("#weather-temperature");
const weatherCondition = document.querySelector("#weather-condition");
const weatherMessage = document.querySelector("#weather-message");

const precipitation = document.querySelector('#precipitation')
const humidity = document.querySelector('#humidity')
const wind = document.querySelector('#wind')
const apparentTemparature = document.querySelector('#apparentTemparature')


const dailyForecastList = document.querySelector("#daily-forecast-list");
const hourlyForecastList = document.querySelector("#hourly-forecaster");
const dropdownDays = document.querySelector("#dropdown-days");
const unitsButton = document.querySelector("#units");
const unitsPanel = document.querySelector("#units-panel");
const switchUnitsButton = document.querySelector("#switch-units");
let currentForecast = null;
let currentCity = null;

function getWeatherPresentation(code) {
  if ([0].includes(code)) return { label: "Clear sky", icon: "sunny" };
  if ([1, 2].includes(code)) return { label: "Partly cloudy", icon: "partly-cloudy" };
  if ([3].includes(code)) return { label: "Overcast", icon: "overcast" };
  if ([45, 48].includes(code)) return { label: "Fog", icon: "fog" };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: "Drizzle", icon: "drizzle" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: "Rain", icon: "rain" };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: "Snow", icon: "snow" };
  if ([95, 96, 99].includes(code)) return { label: "Thunderstorm", icon: "storm" };
  return { label: "Current conditions", icon: "partly-cloudy" }; 
}

function renderHourlyForecast(forecast, selectedDate) {
  const { time, temperature_2m, weather_code } = forecast.hourly;
  const temperatureUnit = forecast.hourly_units.temperature_2m;
  hourlyForecastList.replaceChildren();

  const currentTime = forecast.current.time;
  const startTime =
    selectedDate === currentTime.slice(0, 10)
      ? currentTime
      : `${selectedDate}T00:00`;
  const startIndex = time.findIndex(
    (hourTime) =>
      hourTime.slice(0, 10) === selectedDate && hourTime >= startTime
  );
  if (startIndex === -1) return;

  const endIndex = Math.min(startIndex + 10, time.length);
  for (let i = startIndex; i < endIndex; i++) {
    const condition = getWeatherPresentation(weather_code[i]);
    const card = document.createElement("article");
    card.className = "hourly-card";

    const hour = document.createElement("p");
    const [hours, minutes] = time[i].slice(11, 16).split(":").map(Number);
    hour.textContent = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2000, 0, 1, hours, minutes)));

    const icon = document.createElement("img");
    icon.src = `assets/images/icon-${condition.icon}.webp`;
    icon.alt = condition.label;

    const temperature = document.createElement("span");
    temperature.textContent = `${temperature_2m[i]}${temperatureUnit}`;

    card.append(hour, icon, temperature);
    hourlyForecastList.append(card);
  }
}

function setHourlyForecastDay(forecast) {
  const today = forecast.current.time.slice(0, 10);
  dropdownDays.replaceChildren();

  for (const date of forecast.daily.time) {
    const option = document.createElement("option");
    option.value = date;
    option.textContent =
      date === today
        ? "Today"
        : new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            timeZone: "UTC",
          }).format(new Date(`${date}T00:00:00Z`));
    dropdownDays.append(option);
  }

  dropdownDays.value = today;
  renderHourlyForecast(forecast, today);
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather service returned HTTP ${response.status}`);
  }
  return response.json();
}

async function loadForecastForCity(city) {
  const forecastParams = new URLSearchParams({
    latitude: city.latitude,
    longitude: city.longitude,
    daily: ["temperature_2m_max", "temperature_2m_min", "weather_code"],
    hourly: ["temperature_2m", "relative_humidity_2m", "apparent_temperature", "precipitation_probability", "precipitation", "weather_code"],
    current: ["temperature_2m", "apparent_temperature", "relative_humidity_2m", "precipitation", "weather_code", "wind_speed_10m"],
    timezone: "auto",
    temperature_unit: document.querySelector('input[name="temperature"]:checked').value,
    wind_speed_unit: document.querySelector('input[name="wind-speed"]:checked').value,
    precipitation_unit: document.querySelector('input[name="precipitation"]:checked').value,
  });
  const forecast = await getJson(
    `https://api.open-meteo.com/v1/forecast?${forecastParams}`
  );
  const temperature = forecast.current?.temperature_2m;
  if (!Number.isFinite(temperature)) {
    throw new Error(`Current temperature is unavailable for ${city.name}.`);
  }

  currentForecast = forecast;
  const place = [city.name, city.country].filter(Boolean).join(", ");
  precipitation.textContent = `${forecast.current.precipitation}${forecast.current_units.precipitation}`;
  apparentTemparature.textContent = `${forecast.current.apparent_temperature}${forecast.current_units.apparent_temperature}`;
  wind.textContent = `${forecast.current.wind_speed_10m}${forecast.current_units.wind_speed_10m}`;
  humidity.textContent = `${forecast.current.relative_humidity_2m}${forecast.current_units.relative_humidity_2m}`;

  const presentation = getWeatherPresentation(forecast.current.weather_code);
  weatherPlace.textContent = place;
  weatherDate.textContent = new Intl.DateTimeFormat("en-US", {
    timeZone: forecast.timezone,
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
  weatherTemperature.textContent = `${temperature}${forecast.current_units.temperature_2m}`;
  weatherIcon.src = `assets/images/icon-${presentation.icon}.webp`;
  weatherCondition.textContent = presentation.label;

  dailyForecastList.replaceChildren();
  const daily = forecast.daily;
  const temperatureUnit = forecast.daily_units.temperature_2m_max;

  for (let i = 0; i < daily.time.length; i++) {
    const date = daily.time[i];
    const dayLabel =
      date === forecast.current.time.slice(0, 10)
        ? "Today"
        : new Intl.DateTimeFormat("en-US", {
            weekday: "short",
            timeZone: "UTC",
          }).format(new Date(`${date}T00:00:00Z`));
    const condition = getWeatherPresentation(daily.weather_code[i]);

    const card = document.createElement("article");
    card.className = "daily-card";
    const day = document.createElement("h3");
    day.textContent = dayLabel;
    const icon = document.createElement("img");
    icon.src = `assets/images/icon-${condition.icon}.webp`;
    icon.alt = condition.label;
    const description = document.createElement("p");
    description.textContent = condition.label;
    const temperatures = document.createElement("div");
    temperatures.className = "daily-card__temperatures";
    const high = document.createElement("span");
    high.textContent = `${daily.temperature_2m_max[i]}${temperatureUnit}`;
    const low = document.createElement("span");
    low.textContent = `${daily.temperature_2m_min[i]}${temperatureUnit}`;

    temperatures.append(high, low);
    card.append(day, icon, description, temperatures);
    dailyForecastList.append(card);
  }

  setHourlyForecastDay(forecast);
}

async function showCurrentWeather() {
  if (searchButton.disabled) return;
  const cityName = cityInput.value.trim();
  if (!cityName) {
    weatherMessage.textContent = "Enter a city or place.";
    cityInput.focus();
    return;
  }

  searchButton.disabled = true;
  weatherMessage.textContent = `Searching for ${cityName}…`;
  try {
    const searchParams = new URLSearchParams({ name: cityName, count: 1 });
    const locations = await getJson(
      `https://geocoding-api.open-meteo.com/v1/search?${searchParams}`
    );
    const city = locations.results?.[0];
    if (!city) {
      weatherMessage.textContent = `No locations found for ${cityName}.`;
      return;
    }

    currentCity = city;
    await loadForecastForCity(city);
    weatherMessage.textContent = "";
  } catch (error) {
    console.error(error);
    weatherMessage.textContent = "Couldn’t load the weather. Please try again.";
  } finally {
    searchButton.disabled = false;
  }

  
}

async function refreshForecastForCurrentCity() {
  if (!currentCity || searchButton.disabled) return;

  searchButton.disabled = true;
  weatherMessage.textContent = "Updating units…";
  try {
    await loadForecastForCity(currentCity);
    weatherMessage.textContent = "";
  } catch (error) {
    console.error(error);
    weatherMessage.textContent = "Couldn’t update the units. Please try again.";
  } finally {
    searchButton.disabled = false;
  }
}

function updateSwitchUnitsLabel() {
  const imperialSelected =
    document.querySelector("#fahrenheit").checked &&
    document.querySelector("#mph").checked &&
    document.querySelector("#inches").checked;
  switchUnitsButton.textContent = imperialSelected
    ? "Switch to Metric"
    : "Switch to Imperial";
}

unitsButton.addEventListener("click", () => {
  unitsPanel.hidden = !unitsPanel.hidden;
  unitsButton.setAttribute("aria-expanded", String(!unitsPanel.hidden));
});

switchUnitsButton.addEventListener("click", () => {
  const switchToImperial = document.querySelector("#celsius").checked;
  document.querySelector("#celsius").checked = !switchToImperial;
  document.querySelector("#fahrenheit").checked = switchToImperial;
  document.querySelector("#kmph").checked = !switchToImperial;
  document.querySelector("#mph").checked = switchToImperial;
  document.querySelector("#millimeters").checked = !switchToImperial;
  document.querySelector("#inches").checked = switchToImperial;
  updateSwitchUnitsLabel();
  refreshForecastForCurrentCity();
});

document
  .querySelectorAll('input[name="temperature"], input[name="wind-speed"], input[name="precipitation"]')
  .forEach((input) => {
    input.addEventListener("change", () => {
      updateSwitchUnitsLabel();
      refreshForecastForCurrentCity();
    });
  });

dropdownDays.addEventListener("change", () => {
  if (currentForecast) {
    renderHourlyForecast(currentForecast, dropdownDays.value);
  }
});

if (cityInput.form) {
  cityInput.form.addEventListener("submit", (event) => {
    event.preventDefault();
    showCurrentWeather();
  });
} else {
  searchButton.addEventListener("click", showCurrentWeather);
  cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      showCurrentWeather();
    }
  });
}

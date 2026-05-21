document.addEventListener("DOMContentLoaded", () => {
  const cityInput = document.getElementById("city-input");
  const getWeatherBtn = document.getElementById("get-weather-btn");
  const weatherinfo = document.getElementById("weather-info");
  const cityNameDisplay = document.getElementById("city-name");
  const temperatureDisplay = document.getElementById("temperature");
  const descriptionDisplay = document.getElementById("description");
  const errorMessage = document.getElementById("error-message");
  const hourlyForecast = document.getElementById("hourly-forecast");
  const dailyForecast = document.getElementById("daily-forecast");
  const aqiDisplay = document.getElementById("aqi-display");
  const aiSummaryDisplay = document.getElementById("ai-summary");
  const cityChipsContainer = document.getElementById("city-chips");

  const API_KEY = "ce6c9c9b26100ce05ffcbf9964c2f4fc";

  // Unit toggle
  let currentUnit = localStorage.getItem("tempUnit") || "C";
  const celsiusBtn = document.getElementById("celsius-btn");
  const fahrenheitBtn = document.getElementById("fahrenheit-btn");

  // Temperature conversion utilities
  const convertTemp = (celsius, unit) => {
    return unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
  };

  const formatTemp = (celsius, unit) => {
    const temp = convertTemp(celsius, unit);
    return Math.round(temp);
  };

  const getUnit = () => (currentUnit === "F" ? "°F" : "°C");

  // Unit toggle handlers
  const updateUnitButtons = () => {
    if (currentUnit === "C") {
      celsiusBtn.classList.add("active");
      fahrenheitBtn.classList.remove("active");
    } else {
      celsiusBtn.classList.remove("active");
      fahrenheitBtn.classList.add("active");
    }
  };

  celsiusBtn.addEventListener("click", () => {
    currentUnit = "C";
    localStorage.setItem("tempUnit", "C");
    updateUnitButtons();
    if (cityNameDisplay.textContent) refreshCurrentWeather();
  });

  fahrenheitBtn.addEventListener("click", () => {
    currentUnit = "F";
    localStorage.setItem("tempUnit", "F");
    updateUnitButtons();
    if (cityNameDisplay.textContent) refreshCurrentWeather();
  });

  updateUnitButtons();

  // City recents - track in localStorage
  const loadCityRecents = () => {
    const recents = JSON.parse(localStorage.getItem("cityRecents")) || [];
    return recents;
  };

  const saveCityRecent = (city) => {
    let recents = loadCityRecents();
    recents = recents.filter((c) => c.toLowerCase() !== city.toLowerCase());
    recents.unshift(city);
    recents = recents.slice(0, 5); // keep last 5
    localStorage.setItem("cityRecents", JSON.stringify(recents));
    renderCityChips();
  };

  const renderCityChips = () => {
    const recents = loadCityRecents();
    cityChipsContainer.innerHTML = "";

    recents.forEach((city) => {
      const chip = document.createElement("button");
      chip.className = "city-chip";
      chip.textContent = city;
      chip.addEventListener("click", () => {
        cityInput.value = city;
        searchWeather();
      });
      cityChipsContainer.appendChild(chip);
    });
  };

  renderCityChips();

  // AQI level mapping
  const AQI_LEVELS = {
    1: { label: "Good", color: "#4CAF50" },
    2: { label: "Fair", color: "#8BC34A" },
    3: { label: "Moderate", color: "#FFC107" },
    4: { label: "Poor", color: "#FF9800" },
    5: { label: "Very Poor", color: "#F44336" },
  };

  // AI Insight Generator (mock logic)
  const generateAIInsight = (weatherData, forecastData) => {
    const { main, weather, wind } = weatherData;
    const description = weather[0].main;
    const temp = main.temp;
    const humidity = main.humidity;
    const windSpeed = wind.speed;

    let insight = "";

    // Smart insights based on weather conditions
    if (description.includes("Rain")) {
      insight = `💧 Rain expected—${temp > 15 ? "bring light clothing" : "bundle up and take an umbrella"}. Humidity is ${humidity}%.`;
    } else if (description.includes("Cloud")) {
      insight = `☁️ Mostly cloudy with ${temp}°${currentUnit}. Perfect day for outdoor activities with moderate UV exposure.`;
    } else if (description.includes("Clear") || description.includes("Sunny")) {
      insight = `☀️ Clear skies ahead! With temp at ${temp}°${currentUnit}, it's ideal weather—don't forget sunscreen (UV strong).`;
    } else if (description.includes("Snow")) {
      insight = `❄️ Snow expected. Stay warm and safe—visibility may be reduced. Wind speed: ${windSpeed.toFixed(1)} km/h.`;
    } else if (description.includes("Thunderstorm")) {
      insight = `⚡ Severe thunderstorms possible. Avoid outdoor activities and stay indoors for safety.`;
    } else {
      insight = `🌤️ ${description} conditions. Temp: ${temp}°${currentUnit}, Wind: ${windSpeed.toFixed(1)} km/h, Humidity: ${humidity}%.`;
    }

    return insight;
  };

  const searchWeather = async () => {
    const city = cityInput.value.trim();
    if (!city) return;

    try {
      const weatherData = await fetchWeatherData(city);
      const forecastData = await fetchForecastData(city);
      const aqiData = await fetchAQIData(
        weatherData.coord.lat,
        weatherData.coord.lon,
      );

      saveCityRecent(city);
      displayWeatherData(weatherData);
      displayHourlyForecast(forecastData);
      displayDailyForecast(forecastData);
      displayAQI(aqiData);
      displayAIInsight(weatherData, forecastData);

      weatherinfo.classList.remove("hidden");
      errorMessage.classList.add("hidden");
      cityInput.value = "";
    } catch (error) {
      showError();
    }
  };

  getWeatherBtn.addEventListener("click", searchWeather);
  cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") searchWeather();
  });

  async function fetchWeatherData(city) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("City Not Found");
    }
    return await response.json();
  }

  async function fetchForecastData(city) {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Forecast data not available");
    }
    return await response.json();
  }

  async function fetchAQIData(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("AQI data not available");
    }
    return await response.json();
  }

  let lastWeatherData = null;

  function displayWeatherData(data) {
    lastWeatherData = data;
    const { name, main, weather, sys } = data;

    cityNameDisplay.textContent = name;
    temperatureDisplay.textContent = `${formatTemp(main.temp, currentUnit)}${getUnit()}`;
    descriptionDisplay.textContent = `${weather[0].description}`;

    // Detailed metrics
    document.getElementById("feels-like").textContent =
      `${formatTemp(main.feels_like, currentUnit)}${getUnit()}`;
    document.getElementById("humidity").textContent = `${main.humidity}%`;
    document.getElementById("humidity-detailed").textContent =
      `${main.humidity}%`;
    document.getElementById("wind-speed").textContent =
      `${(data.wind.speed * 3.6).toFixed(1)} km/h`;

    // Mock UV Index (0-11 scale)
    const uvIndex = Math.min(11, Math.max(0, main.temp / 10 + 2));
    document.getElementById("uv-index").textContent = uvIndex.toFixed(1);

    // Sunrise/Sunset
    const sunriseTime = new Date(sys.sunrise * 1000);
    document.getElementById("sunrise-time").textContent =
      sunriseTime.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
  }

  function refreshCurrentWeather() {
    if (lastWeatherData) {
      displayWeatherData(lastWeatherData);
    }
  }

  function displayHourlyForecast(data) {
    hourlyForecast.innerHTML = "";

    const hourlyData = data.list.slice(0, 8);

    hourlyData.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const time = date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      const temp = formatTemp(item.main.temp, currentUnit);
      const description = item.weather[0].description;

      const hourlyItem = document.createElement("div");
      hourlyItem.className = "hourly-item";
      hourlyItem.innerHTML = `
        <div class="time">${time}</div>
        <div class="temp">${temp}${getUnit()}</div>
        <div class="desc">${description}</div>
      `;
      hourlyForecast.appendChild(hourlyItem);
    });
  }

  function displayDailyForecast(data) {
    dailyForecast.innerHTML = "";

    const dailyMap = {};

    data.list.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const dateKey = date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });

      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = {
          temps: [item.main.temp],
          description: item.weather[0].description,
          date: dateKey,
        };
      } else {
        dailyMap[dateKey].temps.push(item.main.temp);
      }
    });

    const dailyArray = Object.values(dailyMap).slice(0, 5);

    dailyArray.forEach((day) => {
      const minTemp = formatTemp(Math.min(...day.temps), currentUnit);
      const maxTemp = formatTemp(Math.max(...day.temps), currentUnit);

      const dailyItem = document.createElement("div");
      dailyItem.className = "daily-item";
      dailyItem.innerHTML = `
        <div class="date">${day.date}</div>
        <div class="temp-range">
          <span class="max-temp">↑ ${maxTemp}${getUnit()}</span>
          <span class="min-temp">↓ ${minTemp}${getUnit()}</span>
        </div>
        <div class="desc">${day.description}</div>
      `;
      dailyForecast.appendChild(dailyItem);
    });
  }

  function displayAQI(data) {
    const aqi = data.list[0].main.aqi;
    const aqiInfo = AQI_LEVELS[aqi] || { label: "Unknown", color: "#999999" };
    const components = data.list[0].components;

    let aqiHTML = `
      <div style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">
        <span style="color: ${aqiInfo.color};">●</span> ${aqiInfo.label} (Level ${aqi}/5)
      </div>
    `;

    if (components) {
      aqiHTML += `
        <div style="font-size: 14px; color: #AAAAAA;">
          PM2.5: ${(components.pm2_5 || 0).toFixed(1)} µg/m³<br>
          PM10: ${(components.pm10 || 0).toFixed(1)} µg/m³<br>
          NO₂: ${(components.no2 || 0).toFixed(1)} µg/m³
        </div>
      `;
    }

    aqiDisplay.innerHTML = aqiHTML;
  }

  function displayAIInsight(weatherData, forecastData) {
    const insight = generateAIInsight(weatherData, forecastData);
    aiSummaryDisplay.textContent = insight;
  }

  function showError() {
    weatherinfo.classList.add("hidden");
    errorMessage.classList.remove("hidden");
  }
});

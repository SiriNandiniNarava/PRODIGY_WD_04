const API_KEY = 'AIzaSyCtKwevxUTIJhXBkGEy313RG4LyYMstCdw';
const WEATHER_BASE_URL = 'https://weather.googleapis.com/v1/currentConditions:lookup';
const GEOCODE_BASE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';

let currentCoords = null;
let currentUnit = 'METRIC';
let searchHistory = JSON.parse(localStorage.getItem('weatherSearchHistory')) || [];

const elements = {
    cityInput: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    locationBtn: document.getElementById('location-btn'),
    weatherDisplay: document.getElementById('weather-display'),
    loading: document.getElementById('loading'),
    errorMessage: document.getElementById('error-message'),
    errorText: document.getElementById('error-text'),
    cityName: document.getElementById('city-name'),
    dateString: document.getElementById('date-string'),
    weatherIcon: document.getElementById('weather-icon'),
    iconPlaceholder: document.getElementById('icon-placeholder'),
    currentTemp: document.getElementById('current-temp'),
    weatherDesc: document.getElementById('weather-desc'),
    feelsLike: document.getElementById('feels-like'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('wind-speed'),
    visibility: document.getElementById('visibility'),
    unitToggle: document.getElementById('toggle-units'),
    historyDropdown: document.getElementById('history-dropdown'),
    historyList: document.getElementById('history-list'),
    clearHistoryBtn: document.getElementById('clear-history'),
    app: document.getElementById('app')
};

function init() {
    updateDate();
    renderHistory();
    const savedUnit = localStorage.getItem('weatherUnit');
    if (savedUnit) {
        currentUnit = savedUnit;
        updateUnitUI();
    }
    getUserLocation();
    elements.searchBtn.addEventListener('click', () => {
        const city = elements.cityInput.value.trim();
        if (city) handleCitySearch(city);
    });
    elements.cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const city = elements.cityInput.value.trim();
            if (city) handleCitySearch(city);
        }
    });
    elements.locationBtn.addEventListener('click', getUserLocation);
    elements.unitToggle.addEventListener('click', toggleUnits);
    elements.cityInput.addEventListener('focus', () => {
        if (searchHistory.length > 0) elements.historyDropdown.classList.remove('hidden');
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrapper')) {
            elements.historyDropdown.classList.add('hidden');
        }
    });
    elements.clearHistoryBtn.addEventListener('click', clearHistory);
}

async function handleCitySearch(city) {
    if (API_KEY === 'YOUR_GOOGLE_API_KEY_HERE') {
        showError("Please add your Google Cloud API Key in script.js line 7.");
        return;
    }
    showLoading();
    try {
        const geoResponse = await fetch(`${GEOCODE_BASE_URL}?address=${encodeURIComponent(city)}&key=${API_KEY}`);
        const geoData = await geoResponse.json();
        if (geoData.status === 'OK') {
            const location = geoData.results[0].geometry.location;
            const formattedName = geoData.results[0].formatted_address;
            currentCoords = { lat: location.lat, lng: location.lng };
            await fetchWeather(currentCoords.lat, currentCoords.lng, formattedName);
            addToHistory(formattedName);
        } else {
            showError("City not found. Please try a different name.");
        }
    } catch (error) {
        showError("Search failed. Check your connection.");
        console.error(error);
    } finally {
        hideLoading();
    }
}

async function fetchWeather(lat, lng, cityName) {
    const url = `${WEATHER_BASE_URL}?key=${API_KEY}&location.latitude=${lat}&location.longitude=${lng}&unitsSystem=${currentUnit}`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (response.ok) {
            updateWeatherUI(data, cityName);
        } else {
            showError(data.error?.message || "Failed to fetch weather data.");
        }
    } catch (error) {
        showError("Weather service unavailable.");
        console.error(error);
    }
}

function getUserLocation() {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                currentCoords = { lat: latitude, lng: longitude };
                try {
                    const geoResponse = await fetch(`${GEOCODE_BASE_URL}?latlng=${latitude},${longitude}&key=${API_KEY}`);
                    const geoData = await geoResponse.json();
                    const name = geoData.status === 'OK' ? geoData.results[0].formatted_address : "Current Location";
                    await fetchWeather(latitude, longitude, name);
                } catch (e) {
                    await fetchWeather(latitude, longitude, "Current Location");
                } finally {
                    hideLoading();
                }
            },
            (error) => {
                console.warn("Geolocation failed.", error);
                hideLoading();
                showError("Location access denied. Please search manually.");
            }
        );
    }
}

function updateWeatherUI(data, cityName) {
    elements.errorMessage.classList.add('hidden');
    elements.weatherDisplay.classList.remove('hidden');
    elements.cityName.textContent = cityName;
    elements.currentTemp.textContent = `${Math.round(data.temperature.degrees)}°`;
    elements.weatherDesc.textContent = data.weatherCondition.description.text;
    elements.feelsLike.textContent = `${Math.round(data.feelsLikeTemperature.degrees)}°`;
    elements.humidity.textContent = `${data.relativeHumidity}%`;
    elements.windSpeed.textContent = `${data.wind.speed.value} ${data.wind.speed.unit === 'KILOMETERS_PER_HOUR' ? 'km/h' : 'mph'}`;
    elements.visibility.textContent = `${data.visibility.distance} ${data.visibility.unit === 'KILOMETERS' ? 'km' : 'mi'}`;
    const iconBase = data.weatherCondition.iconBaseUri;
    elements.weatherIcon.src = `${iconBase}.png`;
    elements.weatherIcon.classList.remove('hidden');
    elements.iconPlaceholder.classList.add('hidden');
    const type = data.weatherCondition.type.toLowerCase();
    document.body.className = '';
    document.body.classList.add(type);
    elements.historyDropdown.classList.add('hidden');
    elements.cityInput.value = '';
    updateDate();
}

function updateDate() {
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    elements.dateString.textContent = now.toLocaleDateString('en-US', options);
}

function showLoading() {
    elements.loading.classList.remove('hidden');
    elements.weatherDisplay.classList.add('hidden');
    elements.errorMessage.classList.add('hidden');
}

function hideLoading() {
    elements.loading.classList.add('hidden');
}

function showError(message) {
    elements.errorMessage.classList.remove('hidden');
    elements.errorText.textContent = message;
    elements.weatherDisplay.classList.add('hidden');
}

function toggleUnits() {
    currentUnit = currentUnit === 'METRIC' ? 'IMPERIAL' : 'METRIC';
    localStorage.setItem('weatherUnit', currentUnit);
    updateUnitUI();
    if (currentCoords) {
        fetchWeather(currentCoords.lat, currentCoords.lng, elements.cityName.textContent);
    }
}

function updateUnitUI() {
    if (currentUnit === 'METRIC') {
        elements.unitToggle.classList.remove('fahrenheit');
        document.getElementById('unit-c').classList.add('active');
        document.getElementById('unit-f').classList.remove('active');
    } else {
        elements.unitToggle.classList.add('fahrenheit');
        document.getElementById('unit-c').classList.remove('active');
        document.getElementById('unit-f').classList.add('active');
    }
}

function addToHistory(city) {
    if (!searchHistory.includes(city)) {
        searchHistory.unshift(city);
        if (searchHistory.length > 5) searchHistory.pop();
        localStorage.setItem('weatherSearchHistory', JSON.stringify(searchHistory));
        renderHistory();
    }
}

function renderHistory() {
    elements.historyList.innerHTML = '';
    searchHistory.forEach(city => {
        const li = document.createElement('li');
        li.textContent = city;
        li.addEventListener('click', () => handleCitySearch(city));
        elements.historyList.appendChild(li);
    });
}

function clearHistory() {
    searchHistory = [];
    localStorage.removeItem('weatherSearchHistory');
    renderHistory();
    elements.historyDropdown.classList.add('hidden');
}

init();

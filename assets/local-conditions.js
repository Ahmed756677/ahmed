const MINUTE = 60_000;
const LOCATION_TTL = 30 * MINUTE;
const WEATHER_TTL = 15 * MINUTE;
const MAX_WEATHER_AGE = 60 * MINUTE;
// The selected land cell can shift near coasts and the default global models
// include 25 km grids. Limit how far that cell may be from our requested point.
const MAX_GRID_DISTANCE_KM = 25;
const GEO_URL = "https://get.geojs.io/v1/ip/geo.json";

const countryNames = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
const temperatureFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
// Each WMO code has an English description, a daytime icon and an optional night icon.
const conditions = new Map([
  [0, ["Clear sky", "sun", "moon"]], [1, ["Mainly clear", "sun-cloud", "moon-cloud"]],
  [2, ["Partly cloudy", "sun-cloud", "moon-cloud"]], [3, ["Overcast", "cloud"]],
  [45, ["Fog", "fog"]], [48, ["Rime fog", "fog"]],
  [51, ["Light drizzle", "drizzle"]], [53, ["Drizzle", "drizzle"]], [55, ["Heavy drizzle", "drizzle"]],
  [56, ["Light freezing drizzle", "sleet"]], [57, ["Freezing drizzle", "sleet"]],
  [61, ["Light rain", "rain"]], [63, ["Rain", "rain"]], [65, ["Heavy rain", "rain"]],
  [66, ["Light freezing rain", "sleet"]], [67, ["Freezing rain", "sleet"]],
  [71, ["Light snow", "snow"]], [73, ["Snow", "snow"]], [75, ["Heavy snow", "snow"]], [77, ["Snow grains", "snow"]],
  [80, ["Light rain showers", "rain"]], [81, ["Rain showers", "rain"]], [82, ["Heavy rain showers", "rain"]],
  [85, ["Light snow showers", "snow"]], [86, ["Heavy snow showers", "snow"]],
  [95, ["Thunderstorm", "storm"]], [96, ["Thunderstorm with hail", "hail"]], [99, ["Thunderstorm with heavy hail", "hail"]],
]);

const rainCloud = "M6.5 14.5a4 4 0 1 1 .4-8A6 6 0 0 1 18 7.3a3.6 3.6 0 1 1 .2 7.2Z";
const lowCloud = "M7 20a3.6 3.6 0 1 1 .1-7.2 5.1 5.1 0 0 1 9.6-2 4.7 4.7 0 1 1 .3 9.2Z";
const iconPaths = {
  sun: "M16.2 12a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 1 1 8.4 0Z M12 2v2.3 M12 19.7V22 M2 12h2.3 M19.7 12H22 M5 5l1.6 1.6 M17.4 17.4 19 19 M19 5l-1.6 1.6 M6.6 17.4 5 19",
  moon: "M19.9 15.6A8.4 8.4 0 0 1 9 4.2a8.5 8.5 0 1 0 10.9 11.4Z",
  "sun-cloud": lowCloud + " M4.1 10.2a4.1 4.1 0 1 1 7.6-2.5 M8 1.5v1.3 M1.5 7.6h1.2 M3.1 3.1l1 1 M13 3.1l-1 1",
  "moon-cloud": lowCloud + " M5.4 11A6.1 6.1 0 0 1 9.7 2.3a5 5 0 0 0 4.8 5.9",
  cloud: "M6.5 18a4.5 4.5 0 1 1 .6-9A6.2 6.2 0 0 1 19 10a4 4 0 0 1-.4 8Z",
  fog: rainCloud + " M3 18h14 M7 21h14",
  drizzle: rainCloud + " M7.5 17.7v.4 M12 19.7v.4 M16.5 17.7v.4",
  rain: rainCloud + " M8.5 17.6 7 20.4 M13 18l-1.5 3 M17.5 17.6 16 20.4",
  sleet: rainCloud + " M8 17.5l-1.7 3 M13 18.8l1.8-1.8 1.8 1.8-1.8 1.8Z",
  snow: "M12 2v20 M3.4 7l17.2 10 M3.4 17 20.6 7 M9.4 3.7 12 6l2.6-2.3 M9.4 20.3 12 18l2.6 2.3 M4.1 10.3l2.7-1.2-.3-3 M17.5 17.9l-.3-3 2.7-1.2 M4.1 13.7l2.7 1.2-.3 3 M17.5 6.1l-.3 3 2.7 1.2",
  storm: rainCloud + " M12.7 16.3l-2.4 3.1h3.4l-2.4 3.1",
  hail: rainCloud + " M12.7 16.3l-2.4 3.1h3.4l-2.4 3.1 M6.2 18.4v.8 M17.8 19.5v.8",
};

function boundedNumber(input, minimum, maximum) {
  if (typeof input !== "number" && (typeof input !== "string" || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(input.trim()))) {
    return null;
  }
  const value = Number(input);
  return Number.isFinite(value) && value >= minimum && value <= maximum ? value : null;
}

function timeZone(value) {
  if (typeof value !== "string" || !/^(?:UTC|GMT|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(value)) return null;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function parseArea(data) {
  const countryCode = data?.country_code;
  if (typeof countryCode !== "string" || !/^[A-Z]{2}$/.test(countryCode) || countryCode === "ZZ") return null;
  const country = countryNames.of(countryCode);
  const zone = timeZone(data.timezone);
  if (!country || !zone) return null;

  // GeoJS documents English city names. Drop placeholders and non-Latin labels.
  const city = typeof data.city === "string" ? data.city.trim() : "";
  const namedCity = city.length <= 90 && /\p{Script=Latin}/u.test(city)
    && /^[\p{Script=Latin}\p{M}0-9 .'’()\-]+$/u.test(city) && !/^(unknown|none|null|undefined|n\/a)$/i.test(city);
  const latitude = boundedNumber(data.latitude, -90, 90);
  const longitude = boundedNumber(data.longitude, -180, 180);
  const radius = boundedNumber(data.accuracy, 0, 50);
  if (!namedCity || latitude === null || longitude === null || !radius) {
    return { country, zone };
  }

  const lat = Number(latitude.toFixed(2));
  const lon = Number(longitude.toFixed(2));
  return { city, country, zone, lat, lon, key: [countryCode, city, zone, lat, lon].join("|") };
}

function weatherUrl(area) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: area.lat, longitude: area.lon, current: "temperature_2m,weather_code,is_day",
    temperature_unit: "celsius", timeformat: "unixtime", timezone: "auto",
  });
  return url.href;
}

function nearbyWeatherCell(data, area) {
  const lat = boundedNumber(data.latitude, -90, 90);
  const lon = boundedNumber(data.longitude, -180, 180);
  if (lat === null || lon === null) return false;
  const radians = Math.PI / 180;
  const latDelta = (lat - area.lat) * radians;
  const lonDelta = ((lon - area.lon + 540) % 360 - 180) * radians;
  const haversine = Math.sin(latDelta / 2) ** 2 +
    Math.cos(area.lat * radians) * Math.cos(lat * radians) * Math.sin(lonDelta / 2) ** 2;
  const distanceKm = 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, haversine)));
  return distanceKm <= MAX_GRID_DISTANCE_KM;
}

export function parseWeather(data, area, now) {
  const units = data?.current_units;
  if (!area?.key || !units || units.temperature_2m !== "°C" || units.time !== "unixtime"
      || units.weather_code !== "wmo code" || units.is_day !== "" || timeZone(data.timezone) !== area.zone) return null;
  if (!nearbyWeatherCell(data, area)) return null;
  const current = data.current;
  if (!current || !Number.isSafeInteger(current.time) || !conditions.has(current.weather_code)
      || (current.is_day !== 0 && current.is_day !== 1)) return null;
  const validAt = current.time * 1000;
  const temperature = boundedNumber(current.temperature_2m, -100, 65);
  if (temperature === null || validAt > now || now - validAt > MAX_WEATHER_AGE) return null;
  const [condition, dayIcon, nightIcon = dayIcon] = conditions.get(current.weather_code);
  return { key: area.key, validAt, temperature, condition, icon: current.is_day ? dayIcon : nightIcon };
}

const clockFormatters = new Map();
function clockTime(now, zone) {
  if (!clockFormatters.has(zone)) {
    clockFormatters.set(zone, new Intl.DateTimeFormat("en-US-u-nu-latn", {
      hour: "numeric", minute: "2-digit", hour12: true, timeZone: zone,
    }));
  }
  return clockFormatters.get(zone).format(now);
}

export function describeConditions(area, weather, now, deviceZone, refreshFailed = false) {
  const zone = area?.zone || deviceZone;
  const place = area?.city ? `Near ${area.city}, ${area.country}` : area ? `Estimated area · ${area.country}` : "Local time";
  const result = { place, time: clockTime(now, zone), weather: "" };
  if (!weather || area?.key !== weather.key) return result;
  const age = now - weather.validAt;
  if (age < 0 || age > MAX_WEATHER_AGE) return result;
  result.weather = `${temperatureFormat.format(weather.temperature)}°C · ${weather.condition}`;
  result.icon = weather.icon;
  if (age >= WEATHER_TTL || refreshFailed) result.weather += ` · As of ${clockTime(weather.validAt, zone)}`;
  return result;
}

async function requestJson(url, { signal, timeoutMs }) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
    });
    if (!response.ok) {
      const error = new Error("Conditions service unavailable");
      if (response.status === 429 || response.status === 503) {
        const header = response.headers.get("Retry-After");
        const seconds = boundedNumber(header, 0, Number.MAX_SAFE_INTEGER / 1000);
        const until = seconds !== null ? Date.now() + seconds * 1000 : Date.parse(header);
        error.retryAt = Number.isFinite(until) ? until : Date.now() + WEATHER_TTL;
      }
      throw error;
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}

// Keep one coarse area and its last model reading in this page's memory.
// Each request chain belongs to a connection generation, even when a transport ignores abort.
export function createConditions({ request = requestJson, now = Date.now, deviceZone, render }) {
  let area = null;
  let weather = null;
  let nextGeo = 0;
  let nextWeather = 0;
  let weatherKey = "";
  let geoLimitedUntil = 0;
  let weatherLimitedUntil = 0;
  let weatherFailed = false;
  let active = null;
  const paint = () => render(describeConditions(area, weather, now(), deviceZone, weatherFailed));

  function invalidate() {
    active?.controller.abort();
    active = null;
    area = null;
    nextGeo = 0;
    paint();
  }

  async function update(signal) {
    if (now() >= nextGeo) {
      area = null;
      paint();
      if (now() < geoLimitedUntil) return;
      try {
        const data = await request(GEO_URL, { signal, timeoutMs: 4000 });
        if (signal.aborted) return;
        area = parseArea(data);
        nextGeo = now() + (area ? LOCATION_TTL : WEATHER_TTL);
      } catch (error) {
        if (signal.aborted) return;
        geoLimitedUntil = error?.retryAt || 0;
        nextGeo = Math.max(now() + WEATHER_TTL, geoLimitedUntil);
      }
      paint();
    }
    if (!area?.key || now() < weatherLimitedUntil) return;
    if (area.key === weatherKey && now() < nextWeather) return;
    weatherKey = area.key;
    nextWeather = 0;
    try {
      const data = await request(weatherUrl(area), { signal, timeoutMs: 5000 });
      if (signal.aborted) return;
      const reading = parseWeather(data, area, now());
      if (reading) weather = reading;
      weatherFailed = !reading;
    } catch (error) {
      if (signal.aborted) return;
      weatherLimitedUntil = error?.retryAt || 0;
      weatherFailed = true;
    }
    nextWeather = Math.max(now() + WEATHER_TTL, weatherLimitedUntil);
    paint();
  }

  function refresh() {
    paint();
    if (active) return active.promise;
    const controller = new AbortController();
    const flight = { controller };
    active = flight;
    flight.promise = update(controller.signal).finally(() => {
      if (active === flight) active = null;
    });
    return flight.promise;
  }

  return { invalidate, refresh, paint };
}

export function initLocalConditions() {
  const strip = document.querySelector("#local-conditions");
  if (!strip) return;
  const place = strip.querySelector("#local-place");
  const clock = strip.querySelector("#local-time");
  const weather = strip.querySelector("#local-weather");
  const credit = strip.querySelector("#weather-credit");
  const icon = strip.querySelector("#weather-icon");
  let previousIcon;
  if (!place || !clock || !weather || !credit) return;
  try { localStorage.removeItem("geoWxCache_v2"); } catch { /* Old-cache cleanup is optional. */ }
  const deviceZone = timeZone(new Intl.DateTimeFormat("en").resolvedOptions().timeZone) || "UTC";
  const controller = createConditions({
    deviceZone,
    render(view) {
      place.hidden = false;
      place.textContent = view.place;
      clock.textContent = view.time;
      clock.dateTime = new Date().toISOString();
      weather.textContent = view.weather;
      weather.hidden = credit.hidden = !view.weather;
      if (icon && view.icon !== previousIcon) {
        previousIcon = view.icon;
        icon.toggleAttribute("hidden", !view.icon);
        if (view.icon) {
          const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
          path.setAttribute("d", iconPaths[view.icon]);
          icon.replaceChildren(path);
        } else {
          icon.replaceChildren();
        }
      }
      strip.hidden = false;
    },
  });
  function refreshVisible() {
    if (document.hidden) return;
    if (navigator.onLine === false) controller.paint();
    else controller.refresh();
  }
  function changeNetwork() {
    controller.invalidate();
    refreshVisible();
  }
  function offline() { controller.invalidate(); }
  controller.paint();
  refreshVisible();
  const interval = setInterval(refreshVisible, 15_000);
  document.addEventListener("visibilitychange", refreshVisible);
  window.addEventListener("online", changeNetwork);
  window.addEventListener("offline", offline);
  // Browsers may report a network handoff without an intervening offline event.
  // Ignore bandwidth-only updates, which often fire while loading a single page.
  const connection = navigator.connection;
  let connectionType = connection?.type;
  function connectionChanged() {
    if (connection?.type !== connectionType) {
      connectionType = connection.type;
      changeNetwork();
    }
  }
  connection?.addEventListener("change", connectionChanged);
  return () => {
    clearInterval(interval);
    document.removeEventListener("visibilitychange", refreshVisible);
    window.removeEventListener("online", changeNetwork);
    window.removeEventListener("offline", offline);
    connection?.removeEventListener("change", connectionChanged);
    controller.invalidate();
  };
}

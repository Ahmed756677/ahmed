import test from "node:test";
import assert from "node:assert/strict";
import { createConditions, describeConditions, parseArea, parseWeather } from "../assets/local-conditions.js";

const MINUTE = 60_000;
const START = Date.UTC(2026, 5, 1, 12);
const london = {
  city: "London", country_code: "GB", latitude: "51.5074", longitude: "-0.1278",
  accuracy: 20, timezone: "Europe/London",
};
const riyadh = {
  city: "Riyadh", country_code: "SA", latitude: 24.71, longitude: 46.68,
  accuracy: 35, timezone: "Asia/Riyadh",
};
function model(zone, validAt = START, temperature = 0) {
  const city = zone === riyadh.timezone ? riyadh : london;
  return {
    timezone: zone, latitude: Number(city.latitude), longitude: Number(city.longitude),
    current: { time: validAt / 1000, temperature_2m: temperature, weather_code: 2, is_day: 1 },
    current_units: { time: "unixtime", temperature_2m: "°C", weather_code: "wmo code", is_day: "" },
  };
}

function harness(handler) {
  const state = { now: START, calls: [], views: [] };
  const control = createConditions({
    now: () => state.now,
    deviceZone: "UTC",
    render: view => state.views.push(view),
    request(url, options) {
      const endpoint = new URL(url);
      state.calls.push(endpoint);
      return handler(endpoint, options, state);
    },
  });
  return { ...control, state, last: () => state.views.at(-1) };
}

test("coordinates and radius are checked before coercion, and genuine zero survives", () => {
  for (const invalid of [null, undefined, "", "   ", "0x0", false, true, [], {}, NaN, Infinity, 90.001, -90.001]) {
    assert.equal(parseArea({ ...london, latitude: invalid }).key, undefined, String(invalid));
  }
  for (const invalid of [null, "", 180.01, -180.01]) {
    assert.equal(parseArea({ ...london, longitude: invalid }).key, undefined);
  }
  for (const invalid of [null, "", false, -1, 0, 50.01, Infinity]) {
    assert.equal(parseArea({ ...london, accuracy: invalid }).key, undefined);
  }
  const result = parseArea({ ...london, latitude: 0, longitude: "0.00", accuracy: "50" });
  assert.equal(result.lat, 0);
  assert.equal(result.lon, 0);
  assert.ok(result.key);
});

test("unsupported country or time zone cannot label a device clock; country alone cannot trigger weather", () => {
  for (const country_code of ["ZZ", "QQ", "UK!", "", false, null]) {
    assert.equal(parseArea({ ...london, country_code }), null);
  }
  for (const timezone of ["", "GMT+8", "+04:00", "Unknown/City", null, false]) {
    assert.equal(parseArea({ ...london, timezone }), null);
  }
  for (const city of ["", "الرياض", "Unknown", "<script>", "Line\nBreak", "city_404", false]) {
    assert.deepEqual(parseArea({ ...london, city }), { country: "United Kingdom", zone: "Europe/London" });
  }
  assert.deepEqual(parseArea({ country_code: "GB", timezone: "Europe/London" }), {
    country: "United Kingdom", zone: "Europe/London",
  });
});

test("retain only the rounded area and verified English labels even when provider sends other fields", () => {
  const result = parseArea({ ...london, ip: "never-store-this", organization_name: "sample",
    country: "المملكة المتحدة" });
  assert.deepEqual(result, {
    city: "London", country: "United Kingdom", zone: "Europe/London", lat: 51.51, lon: -0.13,
    key: "GB|London|Europe/London|51.51|-0.13",
  });
});

test("weather accepts zero and negatives, with recognized units, comparable time zone and model-valid time", () => {
  const area = parseArea(london);
  const source = model(area.zone);
  assert.equal(parseWeather(source, area, START).temperature, 0);
  assert.equal(parseWeather(model(area.zone, START, -4.2), area, START).temperature, -4.2);
  for (const temperature of [" ", true, null, NaN, Infinity, -101, 66]) {
    assert.equal(parseWeather(model(area.zone, START, temperature), area, START), null);
  }
  for (const [field, value] of Object.entries({
    time: "iso8601", temperature_2m: "°F", weather_code: "", is_day: "seconds",
  })) {
    assert.equal(parseWeather({ ...source, current_units: { ...source.current_units, [field]: value } }, area, START), null);
  }
  assert.equal(parseWeather(model("Asia/Riyadh"), area, START), null);
  for (const current of [{ weather_code: 7 }, { is_day: true }, { time: null }, { time: START },
    { time: (START + MINUTE) / 1000 }, { time: (START - 61 * MINUTE) / 1000 }]) {
    assert.equal(parseWeather({ ...source, current: { ...source.current, ...current } }, area, START), null);
  }
});

test("London accepts a neighboring model cell and rejects Edinburgh in the same time zone", async () => {
  const area = parseArea(london);
  const nearby = { ...model(area.zone), latitude: 51.55, longitude: -0.18 };
  assert.ok(parseWeather(nearby, area, START));
  const edinburgh = { ...nearby, latitude: 55.9533, longitude: -3.1883 };
  const h = harness(url => url.hostname === "get.geojs.io" ? london : edinburgh);
  await h.refresh();
  assert.deepEqual(h.last(), { place: "Near London, United Kingdom", time: "1:00 PM", weather: "" });
});

test("every supported weather code has an icon, with distinct daylight and nighttime skies", () => {
  const groups = [
    [[0], "sun", "moon"], [[1, 2], "sun-cloud", "moon-cloud"], [[3], "cloud"],
    [[45, 48], "fog"], [[51, 53, 55], "drizzle"], [[56, 57, 66, 67], "sleet"],
    [[61, 63, 65, 80, 81, 82], "rain"], [[71, 73, 75, 77, 85, 86], "snow"],
    [[95], "storm"], [[96, 99], "hail"],
  ];
  const area = parseArea(london);
  for (const [codes, day, night = day] of groups) {
    for (const code of codes) {
      for (const daylight of [0, 1]) {
        const sample = model(area.zone);
        sample.current.weather_code = code;
        sample.current.is_day = daylight;
        const reading = parseWeather(sample, area, START);
        assert.equal(reading.icon, daylight ? day : night, `WMO ${code}, daylight ${daylight}`);
        assert.equal(describeConditions(area, reading, START, "UTC").icon, reading.icon);
      }
    }
  }
});

test("model-cell coordinates must be present and valid, including genuine zero", () => {
  const area = parseArea({ ...london, latitude: 0, longitude: 0 });
  const cell = { ...model(area.zone), latitude: 0, longitude: 0 };
  assert.ok(parseWeather(cell, area, START));
  for (const key of ["latitude", "longitude"]) {
    const missing = { ...cell };
    delete missing[key];
    assert.equal(parseWeather(missing, area, START), null);
    for (const value of [null, true, "", " ", Infinity, NaN, key === "latitude" ? 90.01 : 180.01]) {
      assert.equal(parseWeather({ ...cell, [key]: value }, area, START), null);
    }
  }
  // One degree of latitude spans approximately 111 km.
  assert.ok(parseWeather({ ...cell, latitude: 0.22 }, area, START));
  assert.equal(parseWeather({ ...cell, latitude: 0.23 }, area, START), null);
});

test("model-cell proximity wraps across the antimeridian", () => {
  const area = parseArea({ ...london, latitude: -16.5, longitude: 179.98 });
  const cell = { ...model(area.zone), latitude: -16.5, longitude: -179.99 };
  assert.ok(parseWeather(cell, area, START));
  assert.equal(parseWeather({ ...cell, longitude: -177 }, area, START), null);
});

test("DST, English numerals, fallback clock, stale timestamp and exact area-key matching", () => {
  const area = parseArea(london);
  const weather = parseWeather(model(area.zone), area, START);
  const displayed = describeConditions(area, weather, START, "Asia/Riyadh");
  assert.equal(displayed.time, "1:00 PM");
  assert.equal(displayed.weather, "0°C · Partly cloudy");
  assert.equal(describeConditions(area, null, Date.UTC(2026, 0, 1, 12), "Asia/Riyadh").time, "12:00 PM");
  assert.deepEqual(describeConditions(null, weather, START, "Asia/Riyadh"),
    { place: "Local time", time: "3:00 PM", weather: "" });
  assert.match(describeConditions(area, weather, START + 60 * MINUTE, "UTC").weather, /As of 1:00 PM$/);
  assert.equal(describeConditions(area, weather, START + 60 * MINUTE + 1, "UTC").weather, "");
  assert.equal(describeConditions(parseArea(riyadh), weather, START, "UTC").weather, "");
});

test("first paint uses device time; weather request uses the accepted rounded coordinates", async () => {
  const h = harness((url, options) => {
    if (url.hostname === "get.geojs.io") {
      assert.equal(options.timeoutMs, 4000);
      return london;
    }
    assert.equal(url.hostname, "api.open-meteo.com");
    assert.equal(url.searchParams.get("latitude"), "51.51");
    assert.equal(url.searchParams.get("longitude"), "-0.13");
    assert.equal(url.searchParams.get("timezone"), "auto");
    assert.equal(url.searchParams.get("timeformat"), "unixtime");
    assert.equal(url.searchParams.get("temperature_unit"), "celsius");
    return model(london.timezone);
  });
  const flight = h.refresh();
  assert.equal(h.last().place, "Local time");
  assert.equal(h.refresh(), flight);
  await flight;
  assert.equal(h.last().place, "Near London, United Kingdom");
  assert.equal(h.last().weather, "0°C · Partly cloudy");
  assert.equal(h.state.calls.length, 2);
});

test("location and weather refresh independently at 30 and 15 minutes and in-flight work is shared", async () => {
  const h = harness((url, _, state) => url.hostname === "get.geojs.io" ? london : model(london.timezone, state.now));
  await h.refresh();
  for (const minutes of [5, 14, 15, 29, 30]) {
    h.state.now = START + minutes * MINUTE;
    await h.refresh();
  }
  assert.deepEqual(h.state.calls.map(call => call.hostname), [
    "get.geojs.io", "api.open-meteo.com", "api.open-meteo.com", "get.geojs.io", "api.open-meteo.com",
  ]);
});

test("a wide network radius, country-only data or an outage preserves a usable clock", async () => {
  for (const result of [{ ...london, accuracy: 150 }, { country_code: "GB", timezone: "Europe/London" }, null]) {
    const h = harness(() => {
      if (!result) throw new Error("Offline");
      return result;
    });
    await h.refresh();
    assert.equal(h.state.calls.length, 1);
    assert.equal(h.last().weather, "");
    assert.equal(h.last().place, result ? "Estimated area · United Kingdom" : "Local time");
    assert.equal(h.last().time, result ? "1:00 PM" : "12:00 PM");
  }
});

test("same-area failure retains the model-valid time and suppresses data after an hour", async () => {
  let weatherCalls = 0;
  const h = harness(url => {
    if (url.hostname === "get.geojs.io") return london;
    if (++weatherCalls === 1) return model(london.timezone);
    throw new Error("Weather unavailable");
  });
  await h.refresh();
  h.state.now += 16 * MINUTE;
  await h.refresh();
  assert.equal(h.last().weather, "0°C · Partly cloudy · As of 1:00 PM");
  assert.equal(h.last().icon, "sun-cloud");
  h.state.now += 45 * MINUTE;
  await h.refresh();
  assert.equal(h.last().place, "Near London, United Kingdom");
  assert.equal(h.last().weather, "");
  assert.equal(h.last().icon, undefined);
});

test("reconnect recovers automatically, and a late previous-city weather response is ignored", async () => {
  let network = 0;
  let finishOldWeather;
  let olderSignal;
  const h = harness((url, { signal }) => {
    if (url.hostname === "get.geojs.io") {
      if (!network) throw new Error("Offline");
      return network === 1 ? london : riyadh;
    }
    if (network === 1) {
      olderSignal = signal;
      return new Promise(resolve => { finishOldWeather = resolve; });
    }
    return model(riyadh.timezone, START, 25.5);
  });
  await h.refresh();
  assert.equal(h.last().place, "Local time");
  network = 1;
  h.invalidate();
  const old = h.refresh();
  await Promise.resolve();
  assert.equal(h.last().place, "Near London, United Kingdom");
  network = 2;
  h.invalidate();
  assert.equal(olderSignal.aborted, true);
  assert.equal(h.last().place, "Local time");
  await h.refresh();
  finishOldWeather(model(london.timezone, START, 2));
  await old;
  assert.deepEqual(h.last(), { place: "Near Riyadh, Saudi Arabia", time: "3:00 PM",
    weather: "25.5°C · Partly cloudy", icon: "sun-cloud" });
});

test("a pending location lookup cannot overwrite a newer accepted network", async () => {
  let first = true;
  let late;
  const h = harness(url => {
    if (url.hostname !== "get.geojs.io") return model(riyadh.timezone);
    if (!first) return riyadh;
    first = false;
    return new Promise(resolve => { late = resolve; });
  });
  const old = h.refresh();
  h.invalidate();
  await h.refresh();
  late(london);
  await old;
  assert.equal(h.last().place, "Near Riyadh, Saudi Arabia");
  assert.equal(h.state.calls.length, 3);
});

test("HTTP 429 honors Retry-After even if the connection changes", async t => {
  let requests = 0;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    requests++;
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    return new Response(null, { status: 429, headers: { "Retry-After": "3600" } });
  });
  const views = [];
  const controller = createConditions({ deviceZone: "UTC", render: view => views.push(view) });
  await controller.refresh();
  controller.invalidate();
  await controller.refresh();
  assert.equal(requests, 1);
  assert.equal(views.at(-1).place, "Local time");
});

test("a hung geolocation request is aborted after four seconds with no immediate retry", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let requests = 0;
  t.mock.method(globalThis, "fetch", (_, { signal }) => {
    requests++;
    return new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  });
  const views = [];
  const controller = createConditions({ deviceZone: "UTC", render: view => views.push(view) });
  const pending = controller.refresh();
  t.mock.timers.tick(4000);
  await pending;
  await controller.refresh();
  assert.equal(requests, 1);
  assert.equal(views.at(-1).place, "Local time");
});

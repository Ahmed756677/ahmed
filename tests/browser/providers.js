export const city = {
  city: 'London', country_code: 'GB', timezone: 'Europe/London',
  latitude: '51.5081', longitude: '-0.1276', accuracy: 10
};

export function weather(now = Date.now()) {
  return {
    timezone: city.timezone, latitude: 51.51, longitude: -0.12,
    current_units: { time: 'unixtime', temperature_2m: '°C', weather_code: 'wmo code', is_day: '' },
    current: { time: Math.floor(now / 1000), temperature_2m: 0, weather_code: 2, is_day: 1 },
  };
}

export async function controlProviders(context, options = {}) {
  const requests = { geo: 0, weather: [], external: [] };
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1') return route.continue();
    if (url.hostname === 'get.geojs.io') {
      requests.geo++;
      if (options.geoFailure) return route.abort();
      return route.fulfill({ json: options.location ?? city });
    }
    if (url.hostname === 'api.open-meteo.com') {
      requests.weather.push(url);
      if (options.weatherFailure) return route.fulfill({ status: 429, body: '' });
      return route.fulfill({ json: options.weather ?? weather() });
    }
    requests.external.push(url.hostname);
    return route.abort();
  });
  return requests;
}

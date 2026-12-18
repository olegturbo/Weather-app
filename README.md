# Weather App

Current weather for any city, in plain JavaScript.

**Live demo:** https://olegturbo.github.io/Weather-app/

## Features

- Search by city name (Open-Meteo geocoding)
- Temperature, cloud cover, humidity, wind, pressure (hPa), UV index and visibility (km)
- Day and night backgrounds, icon chosen from the WMO weather code
- The last city is saved in `localStorage`; an unknown city shows a message instead of breaking the app
- Works on phones (responsive layout), closes with the ✕ button or `Esc`

## Tech

HTML, CSS, JavaScript (ES2020, `fetch`, `async/await`), [Open-Meteo API](https://open-meteo.com/) — free, no API key needed.

## Run locally

Open `index.html` in a browser, or run any static server:

```bash
python3 -m http.server 8000
```

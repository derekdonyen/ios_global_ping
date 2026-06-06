# Global Ping

React Native app built with Expo for running Globalping ping measurements from a selected country.

## Features

- Enter an IP address or domain.
- Choose a country probe location.
- Select how many probes to use.
- Create a Globalping `ping` measurement.
- Poll the measurement until results are ready.
- Display average, min, max, packet loss, and per-packet timings.

## Run

```sh
npm install
npm run ios
```

You can also run `npm start` and open the app in Expo Go.

## API

The app uses Globalping's public REST API:

- `POST https://api.globalping.io/v1/measurements`
- `GET https://api.globalping.io/v1/measurements/{id}`

Unauthenticated requests use Globalping's free allowance. For production use, add authentication and move API usage behind your own backend if you want centralized quota control.

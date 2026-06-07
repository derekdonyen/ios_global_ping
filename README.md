# Global Ping

React Native app built with Expo for running Globalping ping measurements from a selected country.

## Features

- Enter an IP address or domain.
- Choose a country probe location.
- Free users can select Japan, South Korea, and Taiwan.
- A one-time in-app purchase unlocks all countries.
- Select how many probes to use.
- Create a Globalping `ping` measurement.
- Poll the measurement until results are ready.
- Display average, min, max, packet loss, and per-packet timings.
- Display route hops and AS information in Route / AS mode.

## In-App Purchase

Create a non-consumable in-app purchase in App Store Connect before TestFlight testing:

```text
Product ID: com.derekdonyen.globalping.allcountries
Type: Non-consumable
Reference name: Unlock All Countries
```

The app uses this product to unlock every country. Without the purchase, only JP, KR, and TW are selectable.

## Run

```sh
npm install
npm run ios
```

In-app purchases require a native development build or TestFlight build. Expo Go cannot test StoreKit purchases.

## API

The app uses Globalping's public REST API:

- `POST https://api.globalping.io/v1/measurements`
- `GET https://api.globalping.io/v1/measurements/{id}`

Unauthenticated requests use Globalping's free allowance. For production use, add authentication and move API usage behind your own backend if you want centralized quota control.

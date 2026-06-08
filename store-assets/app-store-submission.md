# Global Ping App Store Submission

## App Information

**Name**  
Global Ping

**Subtitle**  
Network checks by country

**Category**  
Utilities

**Secondary Category**  
Developer Tools

**Content Rights**  
The app does not contain, show, or access third-party content.

**Age Rating Notes**  
No objectionable content, user-generated content, gambling, medical content, or unrestricted web browsing.

## Product Page Metadata

**Promotional Text**  
Run quick global ping and route checks from selected countries, with Route / AS visibility for network troubleshooting.

**Description**  
Global Ping helps you check network reachability from country-specific Globalping probes.

Use Ping mode to measure latency and packet loss from supported countries. Use Route / AS mode to inspect network hops, ASN information, round-trip time, and packet loss along the path.

Free users can run checks from Japan, South Korea, and Taiwan. The Unlock All Countries in-app purchase enables every available country location in the app.

Features:
- Ping checks by selected country
- Route / AS diagnostics with hop details
- Probe count control up to 5 probes
- Clear results for latency, loss, hops, and ASN
- One-time purchase to unlock all countries

**Keywords**  
ping,traceroute,mtr,network,asn,latency,dns,ip,diagnostics,globalping

**Support URL**  
Use your GitHub Pages support page:
`https://derekdonyen.github.io/ios_global_ping/support.html`

**Marketing URL**  
Use your GitHub Pages marketing page:
`https://derekdonyen.github.io/ios_global_ping/`

**Privacy Policy URL**  
Use your GitHub Pages privacy page:
`https://derekdonyen.github.io/ios_global_ping/privacy.html`

**Copyright**  
2026 Derek Donyen

## Screenshots

For the iPhone 6.5" screenshot slot, upload these screenshots in this order:

1. `store-assets/iphone-6.5/app-store-01-free-countries.png`
2. `store-assets/iphone-6.5/app-store-02-route-as.png`
3. `store-assets/iphone-6.5/app-store-03-unlocked-countries.png`

Each screenshot is `1242 x 2688` PNG, accepted for iPhone 6.5" display screenshots.

The root `store-assets/app-store-*.png` screenshots are `1290 x 2796` and should only be used for iPhone 6.9" screenshot slots.

## In-App Purchase

**Reference Name**  
Unlock All Countries

**Product ID**  
com.derekdonyen.globalping.allcountries

**Type**  
Non-consumable

**Display Name**  
Unlock All Countries

**Description**  
Unlock all available Global Ping country probe locations.

**Review Screenshot**  
`assets/iap-review-screenshot.png`

## Review Notes

Global Ping is a network diagnostics utility using Globalping public measurement APIs.

Testing steps:
1. Launch the app.
2. In the free state, confirm that only JP, KR, and TW are selectable.
3. Enter a target such as `8.8.8.8`.
4. Tap `Run ping` to view latency and packet loss results.
5. Switch to `Route / AS`.
6. Tap `Trace route` to view route hops and AS information.
7. Tap `Unlock All Countries` to test the non-consumable in-app purchase.
8. After purchase, all listed countries become selectable.
9. Tap `Restore` to test restoring the non-consumable purchase.

No login is required.

The in-app purchase Product ID is:
`com.derekdonyen.globalping.allcountries`

## App Privacy Answers

Suggested privacy summary based on the current app behavior:

- Tracking: No
- Data linked to user: No
- Data used to track user: No
- Account creation: No
- Location access: No device location permission
- Contacts, photos, camera, microphone: Not used
- Purchases: Apple may process purchase information for App Store transactions. The app does not collect payment information directly.

Network diagnostics:
- The user-entered IP address or domain is sent to the Globalping API to create measurements.
- The selected country, measurement type, and probe count are sent to Globalping to run the requested network check.
- The app displays returned measurement results from Globalping.

You should disclose this in the privacy policy. If App Store Connect asks whether user-entered content is collected by the developer, answer based on whether you store or retain it. The current app does not store it in your own backend.

## Export Compliance

The app sets `ITSAppUsesNonExemptEncryption` to `false`.

The app uses HTTPS and Apple operating system encryption only. No custom cryptography is implemented.

## Pre-Submission Checklist

- Upload a fresh build with `npm run testflight`.
- Select the newest build on the App Store version page.
- Complete app screenshots.
- Complete App Privacy details.
- Add Privacy Policy URL.
- Add Support URL.
- Complete age rating.
- Complete pricing and availability.
- Complete the non-consumable IAP metadata and price.
- Attach `Unlock All Countries` to the app version before submitting for review.
- Make sure Agreements, Tax, and Banking are active.

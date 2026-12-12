# People Locator

<p align="center">
  <a href="https://people-locator.vercel.app"><img src="docs/hero.png" alt="People Locator" width="100%"></a>
</p>

<p align="center">
  <a href="https://people-locator.vercel.app"><strong>Live demo</strong></a> ·
  <a href="#install-on-android">APK</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="LICENSE">MIT</a>
</p>

An app for two or more people to find each other. One person creates an 8-character room (older 5-character codes still join), everyone shares their GPS position, and each device shows an arrow on a compass pointing at the person you track, a map with everyone on it, a chat, and voice/video calls — all in a single HTML file.

No accounts, no backend of our own, no database. Positions travel over a public MQTT broker, encrypted with AES-GCM. With a room password, only people who know it can read the room; without one, the key comes from the room code alone, so anyone who guesses the code could read it — set a password.

## Screen by screen

| | |
|---|---|
| ![Compass](docs/screenshots/02-compass.png) | ![Map](docs/screenshots/03-map.png) |
| **Compass** — the arrow points at the person you track, with a bearing dial and distance updating every second. Tap the compass to pick who you track when more people are in the room. | **Map** — everyone in the room shows up. Pick a direct dotted line, a walking route (sidewalks, crossings, parks) or a driving route (one-ways respected). Routes recalculate on their own. |
| ![Chat](docs/screenshots/05-chat.png) | ![Call](docs/screenshots/06-call.png) |
| **Chat** — messages encrypted with the same room key, with an unread badge. | **Call** — voice and video over WebRTC, signalled through the same MQTT channel. Minimize to a PiP, swap the big/small tiles, switch cameras mid-call. |

On screens wider than 900 px the app becomes a proper web layout: full-bleed map, centered compass column, centered dialogs.

![Desktop layout](docs/screenshots/08-desktop-map.png)

## How it works

1. The host picks an optional password. The app derives the channel (`SHA-256(room + password)`) and the encryption key (`PBKDF2` from the password → `AES-GCM-128`) on-device. The password never leaves the device.
2. Each device publishes its own position over MQTT every time it moves (frequency depends on the battery mode you pick). Without a password the channel is derived from the room alone — messages are still sent under an anonymous id, but anyone technically curious could read them; use a password if that matters.
3. The compass uses the device magnetometer when available and falls back to north-up.
4. Calls use WebRTC; the signalling messages (offer, answer, ICE) travel encrypted on the room's channel.

Details that make a difference:

- **Battery-aware GPS**: three modes (max accuracy, balanced, battery saver). Balanced steps up to high accuracy on its own when someone is closer than 120 m and pauses GPS while the app is in the background.
- **Lines that don't tangle**: when two people come within 25 m of each other, the dotted lines on the map merge into one until they part.
- **Everything stays local**: name, photo and preferences live in `localStorage`. Nothing leaves through any path other than the room's encrypted channel.

## Running locally

```bash
git clone https://github.com/lucasgabrieldevgg/people-locator
cd people-locator
python3 -m http.server 8742
# open http://127.0.0.1:8742
```

Open it over `http://localhost` (or HTTPS). Opening the file straight from disk (`file://`) makes the browser ask for location on every use — the app detects that and quiets the prompts, but serving it over a local server is the better way.

To try it with two people, open the demo on two phones (or two windows), create a room on one side and join with the code on the other. **Demo mode** in Settings simulates a second person walking around São Paulo so you can test alone.

## Install on Android

Grab the APK from the [latest release](https://github.com/lucasgabrieldevgg/people-locator/releases/latest) or from [`apk/`](apk/PeopleLocator-v1.1.2.apk) (~113 KB). It is a lean WebView shell with the app's HTML bundled inside — that is why it is small, and it is normal. With internet the shell loads the live app (always up to date); without internet it opens the bundled copy, though map tiles and real-time features still need a connection. v1.1.2 fixes the call audio and camera switching: voice reaches both phones even when the broker blinks (TURN relay + queued signalling), the camera button reliably turns video on and off mid-call, the incoming window shows the caller's photo plus their camera feed only for video calls, and MQTT stays compatible with older Android WebViews.

If the download page also offers a small `.idsig` file, that is only the Android signature sidecar — the app itself is the `.apk`.

The APK is signed with a development key. To rebuild or inspect it, see [`apk/README.md`](apk/README.md).

## Repository layout

```
index.html        the whole app (HTML + CSS + JS, zero build step)
docs/             logo, hero image and screenshots
apk/              signed APK + build notes
```

Runtime dependencies are Leaflet (the map) and MQTT.js (the real-time channel), loaded from a CDN; tiles come from Esri and the map data from OpenStreetMap.

## Privacy and consent

This is a tool to meet people who want to be found — not to monitor anyone.
Only join a room you were invited to, and only share your location while you
mean to. Everyone in the room sees your approximate position (with ±
accuracy, never an exact point) for as long as you stay in it; leaving the
room stops the sharing, and the app stores nothing on a server of its own.

What third parties can see: the public MQTT broker sees connection metadata
(your IP, timing, and an anonymous channel name derived from the room — not
your coordinates in readable form when a password is set); map tile servers
see your IP and the area you view; the routing service (OSRM) receives the
start/end coordinates of a route you ask for. Without a room password the
encryption key is derived from the room code alone, so treat a passwordless
room as readable by anyone who guesses the code.

## Honest limitations

- The public MQTT broker is meant for light use. For anything serious, run your own broker (the app only needs two constants changed).
- Routes use public OSRM/FOSSGIS instances — same story if you turn this into a real service.
- Anyone with the room code + password can join; there's no identity authentication. This is a tool to meet people, not to monitor them.

## Credits

- [OpenStreetMap](https://www.openstreetmap.org/copyright) — map data
- [Esri World Street Map](https://www.arcgis.com/home/item.html?id=3b9ca37f83cf45cf9ca4ca42f6ca6b06) — tiles
- [OSRM / FOSSGIS](https://routing.openstreetmap.de/) — walking and driving routes
- [Leaflet](https://leafletjs.com/) — map
- [MQTT.js](https://github.com/mqttjs/MQTT.js) — real-time channel
- [broker.emqx.io](https://www.emqx.com/en/mqtt-public-mqtt-broker) — public demo broker

## Development
```bash
npm test   # core suite (room code, AES-GCM crypto, geometry) — Node only, no deps, no network
```

## License

[MIT](LICENSE)

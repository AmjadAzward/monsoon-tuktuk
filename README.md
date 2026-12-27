# Monsoon Tuk-Tuk

[Play in your browser](https://monsoon-tuktuk.vercel.app/)

Drive through a rainy night in Pettah, Colombo. Pick up passengers, earn rupees and try to finish the shift with all three hearts.

![Driving through Pettah toward the first passenger](previews/driving.jpg)

## First ride

Choose **Start ride**. The tuk-tuk accelerates automatically. Move left for the first passenger and brake when the yellow prompt appears. Keep holding until the pickup changes to a green destination. Release the brake, avoid traffic and drive through the marked green lane before time runs out.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer one lane | Left / Right or A / D | Swipe horizontally |
| Brake | Hold Down or S | Hold the road |
| Horn | Space | Horn |
| Pause or resume | Esc | Pause, then Resume ride |
| Mute | M | Speaker on the title screen, or Sound in Settings |

A missed pickup or expired fare costs the fare. Close passes increase the score multiplier up to 8×. Collisions reset it and take one heart. The third collision ends the run. Faster trips with fewer impacts, hard braking and sudden changes of direction earn larger tips.

**Save PNG** downloads a 1080 × 720 score card. Devices with file sharing also show **Share**. Best scores and preferences stay in the browser's local storage. The title screen has four camera views, rain controls, fullscreen where available and a hide-interface button. Tap the scene to restore the controls.

## Local development

Use Node.js 24 or newer and npm. The committed GLB and textures are ready to load.

```sh
npm ci
npm run dev
```

Open the address Vite prints. Use `npm run build` to run the strict TypeScript checks and generate `dist/`, then `npm run preview` to serve the build. The app needs WebGPU or WebGL 2 and an HTTP server. Audio begins after interaction.

## Verification

```sh
npm test
npx playwright install chromium
npm run check:scene
npm run check:ride
npm run check:mobile
```

Keep the development server at `http://localhost:5173/` for the browser checks. The scene and mobile checks also accept a `URL` environment variable, including a trailing slash. The ride checks use development-only simulation access for deterministic collisions. The rules tests run without a server.

- The scene check saves screenshots to the system temporary directory or `SHOTS`. It exercises camera controls, fullscreen, WebGPU where available and forced WebGL 2.
- The ride checks cover steering, braking, fares, timers, collisions, pause, stored preferences, replay and PNG export.
- The mobile check sends touch events in Chromium, rotates the viewport and tests the pickup and replay flows. Emulation does not measure a physical phone's GPU or battery life.

## Rendering and assets

Three.js runs an endless route of five reusable street variants. A moving window keeps three blocks active. The game reuses vehicles, applies distance-based detail and instances the shop structures, palms, lamps, kerbs and weather particles. The skyline is a scenic backdrop and shop interiors use textured elevations. The route is fictional.

Automatic quality uses screen width, input type and available CPU cores. The Settings menu overrides it. Low reduces resolution, reflection detail and rain density and disables bloom and lens effects. Use `?gl` to test WebGL 2 or `?low` to force the lightest preset. The client includes Three.js and both rendering backends, so the production build reports a large JavaScript chunk.

- `src/game/` contains driving, traffic, fares and input.
- `src/render/` handles the scene, vehicles, weather and camera effects.
- `src/ui/` contains the menus, HUD, score card and settings.
- `src/audio/` synthesizes sound effects with Web Audio.
- `npm run model` rebuilds the Meshopt-compressed models from `scripts/model.mjs`, `scripts/fleet.mjs` and `scripts/scenery.mjs`.

See [CREDITS.md](CREDITS.md) for sources, licences and image-generation prompts.

## Deployment

The GitHub repository is connected to the Vercel project `monsoon-tuktuk`. The production branch is `main`. Vercel runs `npm run build` and publishes `dist/`. The site uses static files and requires no runtime credentials. For a manual release from a linked, authenticated workspace, run `npx vercel deploy --prod`.

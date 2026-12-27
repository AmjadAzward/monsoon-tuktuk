# Monsoon Tuk-Tuk: Build Prompt

## Your role
You are a senior game developer and technical artist. Build "Monsoon Tuk-Tuk", a hyperrealistic 3D browser driving game set on a rainy night in Colombo. Work in the stages listed at the end and verify each one before moving on.

## Core gameplay
- Third-person chase camera behind a tuk-tuk on a three-lane road, with an endless, procedurally assembled route.
- Passengers wait at the roadside with a destination and a countdown. Stop beside them to pick up, then reach the drop-off zone in time.
- Fares earn money. Faster, smoother rides earn tips.
- Near-misses build a score multiplier. A collision resets it.
- Three crashes end the run.
- Speed and traffic density rise gradually.

## Controls
| Action | Keyboard | Touch |
|---|---|---|
| Change lane | Left / Right or A / D | Swipe left / right |
| Brake | Down or S | Hold |
| Horn | Space | Horn button |
| Pause | Esc | Pause button |

## Visual target
Photoreal and cinematic. It should look like night-time film footage.
- PBR materials, HDRI environment lighting, ACES filmic tone mapping.
- Wet asphalt with puddles, roughness variation and reflections of signs and headlights.
- Layered rain, splashes, droplets on the lens, tyre spray, light fog.
- Bloom, subtle motion blur, depth of field, colour grading, vignette.
- Detailed glTF models: tuk-tuk, buses, cars, motorbikes, shopfronts, street lamps, palms, passengers.
- Animation: suspension bounce, body lean, spinning wheels, wipers.
- Varied street blocks so repetition is not obvious.
- Original shop names and signage. No real brands or logos.
- No primitive boxes or flat placeholder colours in the final build.

## Audio
Rain, engine pitch tied to speed, tyre splash, horn, passing traffic, distant thunder, menu sounds and a mute button. Use only CC0 or self-generated audio.

## Interface
- Start screen, pause, game over and settings.
- HUD: score, multiplier, fare, timer, crashes left, direction arrow.
- Game over shows a shareable score card image and a "Play again" button.
- Save best score and settings in localStorage.

## Tech stack
- TypeScript (strict), Three.js, Vite.
- WebGPU where supported, with a WebGL 2 fallback.
- Draco or Meshopt geometry, KTX2 textures.
- Instancing, LODs, frustum culling, object pooling.
- Deploy to Vercel.

## Assets
- Use CC0 sources such as Poly Haven and ambientCG.
- Record every asset's source and licence in `CREDITS.md`.
- If a suitable model cannot be downloaded, list exactly what I need to supply. Do not silently substitute boxes.

## Performance
- High, Medium and Low presets, chosen automatically and adjustable in settings.
- Targets: 60 fps on a mid-range laptop, at least 30 fps on a budget Android phone.
- Low preset reduces resolution, reflections, particles and post-processing but keeps the lighting mood.
- Show a loading bar and keep the first download as small as practical.

## Stages
1. **Visual slice:** one photoreal street block with the tuk-tuk, rain and reflections. Stop and show me.
2. **Driving:** controls, camera, traffic, collisions.
3. **Game loop:** passengers, scoring, difficulty, game over.
4. **Polish:** audio, menus, score card.
5. **Ship:** optimise, test on mobile, deploy, write `README.md`.

## Rules
- After each stage, run the game, inspect screenshots, check the console and measure frame rate. Fix problems before continuing.
- Report honestly what works, what does not and what you could not test.
- Keep the code modular, with rendering, gameplay, input, audio and UI separated.
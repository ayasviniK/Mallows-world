# Mallow

A small, cozy pixel-art pet game in the browser. Mallow is a fluffy grey-and-cream cat with a pink nose, a
collar with a little silver bell, and a big fluffy tail, who lives in a tiny room with a bed, a food bowl and a yarn ball.

## Play

```bash
npm install
npm run dev
```

Then open the URL Vite prints.

- **Feed**, **Play** and **Sleep** (or press F, P, S) look after Mallow's hunger, energy and happiness, which slowly drop over time.
- **Tap Mallow** to pet them and they'll purr. Tap too fast and they'll hiss and stomp off.
- Mallow's mood (happy, curious, sleepy, grumpy, excited, blep, sad) comes from the stats.
- Progress saves to localStorage and picks up gently after time away.

Open `#sprites` (for example `http://localhost:5173/#sprites`) to see every expression and animation frame.

## How it's built

Vite + React + TypeScript, with no other libraries. The game scene is an HTML canvas; React only draws the UI.

- `src/palette.ts`: the shared palette.
- `src/sprites.ts`: every sprite as a small character grid, mapped to palette colors. Faces are swapped onto one head, and animations combine the head with a body for each pose.
- `src/render.ts`: draws each sprite once to an offscreen canvas, then scales it up by a whole number with smoothing off.
- `src/room.ts`: the room background and props.
- `src/game.ts`: stats, the cat's behavior, actions, moods and saving.
- `src/foods.ts` and `src/Kitchen.tsx`: the kitchen menu (prices, effects, Mallow's secret likes and dislikes) and its overlay.
- `src/toys.ts` and `src/ToyBox.tsx`: the toy box (laser and feather mini-games, toy mouse, cardboard box, catnip).
- `src/outfits.ts` and `src/Closet.tsx`: the wardrobe. Hats and glasses are stamped onto the head, neckwear hangs from the chin, clothes recolor the fur inside each pose's torso box, and coat and collar colors are palette swaps.
- `src/decor.ts` and `src/Shop.tsx`: the decor shop. Each choice feeds a theme that `src/room.ts` paints the room from.
- `src/Care.tsx`: the care overlay (scoop the litter box, brush Mallow).
- `src/sound.ts`: every sound (purr, hiss, meow, coins, chomps…), synthesized with Web Audio. No audio files.
- `src/scene.ts`: draws the room, props and Mallow in the right order each frame.
- `src/ui.tsx`: pixel icons, overlay cards, stat chips and reward toasts.
- `src/App.tsx`: the game loop and the screen layout (top bar, room, dock).

## Credits

Titles use [Pixelify Sans](https://github.com/google/fonts/tree/main/ofl/pixelifysans), under the SIL Open Font License (`src/assets/fonts/OFL.txt`).

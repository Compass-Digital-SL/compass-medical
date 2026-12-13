# Fernline Medical Centre

A Compass Digital showcase landing page for a fictional walk-in family medical centre in Colombo. It follows one patient's visit, told in the first person, through a 3D scroll story: a stethoscope whose tubing becomes an ECG trace, with one heartbeat per stop.

Live: https://compass-medical-wine.vercel.app/

Fernline is not a real medical centre. Nothing on the page is medical advice, and the request card only prepares a WhatsApp or email message; it books nothing.

## Files
- `index.html`, `style.css`, `script.js`: the page. Contact details are in `CONFIG` at the top of `script.js`.
- `src/scene.js`: the three.js scene. `assets/js/scene.js` is its bundled copy, which the page loads.
- `assets/`: fonts, favicon, social image.
- `tests/site.test.mjs`: checks run by `npm test` and by CI.

## Rebuild the 3D bundle
```
npm install --no-save three@0.187.0 esbuild@0.28.2
npx esbuild src/scene.js --bundle --format=esm --minify --target=es2020 --outfile=assets/js/scene.js
```

## Test
```
npm test
```

## Deploy
Vercel project in the NUVIRA team, linked to this repository. Pushing to `main` deploys to production. No build step.

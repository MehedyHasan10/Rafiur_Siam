# Dr. Rafiur Rahman Siam

A responsive single-page portfolio built with HTML, Tailwind CSS and Three.js. All runtime assets are local, including both fonts, the original portrait, a one-page CV and the dental models.

## Open or host

Open `dist/index.html` directly in a desktop browser. For a web host, upload the **contents** of `dist` together. Keep the assets folder next to index.html. No application server or database is required.

The web version of the CV uses city and country only. Confirm the listed procedures, registration and contact information before sharing publicly. The document includes a noindex directive for the private preview. Search indexing can be enabled by removing the robots meta tag when appropriate.

## Edit

- Change profile text, navigation, links and contact details in `dist/index.html`. Update both the visible text and the phone, email and copy attributes when changing a contact.
- Replace `dist/assets/portrait.webp` or `dist/assets/Rafiur_Rahman_Siam_CV.pdf` to change the portrait or CV.
- Edit the menu and clipboard behaviour in `dist/assets/main.js`.
- Edit layout, colour and responsive breakpoints in `src/style.css` and `tailwind.config.js`.
- The Three.js geometry, animation and studio lighting are in `src/models.js`, `src/scene.js` and `src/studio.js`. The Canvas fallback in `src/software.js` uses the same 3D mesh and transformations when WebGL is unavailable.

## Rebuild after changing CSS, Tailwind classes or 3D code

Use Node.js 20 or newer and npm in the extracted project directory.

```sh
npm ci
npm run build
```

This compiles the stylesheet and JavaScript bundle to `dist/assets`. It leaves the HTML, CV, images, fonts and contact script intact.

## Interaction

Drag the model, or focus it and use the arrow keys. Press Home to reset and Space to toggle motion. Reduced motion preferences are respected. The animation suspends when offscreen.

## Optional asset regeneration

The existing packed model and both WebP illustrations are included. If you change the underlying molar shape, run `python src/molar.py` with NumPy, SciPy and VTK, then rebuild. The scripts below can refresh the two static renders with Node.js 24 and ImageMagick. They write raw pixel buffers before encoding them as WebP.

```sh
node src/poster.mjs 0 studio.rgba
magick -size 2016x1794 -depth 8 rgba:studio.rgba -resize 1344x1196 -quality 95 dist/assets/studio.webp
node src/equipment.mjs tools.rgba
magick -size 1600x960 -depth 8 rgba:tools.rgba -resize 1100x660 -quality 97 dist/assets/instruments.webp
```

Third-party notices for Three.js and the fonts are in `dist/assets/licenses.txt`. Tailwind CSS is distributed under the MIT license.

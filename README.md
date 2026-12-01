# About - Rimon

Static website (React + Tailwind + framer-motion loaded from CDNs). No build step needed.

## Publish on GitHub Pages
1. Create a new GitHub repository (public).
2. Upload everything in this folder (index.html, app.js, assets/) to the repo root.
3. Repo > Settings > Pages > Source: "Deploy from a branch" > Branch: main, folder: / (root) > Save.
4. After ~1 minute your site is live at https://YOUR-USERNAME.github.io/REPO-NAME/

## Notes
- assets/frames/ holds 125 pre-processed frames, blended smoothly, of the video (background removed), ordered from looking left to looking right. The page picks a frame based on the cursor position.
- To test locally, serve the folder (e.g. `python3 -m http.server`) instead of double-clicking index.html.

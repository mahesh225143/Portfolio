# Mahesh Kumar Pallagani: portfolio

React and three.js (react-three-fiber), built with Vite.

- `npm install`, then `npm run dev`: open the site at http://localhost:5180
- `npm run build`: make the finished site in `dist`
- To publish, upload the `dist` folder to Netlify

Where to change things:

- **Words, projects, jobs, numbers and links:** `src/content.js`
- **Colours, fonts and sizes:** `src/styles.css`
- **The first long scene (doorway, blue page, arch, About me):** `src/Intro.jsx`
- **Projects:** `src/Work.jsx`. The pictures on the screens are drawn in `src/scene/cards.js`.
- **The tool balls:** `src/Tools.jsx` and `src/balls.js`
- **Experience, certifications, contact:** `src/Journey.jsx`
- **3D:** `src/scene/World.jsx` (camera and timing), `door.js` (glass doorway and sky), `liquid.js` (metal drops), `post.js` (glow and film finish)
- **Pictures shown where 3D cannot run:** `public/still`
- **CV:** replace the file in Google Drive and keep the same link

The design before this one is kept in `design-options/dark-glass`.

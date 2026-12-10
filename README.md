# ResumeMatch

A free, private tool that compares your resume with a job description and shows how well they match.

**Live demo:** https://YOUR-USERNAME.github.io/resumematch/

## Features
- Extracts key skills and keywords from any job description
- Calculates a match percentage with an animated score ring
- Shows matched and missing keywords side by side
- Gives 5 actionable suggestions based on your text
- One-click "Copy report"
- Light and dark mode, responsive layout, reduced-motion support
- Private: everything runs in your browser and no data is sent anywhere

## Screenshots
_Add screenshots here: `docs/light.png`, `docs/dark.png`_

## Tech used
HTML5, CSS3 (custom properties, grid, animations) and vanilla JavaScript. No frameworks, no build step, no backend.

## How the matching works
1. Known skills (a built-in dictionary) are detected as whole phrases in the job description.
2. Frequent remaining terms are added after stop-word filtering.
3. Each keyword is checked against your resume using whole-word matching (handles C++, C#, Node.js).
4. Score = matched keywords / total keywords.

This is a keyword heuristic, not a real ATS. Use it as a guide, and never add skills you don't have.

## Run locally
Open `index.html` in a browser.

## Deploy on GitHub Pages
1. Push these files to a GitHub repository.
2. Go to Settings → Pages.
3. Select the `main` branch and the `/ (root)` folder, then save.
4. Your site goes live at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## Ideas to extend
Add more skills to the `SKILLS` list, support more languages, weight keywords by section, or add a printable report.

# Notch

Workout tracker with automatic progressive overload. Runs entirely in the browser: no server, account or API key.

## Run it locally

Needs Node.js 22 or newer (nodejs.org).

    npm install
    npm run dev

Open the `localhost` address it prints. To look at it on your phone, join the same Wi-Fi and open the "Network" address. Home-screen install and offline use need HTTPS, so those only work from the deployed site.

`npm test` checks the progression rules and importer.

## Deploy to GitHub Pages

1. Create an empty **public** repository on GitHub, for example `notch`.
2. On GitHub: Settings > Pages > Source: **GitHub Actions**.
3. In this folder:

        git init -b main
        git add .
        git commit -m "Notch"
        git remote add origin https://github.com/YOUR-NAME/notch.git
        git push -u origin main

4. The Actions tab shows the deploy. The app is then at `https://YOUR-NAME.github.io/notch/`.

Any repository name works. Later pushes to `main` redeploy; the phone app picks up the new version the second time you open it.

## Put it on your phone

- Android: open the link in Chrome, then Settings > Install app (or the ⋮ menu > Add to Home screen).
- iPhone: open it in Safari, then Share > Add to Home Screen.

Open it once with a connection. After that it works offline. Data lives on each device separately; move it with Export backup and Restore.

## Changing the progression rules

Everything is in `src/lib/progression.js`.

| Last session | Compound | Isolation |
| --- | --- | --- |
| All reps hit, Easy or Moderate | +2.5 kg | +1 rep; past the top of the range, +2.5 kg and back to the starting reps |
| All reps hit, Hard or unrated | Repeat | Repeat |
| Missed reps or sets | Repeat | Repeat |

- Step sizes and rep range: `DEFAULTS`, or Settings in the app (saved settings win over `DEFAULTS`).
- What counts as manageable: `MAX_RPE_TO_PROGRESS` and the RPE values in `EFFORT`.
- The decision itself: `evaluate()`.

Targets are recalculated from history every time, so rule changes apply straight away.

## Where things are

    src/lib/progression.js   progression rules
    src/lib/exercises.js     exercise library, used by import and Swap
    src/lib/importer.js      CSV and text parsing
    src/lib/recovery.js      muscle readiness estimate
    src/lib/storage.js       localStorage, backup and restore
    src/store.jsx            app state and actions
    src/screens/             the four tabs

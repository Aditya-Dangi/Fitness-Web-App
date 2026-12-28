# FitApp

Pick a muscle on a 3D figure to find exercises for it, check your form with your camera, and plan your training month. Built with Angular 15 standalone components.

## What it does

- **Interactive figure.** A procedural WebGL body, with no 3D library or model file. Muscles can be picked and highlighted, and it performs almost 800 of the exercises itself. For the others it lights up the working muscles.
- **Exercise library.** 942 exercises for the whole gym (barbells, machines, cables, sleds and more) with steps and muscles, in one static file. Popular ones have checked YouTube videos; the rest link to a YouTube search. No exercise or video API is called when the site runs.
- **Six colour themes.** Light, dark, beige, brown, nordic and high contrast, or the system's choice. They recolour the 3D figure too, and live in `src/themes.scss`.
- **Plain-language search.** "Glutes at home" becomes a target and an equipment filter. "My shoulders are rounded from sitting" is matched by meaning, with a small language model that runs in the browser (a one-time download of about 23 MB, only when asked for).
- **Form coach** (`/coach`). MediaPipe pose detection runs in the browser, counts full reps (or times holds such as the plank) in 20 exercises and calls out common faults, while the 3D figure copies the visitor. Video never leaves the device.
- **Week plan** (`/plan`). Turns a goal into a training week, using Claude when it is enabled and a built-in planner otherwise.
- **Schedule** (`/schedule`). A month of workouts that can be filled in one go, dragged between days, edited, repeated weekly and exported to a phone calendar. Saved in the browser.

## Run it

```bash
npm install
npm start        # http://localhost:4200
```

`npm start` always uses the built-in planner. The Claude planner is a Netlify function, so check it on a deploy preview.

## Netlify environment variables

Both are optional.

| Variable | Purpose |
| --- | --- |
| `FITAPP_CLAUDE_PLANS` | Set to `on` to let Claude write plans. Off by default, because the endpoint is public and each plan costs money. |
| `ANTHROPIC_API_KEY` | Needed when `FITAPP_CLAUDE_PLANS` is `on`. |

## Changing the exercises

`tools/catalogue.txt` and `tools/catalogue-more.txt` list the exercises and `tools/catalogue.mjs` turns them into `src/assets/data/exercises.json`, keeping the videos that are already there. `tools/videos.mjs` finds videos for exercises that have none. Run `tools/vectors.mjs` afterwards, so searching by meaning knows about the change. Each script explains its use at the top.

## Where things are

```
netlify/functions   The Claude planner
tools               Scripts that build the exercise data
src/app/core/ai     Search by meaning
src/app/core/body   Figure geometry, movements and WebGL renderer
src/app/core/coach  Pose detection, rep counting and the mirrored figure
src/app/core/logic  Search intent, the built-in planner and workout helpers
src/app/features    Home, exercise, coach, plan and schedule pages
```

Exercise names, muscles and most instructions come from the public domain [Free Exercise DB](https://github.com/yuhonas/free-exercise-db). Videos belong to their creators and play from YouTube.

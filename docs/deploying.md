# Deploying

Birdbrain runs on Vercel as a standard Next.js app (project `birdbrain`, team Nueva AI).

- Production: https://birdbrain-kappa.vercel.app
- Source: https://github.com/jackbuddy/birdbrain

## Automatic deploys

The Vercel project is connected to the GitHub repo:

- A push to `main` builds and deploys to production.
- A push to any other branch, or a pull request, gets its own preview URL.

So the normal workflow is: make a branch, open a pull request, check the preview, merge.

## Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_MAPTILER_KEY` | Vercel (Production, Preview, Development) and your local `.env.local` | Turns on live MapTiler imagery. Inlined into the browser bundle at build time, so changing it needs a redeploy. Without it the site uses the stored images. |

Never commit `.env.local`; it is git-ignored. The MapTiler key is a public browser key by design (the browser sends it with every tile request), so the real protection is restricting it: in MapTiler Cloud → Account → Keys, allow only `birdbrain-kappa.vercel.app`, `*.vercel.app` previews if you want them, and `localhost`.

## Manual deploys

From the project folder, logged in with `vercel login`:

```bash
vercel deploy --prod
```

`.vercelignore` keeps local env files and build output out of the upload.

## Watching the MapTiler quota

MapTiler Cloud → Analytics shows sessions used this month. On the free plan the service pauses at 5,000 until the next month; the game then quietly falls back to the stored images. If that starts happening, see the options in [imagery.md](imagery.md).

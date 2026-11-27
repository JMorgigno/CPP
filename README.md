# CPP
 Any C++ project I have worked on in class and independently. 

## Rhythm (mobile app)

`docs/` holds **Rhythm**, an iPhone-friendly web app for daily routines and weekly/monthly goals across personal and professional life. It has no build step and no dependencies, works offline, and keeps all data on the phone.

**Put it on your phone**
1. On GitHub, open **Settings → Pages**, set *Source* to "Deploy from a branch", choose this branch and the `/docs` folder, and save.
2. After a minute, open the Pages URL (`https://<your-username>.github.io/CPP/`) in **Safari** on your iPhone.
3. Tap **Share → Add to Home Screen**.

**Try it locally:** `cd docs && python3 -m http.server 8000`, then open http://localhost:8000.

When you change any file, bump `VERSION` in `docs/sw.js` so installed copies pick up the update.

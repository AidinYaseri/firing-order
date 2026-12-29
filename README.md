# Firing Order

Five small car games, new every day. Free, in the browser, nothing to install. Four need no sound.

**Play:** https://firingorder.cc

- **Haul:** name something with wheels. The rarer your answer, the further you drive.
- **Shift:** hold to rev, let go at the mark. The needle disappears on the way.
- **Plate:** one five-letter car word, six tries.
- **Dyno:** pick the car with the most horsepower.
- **Listen:** name an engine by its sound. Every sound is made by code, with no recordings.

Every score can be sent to a friend as a link, and they get the same questions.

## Run it

```
npm install
npm run build
npm test
```

The site is one file, `docs/index.html`, built from `src/`. Scores and streaks stay in your browser. When a database is set in `site.config.json`, a finished daily score is also added to that day's average: the game, the day and the number, with no name or id. The site also adds to daily totals: visits (and whether they came from TikTok, Instagram, a friend's link, a search or somewhere else), players and games started, again with no name or id. The database setup is in `supabase/scores.sql` and `supabase/visits.sql`.

Uses the [Inter Tight](https://github.com/googlefonts/inter-gf-tight) font (OFL) and the word list from [an-array-of-english-words](https://www.npmjs.com/package/an-array-of-english-words) (MIT). Licenses are in `licenses/`. Car and brand names belong to their owners, and this project is not connected to them.

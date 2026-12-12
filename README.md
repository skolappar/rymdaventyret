# Rymdäventyret

Rymdäventyret is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://rymdaventyret.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
Until it is approved in the catalogue: https://rymdaventyret.shipholm.dev/

> Du vaknar ensam på ett rymdskepp. Välj vad som händer, slå en tjugosidig tärning och hitta alla fem sluten – och skriv sedan ditt eget äventyr med scener, bilder och val.

## About Skolappar

[Skolappar](https://www.skolappar.org) is a free catalogue of learning apps for children, made by parents
who build apps for their own children with their AI agents. The apps are open source: free to play, free to
share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

![Rymdäventyret](public/kort.png)

## Om appen

Du vaknar ensam på stjärnskeppet Lyra. Motorn har stannat efter att en komet sprutat damm på skeppet, och
resten av besättningen sover. Tillsammans med hjälproboten Pling väljer du vad som händer.

- **Förgrenat äventyr:** 21 scener och fem olika slut. Inget val gör att spelet tar slut för gott.
- **Tärningen:** vissa val avgörs av en tjugosidig tärning. Före slaget står chansen, till exempel
  ”Du behöver 12 eller mer – chansen är 9 av 20 (45 %)”.
- **Saker att hitta:** ficklampa, nyckelkort, verktygslåda och rymddräkt öppnar nya val.
- **AI-berättaren** (går att stänga av): efter ett tärningsslag berättar Shipholms AI med egna ord hur det
  gick. Bara valet och tärningen skickas. Svarar den inte visas appens egna meningar.
- **Skriv ditt eget:** bygg ett eget äventyr av scener med text, bild och val (även med tärning). Appen visar
  om en scen inte går att nå, om ett val inte leder någonstans eller om sluten saknas. Äventyren sparas på
  enheten och kan sparas som en fil att ge till en kompis. ”Ändra i Rymdäventyret” gör en kopia att bygga om.

För åk 4–6. Inget konto, ingen reklam, inga uppgifter om barn.

## Läroplanen

- **Svenska, åk 4–6 – Texter:** Berättande texters budskap, språkliga drag och uppbyggnad. (SV.4-6.3.2)
- **Svenska, åk 4–6 – Skriva:** Skapande av texter där ord, bild och ljud samspelar, såväl med som utan digitala verktyg. (SV.4-6.1.4)
- **Matematik, åk 4–6 – Sannolikhet:** Slumpmässiga händelser, chans och risk. (MA.4-6.4.1)

## Files

- `public/story.js` – the built-in adventure: scenes, choices, dice, items and the narrator's lines, and the
  pictures a scene can have (`BILDER`). The editor makes stories of the same shape.
- `public/app.js` – the game and the editor: playing a story, the die, the AI narrator
  (`POST https://api.shipholm.com/ai/rymdaventyret`, only from the app's own addresses; the instruction is set
  on Shipholm with `enable_web_ai`), endings found, the child's own stories in `localStorage`
  (key `rymdaventyret:v1`), the check, saving and opening files.
- `public/bilder/` – the scene pictures, drawn with Shipholm's `draw`.
- `Dockerfile`, `deploy/nginx.conf` – serves `public/` (on Shipholm the files are served by the shared server).

The first version of this game was made in Google AI Studio; that code is on the branch `ai-studio`.

## Try it

```bash
cd public && python3 -m http.server 8851
```

The AI narrator answers only on the app's own address; locally it falls back to the app's own lines.

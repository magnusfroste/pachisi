# Pachisi

**Pachisi** (pachīsī), kapplöpningsspelet från Indien som blev Ludo och Fia med knuff — i serien *Världens spel*
på skolappar.org. Korsformat tygbräde, sex snäckor i stället för tärning. Lär dig steg för steg, spela mot
Kotten (Snäll, Klurig, Mästare) eller två till fyra på samma skärm. Kort spel (2 pjäser) eller hela (4).

Adress när den publiceras: `https://pachisi.skolappar.org/`.

## Regler (så som appen spelar dem)

Pjäserna börjar i mitten, går ner längs mitten av den egna armen, motsols runt korset och upp längs mitten hem
(83 steg). Sex snäckor: antal öppningar upp 2–6 = så många steg, 1 = 10, 0 = 25 (*pachīs*). 6, 10 och 25 ger
ett kast till. Egna pjäser får dela ruta. Landar du där motståndare står (inte på en borg) får de börja om i
mitten. Borgarna (kryss, tre per arm) är säkra, och man får inte landa på en borg där en motståndare står.
Räcker kastet hela vägen hem går pjäsen hem. Först med alla pjäser hemma vinner.

Förenklingar: man får gå ut med vilket kast som helst, inget exakt kast hem, och man spelar var för sig (inte i lag).
Turordning motsols: röd (nedre armen), grön, gul, svart. Mot Kotten: du är röd, Kotten gul.

Kotten: Snäll = slumpvis tillåtet drag. Klurig = knuff, hem, borg, längst. Mästare = dessutom risken att bli
knuffad (sannolikheten för motståndarnas snäckkast) och att flytta pjäser som står i fara.

På små skärmar räcker det att trycka nära en pjäs som får flytta.

## Testkrok

```js
__pc.start(lage, niva, { pjaser, spelare })   // lage 'lar' | 'kotten' | 'tva', niva 0–2, pjaser 2 | 4, spelare 2–4
__pc.state()                                  // pos (-1 = mitten, 0–82 bana, 83 = hemma), tur, kast, steg, fas, lagliga drag
__pc.kasta(k)                                 // kasta; k = antal snäckor med öppningen upp (0–6) tvingar resultatet
__pc.valj(fran)                               // flytta pjäsen på banposition fran (-1 = en från mitten)
__pc.snabb(true)                              // utan animation
__pc.motor                                    // nytt, drag, gor, kottensVal, kastSlump, pass, BANA
```

## Filerna

- `index.html` — enda sidan (startskärm, spelskärm, kortet "Var kommer spelet ifrån?", slutkortet).
- `app.js` — motor, Kotten, brädet (SVG), övningen "Lär dig" och testkroken.
- `info.js` — seriens fakta för just det här spelet (karta, tidslinje, "Visste du?", ordet, släktträdet).
- `ram.js`, `bas.css` — seriens gemensamma ram (*Världens spel*), samma filer i alla spelen.
- `kotten.js`, `kotten/hej-utan.svg`, `sma-ljud.js`, `Dockerfile`, `deploy/nginx.conf` — som i de andra apparna.
- `larare.html` — lärarsidan: regler, vad eleverna tränar, Lgr22, historien med källor, AI.
- `sw.js`, `manifest.webmanifest`, `icon-180.png`, `icon-512.png`, `delningsbild.png` — offline, hemskärm och delning.

Inga beroenden, inget byggsteg, inga anrop utanför appen när den körs. Inga röstfiler: små ljud kommer från
`sma-ljud.js` (`__sma('plock' | 'plats' | 'stjarna' | 'knapp')`), ingen talsyntes.

## AI

Texten, reglerna och koden skrevs med AI när spelet byggdes och ligger färdiga i appen. Kotten är vanlig
programkod i webbläsaren, inte en AI-tjänst. Inget skickas till någon AI när barnet spelar, inget barns data
lämnar enheten och barnet kan därför aldrig få ett oväntat svar.

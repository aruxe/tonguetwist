# Sju sjösjuka

Kappsegling för tungan: läs tungvrickaren högt, varje rätt ord driver din båt mot mål.
En fristående sajt som bygger på samma idé som SpeakRacer men inte delar kod, data eller drift med den.

- `public/` är hela webbplatsen, utan byggsteg.
- `public/js/match.js` avgör vilka ord som räknas som rätt.
- `api/ws.js` och `lib/rooms.js` är WebSocket-funktionen som sköter rum och heat.
- Talet tolkas av webbläsaren (Web Speech API). Utan stöd får man skriva ramsan.

```sh
npm install
npm run dev   # http://localhost:3000
npm test
```

## Drift

Vercel-projektet heter `sju-sjosjuka`, med den här mappen som rot.

Rummen ligger i minnet hos en funktionsinstans. Blir trafiken så stor att Vercel startar flera
instanser kan två vänner hamna på olika, och då behövs en delad Redis bakom `lib/rooms.js`.

# Mapa božích muk v ČR

Interaktivní mapa božích muk, výklenkových kapliček a křížů u cest v celé České republice.
Data pocházejí z OpenStreetMap a mapa je stylizovaná jako ručně kreslený pergamen (inspirace Kingdom Come: Deliverance).

## Co je v balíčku

| Soubor | K čemu slouží |
|---|---|
| `index.html` | celý web (Leaflet + shlukování značek, styl, logika) |
| `scripts/fetch-data.mjs` | stáhne data z Overpass API do `data/muka.json` (Node 18+) |
| `.github/workflows/deploy.yml` | každý týden obnoví data a nasadí web na GitHub Pages |

## Vyzkoušení na počítači

**Windows:** dvakrát klikněte na `spustit.bat`. Spustí malý webový server a otevře mapu na `http://localhost:8000`
(potřebuje Python nebo Node.js). Když soubor `data/muka.json` chybí, stránka se zeptá přímo Overpass API
(trvá to zhruba 20–60 s) a stažená data si na týden zapamatuje.

Pozor: otevřít `index.html` dvojklikem (adresa `file://…`) **nestačí**. Mapový podklad se sice ukáže,
ale servery Overpass od roku 2026 odmítají dotazy bez hlavičky Referer, a stránka otevřená ze souboru ji neposílá.

S předem staženými daty (rychlejší):

```
node scripts/fetch-data.mjs
python3 -m http.server 8000      # pak otevřít http://localhost:8000
```

## Zveřejnění zdarma na GitHub Pages

1. Na GitHubu založte nový veřejný repozitář, např. `bozi-muka`.
2. Nahrajte do něj obsah této složky (včetně skryté složky `.github`).
   ```
   git init && git add . && git commit -m "Mapa božích muk"
   git branch -M main
   git remote add origin https://github.com/UZIVATEL/bozi-muka.git
   git push -u origin main
   ```
3. V repozitáři otevřete **Settings → Pages** a jako *Source* zvolte **GitHub Actions**.
4. V záložce **Actions** spusťte workflow (nebo počkejte na ten, který se spustil po pushi).
   Web poběží na `https://UZIVATEL.github.io/bozi-muka/`. Data se obnovují každé pondělí.

Vlastní doména: v Settings → Pages vyplňte *Custom domain* a u registrátora nastavte CNAME na `UZIVATEL.github.io`.

Jiný hosting (vlastní server, Netlify, Cloudflare Pages): nahrajte `index.html` a `data/muka.json`
a data obnovujte cronem přes `node scripts/fetch-data.mjs`.

## Co se zobrazuje

- `historic=wayside_shrine` → **boží muka a kapličky** (výchozí vrstva)
- `historic=wayside_cross` → **kříže u cest** (zapínají se zaškrtnutím)

V okně u každého bodu je název, nápis, rok, materiál, fotka z Wikimedia Commons (pokud je v OSM uvedená)
a odkazy na Mapy.cz, záznam v OSM a Wikipedii. Chybějící boží muka můžete doplnit přímo do OpenStreetMap
a při příští aktualizaci se na mapě objeví.

## Panorama z Mapy.com a Street View

Po kliknutí na boží muka se v okně ukáže náhled panoramatu z Mapy.com natočený přímo na daný bod.
Kliknutím na náhled se otevře celé panorama, ve kterém se dá rozhlížet a chodit (zavírá se klávesou Esc).
Odkaz **Street View** otevře v nové záložce Google Street View na tomtéž místě.

Panorama potřebuje bezplatný API klíč:

1. Na https://developer.mapy.com se přihlaste účtem Seznamu, založte projekt a vytvořte API klíč (tarif Basic).
2. Vložte ho do řádku `const MAPY_API_KEY = '…';` v `index.html`. (Volitelně ho při nasazení přepíše
   tajemství repozitáře `MAPY_API_KEY`, pokud je nastavené.) Klíč je na stránce stejně veřejně vidět,
   chrání ho omezení HTTP referer.
3. V nastavení klíče na developer.mapy.com přidejte omezení **HTTP referer** na `UZIVATEL.github.io`
   (a pro testování `localhost:*`).

Tarif Basic má 250 000 kreditů měsíčně zdarma. Jeden náhled stojí 4 kredity (≈ 60 000 otevřených bublin
za měsíc), celé panorama se platí po dlaždicích. Klíč je ve zdrojovém kódu stránky veřejně vidět. To je u mapových
API běžné, ale sledujte spotřebu v účtu na developer.mapy.com.

Bez klíče mapa funguje dál, jen místo náhledu zůstanou odkazy na Mapy.com a Street View.
Google Street View nejde vložit přímo do stránky bez placeného klíče Google, proto je jen jako odkaz.

## Mapové podklady a licence

- Vrstva **Kreslená** (výchozí): vlastní vektorový styl v `index.html` (funkce `styleDrawn`) nad dlaždicemi
  [OpenFreeMap](https://openfreemap.org) (data OSM, schéma OpenMapTiles, zdarma bez klíče) a stínovaným reliéfem Esri.
- Vrstva **Krajina**: OpenTopoMap (data OSM, vrstevnice SRTM). Ve stylu staré mapy působí nejlépe.
- Vrstva **Cesty**: standardní dlaždice OpenStreetMap.
- Sépiový pergamenový vzhled vzniká čistě v CSS, dlaždice se nijak neupravují.
- Data © přispěvatelé OpenStreetMap, licence ODbL. Uvedení autorů v rohu mapy neodstraňujte.

Bezplatné dlaždice OSM a OpenTopoMap jsou určené pro menší provoz. Pokud by web získal velkou návštěvnost,
přejděte na vlastní nebo placený dlaždicový server (např. MapTiler, Stadia Maps, Thunderforest).
Ve skriptu stačí změnit URL v `L.tileLayer(...)`.

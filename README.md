# Media Bar

![Stack](https://img.shields.io/badge/Stack-C%23%20%2B%20JavaScript-512BD4)
![Licenza](https://img.shields.io/badge/Licenza-DBDPL-lightgrey)
![Versione](https://img.shields.io/badge/Versione-3.0.0.0-blue)
[![.NET](https://img.shields.io/badge/.NET-net9.0%20%7C%20net10.0-512BD4)](https://dotnet.microsoft.com/)
[![Jellyfin](https://img.shields.io/badge/Jellyfin-10.11.x%20%7C%2012.x-00A4DC)](https://jellyfin.org/)

Plugin Jellyfin che aggiunge la Media Bar, la barra dei contenuti in
evidenza, alla pagina home dell'interfaccia web. Il frontend
(JavaScript e CSS) è il lavoro originale di MakD, incluso in questo
repository; il plugin C# lo inietta in `index.html` tramite il plugin
[File Transformation][file-transformation].

Questo repository è un fork personale di
[IAmParadox27/jellyfin-plugin-media-bar][upstream-plugin],
a sua volta basato su [MakD/Jellyfin-Media-Bar][upstream-frontend].

## Stato

- Fork personale mantenuto da LightYagami28/LightYagamiDeveloper. Non
  pubblica release proprie: si installa compilandolo (vedi sotto) o si
  usa il plugin upstream.
- Versione dell'assembly: `3.0.0.0` (`src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj`).
- Allineato periodicamente all'upstream; le modifiche sono registrate in [CHANGELOG.md](CHANGELOG.md).

## Compatibilità

Il progetto viene compilato per due linee di Jellyfin, scelte dalla proprietà `JellyfinVersion`:

| Jellyfin | Target framework | Note |
| --- | --- | --- |
| 10.11.x | `net9.0` | Jellyfin NuGet 10.11.9 per la 10.11.10 |
| 12.x | `net10.0` | valore predefinito: `JellyfinVersion=12.4.0` |

Il plugin richiede inoltre il plugin **File Transformation** installato
su Jellyfin (viene cercato a runtime nell'AssemblyLoadContext).

## Installazione

### Plugin upstream

Per usare la versione di IAmParadox27:

1. Aggiungi
   `https://www.iamparadox.dev/jellyfin/plugins/manifest.json` ai
   repository dei plugin di Jellyfin.
2. Installa `Media Bar` dal catalogo.
3. Riavvia Jellyfin e forza il refresh della pagina web.

### Questo fork (build locale)

Non ci sono release pubblicate per questo fork, quindi va compilato e
copiato a mano.

```sh
# per Jellyfin 12.x (default)
dotnet build src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj

# per Jellyfin 10.11.x
dotnet build src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj -p:JellyfinVersion=10.11.10
```

L'output finisce in `src/Jellyfin.Plugin.MediaBar/bin/Debug/net10.0/`
(oppure `net9.0/` per la 10.11). Copia il contenuto della cartella in
`<configurazione Jellyfin>/plugins/MediaBar/`, riavvia Jellyfin e forza
il refresh della pagina. Il progetto ha già un target `PostBuild`
opzionale che, se esiste
`C:\ProgramData\Jellyfin\Server_10_11\plugins\MediaBar`, copia
automaticamente l'output nelle cartelle di installazione locali.

Requisiti per compilare: .NET SDK 9 o successivo (verificato con SDK `11.0.101`).

## Uso

- La barra appare nella home dell'interfaccia web di Jellyfin.
- La configurazione del plugin è in Dashboard → Plugin → Media Bar:
  abilitazione, versione degli asset (`embedded` usa i file inclusi nel
  plugin, altrimenti un ref jsDelivr), playlist usata per gli avatar e
  parametri della barra (`WebConfig`: intervallo di rotazione, numero
  massimo di elementi, trailer, animazioni, ecc.).
- La lista degli elementi mostrati può essere personalizzata con il file
  `avatars/list.txt` (ID di elementi, una riga per ID, righe `#` come
  commenti) oppure con righe filtro: `genre:`, `tag:`, `studio:`,
  `year:`, `person:`, `rating:`. Le virgole valgono come "oppure" e più
  righe si sommano.
- L'ingranaggio sulla barra apre le impostazioni salvate nel browser.

Istruzioni dettagliate sul frontend sono nel README originale di [MakD](https://github.com/MakD/Jellyfin-Media-Bar).

## Sviluppo e verifica

Non esiste un progetto di test nel repository: la verifica automatica è
la compilazione, che deve terminare con 0 errori e 0 avvisi.

```sh
dotnet build src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj
```

Il repository non ha una pipeline CI di build (`.github/workflows`
contiene solo `stale.yml`).

## Struttura

```text
src/Jellyfin.Plugin.MediaBar/    plugin C# (.NET)
  MediaBarPlugin.cs             entry point, configurazione, pagina di settings
  Controllers/                  MediaBarController: asset, avatars list, WebConfig
  Services/StartupService.cs    registra le trasformazioni in File Transformation
  Helpers/TransformationPatches  patch di index.html e avatars/list.txt
  JellyfinVersionSpecific/      codice per 10.11, 10.11.9 e 12.x
  Configuration/                PluginConfiguration e config.html
slideshowpure.js / .css          frontend della Media Bar (MakD)
img/                            immagini
```

Dettagli in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Licenza

DBAD (Don't Be a Dick) Public License 1.2, Copyright (C) 2025 MakD.
Non è una licenza OSI. Vedi [LICENSE.md](LICENSE.md).

## Crediti

- [MakD](https://github.com/MakD) per
  [Jellyfin-Media-Bar](https://github.com/MakD/Jellyfin-Media-Bar),
  frontend e concept originale.
- [IAmParadox27](https://github.com/IAmParadox27) per
  [jellyfin-plugin-media-bar][upstream-plugin],
  l'integrazione come plugin Jellyfin.
- [BobHasNoSoul](https://github.com/BobHasNoSoul), SethBacon e
  [TedHinklater](https://github.com/tedhinklater) per l'influenza sui
  progetti featured content da cui nasce la Media Bar.
- Decoder BlurHash adattato dall'implementazione TypeScript di
  [Wolt](https://github.com/woltapp/blurhash/tree/master/TypeScript),
  attribuita nel sorgente.

## Altri documenti

[CHANGELOG.md](CHANGELOG.md), [CONTRIBUTING.md](CONTRIBUTING.md),
[SECURITY.md](SECURITY.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
[CITATION.cff](CITATION.cff).

[file-transformation]:
  https://github.com/IAmParadox27/jellyfin-plugin-file-transformation
[upstream-plugin]: https://github.com/IAmParadox27/jellyfin-plugin-media-bar
[upstream-frontend]: https://github.com/MakD/Jellyfin-Media-Bar

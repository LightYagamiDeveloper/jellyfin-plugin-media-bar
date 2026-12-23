# Architettura

Il plugin è composto da due parti: il frontend della Media Bar (JavaScript/CSS di MakD, incluso nel repository) e un plugin Jellyfin in C# che lo inietta nell'interfaccia web.

## Flusso

1. `Services/StartupService` è un `IScheduledTask` eseguito all'avvio di Jellyfin. Cerca l'assembly del plugin File Transformation nel contesto di caricamento e registra due trasformazioni tramite `PluginInterface.RegisterTransformation`:
   - `index.html` → `TransformationPatches.IndexHtml`
   - `avatars/list.txt` → `TransformationPatches.AvatarsList`
2. File Transformation richiama i metodi registrati ogni volta che Jellyfin serve quei file.
3. `TransformationPatches.IndexHtml` inserisce il contenuto di `Inject/index.html` prima di `</head>`, risolvendo `{{AssetBaseUrl}}`:
   - `../MediaBar` quando si usano gli asset inclusi nel plugin (`embedded`);
   - l'URL jsDelivr del repository IAmParadox27 quando è impostata una versione esplicita.
4. `Inject/index.html` carica `slideshowpure.css` e `slideshowpure.js` e inizializza `MediaBarConfigHandler`, che legge la configurazione da `/MediaBar/WebConfig` e la applica a `window.slideshowPure.CONFIG`.
5. `Controllers/MediaBarController` serve gli asset inclusi (`GET /MediaBar/{file}`), restituisce la `WebConfig` e gestisce `POST /MediaBar/Avatar/List`, usato dal frontend per la lista elementi.

## Componenti

| File | Ruolo |
| --- | --- |
| `MediaBarPlugin.cs` | `BasePlugin<PluginConfiguration>` con `IHasWebPages`: espone la pagina di configurazione inclusa come risorsa. |
| `PluginServiceRegistrator.cs` | `IPluginServiceRegistrator`; attualmente non registra servizi. |
| `Services/StartupService.cs` | Registra le patch su File Transformation all'avvio. |
| `Helpers/TransformationPatches.cs` | Patch di `index.html` e generazione di `avatars/list.txt`. |
| `Controllers/MediaBarController.cs` | Endpoint HTTP del plugin. |
| `Configuration/PluginConfiguration.cs` | Impostazioni: abilitazione, versione asset, playlist avatar, `WebConfig`. |
| `Configuration/config.html` | Interfaccia della pagina di configurazione. |
| `Inject/index.html` | Tag script e CSS iniettati nella pagina home. |
| `JellyfinVersionSpecific/` | Codice selezionato a compilazione per 10.11, 10.11.9 e 12.x, dove cambiano le API di Jellyfin. |

## Generazione della lista avatar

Se `UseAvatarsFile` è attivo, il contenuto di `avatars/list.txt` viene restituito invariato. Altrimenti il plugin cerca tra gli utenti una playlist con nome `AvatarsPlaylist`, raccoglie gli elementi visibili all'utente della playlist, converte gli episodi nella serie, rimuove i duplicati, mescola gli ID e scrive una lista nel formato letto dal frontend (prima riga: nome della playlist).

## Frontend

`slideshowpure.js` e `slideshowpure.css` sono la Media Bar di MakD, con le modifiche del fork (sanitizzazione dell'HTML, decoder BlurHash attribuito, decodifica delle stringhe di traduzione). Il file `avatars/list.txt` può contenere ID di elementi oppure righe filtro (`genre:`, `tag:`, `studio:`, `year:`, `person:`, `rating:`).

## Build

Il progetto `src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj` seleziona target framework e versioni dei pacchetti Jellyfin in base a `JellyfinVersion`:

- `10.11.x` → `net9.0`, pacchetto Jellyfin della stessa versione (linea 10.11, ultima `10.11.11`);
- `12.x` → `net10.0`, valore predefinito `12.4.0` (ultima della linea).

```sh
dotnet build src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj
dotnet build src/Jellyfin.Plugin.MediaBar/Jellyfin.Plugin.MediaBar.csproj -p:JellyfinVersion=10.11.11
```

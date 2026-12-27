---
repo: LightYagamiDeveloper/jellyfin-plugin-media-bar
tags: [roadmap]
---
# Roadmap

## Obiettivo

Fork del plugin Jellyfin Media Bar che aggiunge la barra dei contenuti
in evidenza alla home dell'interfaccia web.

## Fatto recente

- Allineamento all'upstream 3.0.2.0 (2026-10-31): supporto a Jellyfin
  12.3 e 12.4 e ultime modifiche da MakD.
- Build per due linee di Jellyfin: `net9.0` (10.11.x, NuGet 10.11.9) e
  `net10.0` (12.x, predefinito 12.4.0).
- README con badge reali, compatibilità, istruzioni di build e
  attribuzione agli autori originali; CHANGELOG con storia verificabile;
  template issue e PR.

## In corso

- Nessuna PR aperta.

## Prossimi passi

1. Verificare la build con `dotnet` per entrambe le versioni di Jellyfin.
2. Allineare il fork quando l'upstream pubblica una nuova release.
3. Decidere se pubblicare release proprie o continuare a usare il
   plugin upstream.

## Problemi noti

- Il fork non pubblica release: si installa solo compilandolo e
  copiando i file a mano.
- Il plugin richiede File Transformation installato su Jellyfin.
- L'assembly dichiara 3.0.0.0 mentre l'upstream è a 3.0.2.0: da
  allineare o spiegare.

## Blocchi

- .NET SDK e un'istanza Jellyfin per provare il plugin (da verificare).
- Decisione di Light su release proprie.

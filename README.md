<div align="center">

<img src="resources/icons/SCOOTER.gif" width="64" alt="">

# Tamarro Simulator 2027

**La versione di Tabboz Simulator, il simulatore di vita da tamarro di fine anni '90, con l'interfaccia rivista per il web e il telefono.**

[![Versione](https://img.shields.io/badge/versione-1.9-000080?style=flat-square)](https://github.com/tongatron/tamarro-simulator-2027)
[![Licenza GPL-3.0](https://img.shields.io/badge/licenza-GPL--3.0-008080?style=flat-square)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-offline%20e%20installabile-c0c0c0?style=flat-square)](#installarlo-come-app)
[![WebAssembly](https://img.shields.io/badge/motore-WebAssembly-654ff0?style=flat-square)](https://github.com/andreax79/novantotto)

### [▶ Gioca ora](https://tamarrosimulator2027.tongatron.org/)

<img src="app/originale.jpg" width="560" alt="Finestre del Tabboz Simulator originale per Windows: personaggio, statistiche, lavoro, scooter e famiglia.">

<sub>Il Tabboz Simulator originale su Windows 98.</sub>

</div>

---

## Cos'è

Tamarro Simulator 2027 è la versione di Tabboz Simulator con l'interfaccia rivista per web e telefono.

Tabboz Simulator è un gioco per Windows uscito tra il 1997 e il 2000, firmato **Obscured Truckware**
(Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri). Sei un ragazzo di provincia con 10.000 lire
in tasca: devi sopravvivere a scuola, famiglia e compagnia, comprarti lo scooter giusto e farti vedere in discoteca.

Andrea Bonomi lo ha portato nel browser compilando il codice C originale in WebAssembly con
[Novantotto](https://github.com/andreax79/novantotto). Tamarro Simulator 2027 parte da quel port e ne rifà l'interfaccia
per renderlo comodo da giocare nel browser e sul telefono, senza toccare il motore di gioco.

## Come si gioca

| | |
|---|---|
| 💰 **Soldi** | Parti con 10.000 lire e una paghetta settimanale. Chiedine altri a papà, o trovati un lavoro. |
| 😎 **Reputazione e figosità** | Vestiti firmati, scooter truccato, serate in disco. Tutto conta. |
| 📚 **Scuola** | Studia, minaccia o corrompi i prof per tenere su il profitto. |
| 🛵 **Scooter** | Compralo dal concessionario, truccalo, riparalo e non restare senza benzina. |
| ❤️ **La tipa** | Trovala, tienila e occhio al rapporto. |

Il gioco salva da solo a ogni cambio di giornata, oppure quando chiudi la partita dal menu.

## Cosa cambia in Tamarro Simulator 2027 (versione 1.9)

- **Stile Windows 98**: finestre grigie in rilievo, barre del titolo blu e pulsanti con la spunta verde, come nell'originale.
- **A misura di schermo**: su computer tutto in una schermata senza scroll, sul telefono finestre e pulsanti a misura di dito.
- **Si gioca offline**: dopo il primo caricamento il gioco funziona anche senza connessione.
- **Installabile come app**: icona sulla schermata Home e apertura a schermo intero, con una guida passo passo per iPhone e Android.
- **Audio on/off**: un pulsante nella barra in alto spegne i suoni e ricorda la scelta.
- **Pagina di benvenuto**: al primo accesso spiega il gioco, poi si va dritti alla partita.
- **Copia del salvataggio**: una copia di riserva della partita, da ripristinare dalla schermata iniziale.
- **Condividi il tuo status**: un'immagine con ritratto, soldi, reputazione e livello da mandare agli amici.
- **Gioca su un altro dispositivo**: un link (e un QR code sul telefono) con dentro la partita, per continuarla su un altro telefono o computer. I dati stanno dopo il `#` del link e non passano dal server.
- **Anteprima dei link**: titolo, descrizione e immagine quando condividi il gioco.

## Installarlo come app

- **Android e Chrome/Edge**: tocca **Installa** nella schermata iniziale.
- **iPhone e iPad**: in Safari apri **Condividi** e scegli **Aggiungi alla schermata Home**.

## Sviluppo

Serve solo Python per avviare un server locale:

```shell
python3 -m http.server 8765 --bind 127.0.0.1
```

Poi apri <http://127.0.0.1:8765/>. I percorsi sono relativi, quindi il gioco funziona anche sotto una
sottocartella, ad esempio su GitHub Pages.

Dopo aver modificato i file del gioco, rigenera l'elenco dei file per la cache offline:

```shell
python3 build-offline.py
```

Per ricompilare il motore servono [Emscripten](https://emscripten.org/) e Python 3.8 o superiore:

```shell
make build   # compila zarrosim.wasm
make rc      # rigenera le finestre dai file .rc
make format  # formatta il codice C
```

### Dove sono le cose

| File | Cosa contiene |
|---|---|
| `index.html` | Pagina di benvenuto, schermata iniziale e avvio del motore |
| `mobile.css` | Stile Windows 98 e layout per telefono |
| `mobile.js` | Riorganizza le finestre del gioco originale per schermi piccoli |
| `app/` | Icone, audio on/off, installazione e condivisione |
| `manifest.webmanifest`, `sw.js` | App installabile e cache offline |
| `*.c`, `*.h` | Codice sorgente originale del gioco |

## Crediti

- **Gioco originale**: Obscured Truckware, 1997–2000 (Andrea Bonomi, Emanuele Caccialanza, Daniele Gazzarri)
- **Port WebAssembly**: [Andrea Bonomi](https://github.com/andreax79/tabboz) con [Novantotto](https://github.com/andreax79/novantotto)
- **Stile Windows 98**: ispirato a [98.css](https://github.com/jdan/98.css) di Jordan Scales
- **Tamarro Simulator 2027**: <img src="app/tongatron.svg" width="12" alt=""> [tongatron.org](https://tongatron.org/)

## Licenza

Software libero distribuito con licenza [GPL-3.0](LICENSE), come il progetto originale.

[![GPL 3](https://www.gnu.org/graphics/gplv3-or-later.png)](https://www.gnu.org/licenses/gpl-3.0.en.html)

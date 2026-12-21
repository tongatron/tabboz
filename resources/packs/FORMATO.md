# Formato dei simulatori (pacchetti)

Lo stesso motore (il Tabboz Simulator originale, in C) gioca simulatori diversi. Ogni simulatore è un file JSON in questa cartella che **ridefinisce solo quello che cambia**: tutto quello che manca resta come nel Tabboz del 1998.

Per aggiungerne uno:
1. crea `resources/packs/<id>.json` (vedi sotto);
2. aggiungilo all'elenco `ELENCO` in `app/pacchetti.js` (id, nome, anno, sottotitolo);
3. esegui `python3 build-offline.py`, così funziona anche offline.

Ogni simulatore ha il suo salvataggio (chiave di registro `Software\Obscured Truckware\Simulatori\<id>`), quindi le partite non si mescolano. Si può aprire direttamente con `?sim=<id>` nell'indirizzo.

## Campi

```json
{
  "formato": 1,
  "nome": "Maranza Simulator",
  "descrizione": "Una riga per chi sceglie.",
  "valuta": "euro",
  "tabelle": { ... },
  "stringhe": { "300": "Ti ha visualizzato e non ti ha risposto..." },
  "testi": { "Concessionario": "Monopattini & Affini" },
  "finestre": { "4": { "Splush": "Serata Trap Drip" } },
  "sostituzioni": [["scooter", "mezzo"]],
  "immagini": { "bitmaps/1205.png": "maranza/1205.png" }
}
```

| Campo | Cosa fa |
|---|---|
| `valuta` | `"euro"` mostra i soldi in euro (il motore conta in migliaia di lire e divide per 2: i numeri delle tabelle restano in lire). `"lire"` o assente: lire. |
| `tabelle` | Oggetti, prezzi ed effetti, letti dal motore all'avvio (`pacchetto.c`). Vedi sotto. |
| `stringhe` | Le frasi del gioco, con gli stessi numeri di `resources/strings/strings.json`: solo quelle che cambiano. |
| `testi` | Sostituzione **esatta** di un testo che compare nelle finestre o nei messaggi (spazi e a capo non contano). |
| `finestre` | Come `testi`, ma valida solo nella finestra con quel numero (`resources/dialogs/includes/<n>.inc.html`). Ha la precedenza su `testi`. |
| `sostituzioni` | Coppie `[da, a]` applicate in ordine dentro i testi che non hanno una sostituzione esatta. Le più lunghe vanno prima ("Footsmocker II" prima di "Footsmocker"). |
| `immagini` | Immagini sostitutive, con il percorso dentro `resources/` come chiave e un file dentro `resources/packs/` come valore. |

## Tabelle

Ogni tabella è una lista nello stesso ordine del codice C. Ogni elemento è un oggetto con i soli campi che cambiano, oppure `null` per lasciarlo com'è.

| Tabella | Righe | Campi | Nel codice |
|---|---|---|---|
| `mezzi` | 8 (0 = nessuno, 7 = auto segreta) | `nome` (max 29 caratteri), `prezzo`, `velocita`, `marmitta`, `carburatore`, `cilindrata`, `filtro`, `figosita` | `ScooterMem`, scooter.c |
| `pezzi` | 15 numeri: 3 marmitte, 4 carburatori, 4 cilindrate, 4 filtri | prezzo | `PezziMem`, scooter.c |
| `vestiti` | 18 (0 vuoto; 1–6 giubbotti, 7–10 pantaloni, 11–17 scarpe) | `prezzo`, `figosita` | `VestitiMem`, vestiti.c |
| `palestra` | 4 (1 mese, 6 mesi, 1 anno, lampada) | `prezzo`, `figosita` | `PalestraMem`, vestiti.c |
| `fumo` | 24 | `nome`, `prezzo`, `condensato`, `nicotina`, `figosita` | `SizeMem`, vestiti.c |
| `locali` | 9 (0 vuoto) | `prezzo`, `selezione` (figosità minima), `reputazione`, `figosita`, `chiuso` (1 = lunedì… 0 = mai), `fuori_porta` (1 = serve il mezzo) | `DiscoMem`, disco.c |
| `lavori` | 9 (0 vuoto) | `nome`, `fuori_porta` | `LavoroMem`, lavoro.c |
| `materie` | 10 (0 vuoto) | `nome` | `MaterieMem`, scuola.c |
| `telefoni` | 3 | `nome`, `prezzo`, `figosita`, `dual` | `CellularMem`, telefono.c |
| `operatori` | 9 (3 abbonamenti, 6 ricariche) | `nome`, `prezzo`, `credito`, `figosita`, `abbonamento`, `solo_dual` | `AbbonamentMem`, telefono.c |

I prezzi sono in migliaia di lire, come nel codice originale.

## Regole pratiche

- Le frasi con `%s` (descrizioni dei locali, 101–108) devono tenere il segnaposto, e il giorno di chiusura scritto deve corrispondere a `chiuso`.
- Le frasi di scuola 1031–1040 finiscono con uno spazio: il gioco ci attacca il nome della materia.
- Le finestre hanno spazio fisso: testi molto più lunghi dell'originale vanno provati a schermo.
- Per i marchi si usano nomi parodia, come faceva l'originale (Magutty, Malborro).

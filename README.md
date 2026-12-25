# Sarabanda

Quiz musicale da salotto. Il PC del giudice suona le canzoni, le squadre si prenotano dal telefono: chi preme per primo risponde.

Funziona sulla rete di casa, anche senza internet: basta che PC e telefoni siano sullo stesso WiFi.

## Avvio

**Con l'eseguibile (Windows):** doppio click su `SarabandaGame.exe`. Le cartelle `public`, `Facce`, `Sounds` e `Hint` devono stare accanto al file.

**Con Node.js 18 o successivo:**

```bash
npm install
npm start
```

Poi, sul PC, apri `http://localhost:3000`. Le squadre inquadrano il QR che appare nella pagina.

### Giudicare dal divano

Sul PC premi **Giudica dal telefono** e inquadra il codice: il telefono diventa un telecomando con gli stessi comandi del PC. Le canzoni si caricano sul PC, che continua a suonarle: la sua pagina deve restare aperta. Dopo averla ricaricata, il browser può chiedere un click sulla pagina prima di far partire l'audio.

Il codice vale finché il server resta acceso. Non mostrarlo alle squadre: chi lo inquadra comanda la partita. Lo stesso indirizzo (`/?k=...`) è scritto nella finestra del server. Se la pagina sul PC è chiusa, può suonare un altro dispositivo: si preme **Suona da qui** e si caricano lì le canzoni.

## Modalità film

Nella prima schermata, sotto **Si gioca con**, scegli **Film**: sul palco si vede uno spezzone e bisogna indovinare il film. Quando una squadra si prenota il video si ferma. La scaletta dei film è separata da quella delle canzoni; per aggiungerne altri basta trascinare nella pagina i video (MP4, M4V, WebM) mentre è scelto Film: il nome del file è il titolo.

Gli spezzoni durano fino a 40 secondi e sono presi dai trailer italiani ufficiali del catalogo Apple: ripartono da capo finché qualcuno indovina e funzionano senza internet. Stanno in `public/film/` (circa 2 GB), che non finisce su Git perché i film sono protetti da diritto d'autore. Su un altro PC copia la cartella, oppure scaricali di nuovo:

```bash
npm run film
```

L'elenco è in `tools/film.json`: `start` è il secondo da cui parte lo spezzone, `length` quanto dura. Dopo averlo cambiato, ripeti `npm run film`.

## Come si gioca

1. Trascina le canzoni nella pagina. Restano salvate nel browser anche se la ricarichi. Il nome del file è il titolo da indovinare.
2. Le squadre si iscrivono dal telefono: nome, suono e una faccia, la loro in foto o una delle facce buffe pronte. La faccia diventa un omino con braccia e gambe.
3. Premi **Si comincia**, poi **Nuova canzone**. Dopo il conto alla rovescia parte la musica e si accendono i buzzer.
4. Quando una squadra si prenota la musica si ferma e tu giudichi la risposta.
   - Giusto: il titolo viene svelato.
   - Sbagliato: la musica riparte per le altre squadre. Chi ha sbagliato resta fuori fino alla prossima canzone.

| Tasto | Cosa fa |
|---|---|
| `SPAZIO` | Nuova canzone |
| `R` | Rivela il titolo |
| `1` `2` `3` | Giudica la risposta, nell'ordine dei bottoni |

### Regole (icona dell'ingranaggio)

- **Classico:** giusto +1, sbagliato -1
- **Titolo e artista:** entrambi +2, uno solo +1, nessuno -2
- **10 secondi per rispondere**, con gong finale
- **Chi sbaglia può riprovare** sulla stessa canzone
- **Obiettivi a punti**, per esempio `5, 10, 20`: la prima squadra che arriva a ognuno si prende il palco con una stella della musica in pixel art. All'ultimo obiettivo salgono tutte. Un tocco o `SPAZIO` salta l'animazione

I primi tre in classifica portano la corona d'oro, d'argento e di bronzo (serve almeno un punto; a pari punti, stessa corona).

I punti si correggono a mano con `-` e `+` sotto ogni squadra.

### Se un telefono si scollega

La squadra rientra da sola, con i suoi punti. Per rientrare da un altro telefono, si sceglie la squadra nella pagina di iscrizione e il giudice conferma.

### La foto

Si scatta dal telefono o si prende dalla galleria, poi si trascina e si ingrandisce finché la faccia riempie l'ovale: tutto il resto viene ritagliato. La riduzione in pixel art avviene sul telefono: al PC arriva solo l'immagine da 128x128 pixel, tenuta in memoria e mai salvata su disco. Sparisce a fine partita.

## Personalizzare

- **Facce:** metti PNG, JPG, WebP o GIF in `Facce/`; il nome del file è il nome della faccia. Le foto vengono ritagliate a ovale, i PNG trasparenti restano come sono; delle GIF si usa solo il primo fotogramma. Le facce di serie sono disegnate in `tools/facce.js` e si rigenerano con `npm run facce`.
- **Musica degli artisti:** quando una stella sale sul palco parte la sua canzone. Metti gli MP3 in `public/musica/` con questi nomi: `freddie`, `michael`, `bowie`, `angus`, `celentano`, `carra` (per esempio `michael.mp3`). Partono dall'inizio del file, quindi ritaglia il pezzo migliore: lo spettacolo dura 13 secondi, 22 all'ultimo obiettivo. Se un file manca, suona la fanfara. La cartella non finisce su Git, perché le canzoni sono protette da diritto d'autore.
- **Suoni:** MP3, WAV, OGG o M4A in `Sounds/`.
- **Nomi suggeriti:** `Hint/nomi_squadre.txt` e `Hint/nomi_membri.txt`, separati da virgole. I nomi delle squadre possono avere al massimo 24 caratteri.
- **Grafica:** gli sprite sono disegnati a caratteri in `public/js/pixel.js`, i cantanti in `public/js/singers.js`, le loro scene in `public/js/celebrate.js`.

## Struttura

```
server.js            stato della partita e regole dei buzzer
public/index.html    console del giudice   (js/host.js, js/player.js, js/songs.js)
public/mobile.html   telefono              (js/phone.js, js/photo.js)
public/js/celebrate.js, singers.js   spettacolo di chi raggiunge un obiettivo
public/js/omino.js   l'omino animato di ogni squadra
public/js/pixel.js   sprite, sfondi e aiuti condivisi
tools/facce.js       disegna le facce buffe
tools/film.js        scarica gli spezzoni elencati in film.json
```

## Rigenerare l'eseguibile

```bash
npm run build
```

Le pagine in `public/` vengono lette dalla cartella: l'eseguibile va rigenerato solo quando cambia `server.js` o una dipendenza.

## Problemi comuni

- **Il telefono non apre la pagina:** controlla che sia sullo stesso WiFi (non la rete ospiti) e che il firewall di Windows consenta la porta 3000. Se il PC ha più reti, scegli quella giusta nel menu sotto il QR.
- **"La porta 3000 è già occupata":** Sarabanda è già aperto in un'altra finestra. Oppure usa un'altra porta con la variabile `PORT`.
- **Lo schermo del telefono si spegne:** su alcuni modelli il blocco dello spegnimento non funziona. Il telefono rientra comunque da solo quando si riaccende.

Font: Press Start 2P e Jersey 10 (licenza OFL, in `public/fonts/`).

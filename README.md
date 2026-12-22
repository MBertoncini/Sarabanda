# Sarabanda

Quiz musicale da salotto. Il PC del giudice suona le canzoni, le squadre si prenotano dal telefono: chi preme per primo risponde.

Funziona sulla rete di casa, anche senza internet: basta che PC e telefoni siano sullo stesso WiFi.

## Avvio

**Con l'eseguibile (Windows):** doppio click su `SarabandaGame.exe`. Le cartelle `public`, `GIF`, `Sounds` e `Hint` devono stare accanto al file.

**Con Node.js 18 o successivo:**

```bash
npm install
npm start
```

Poi, sul PC, apri `http://localhost:3000`. Le squadre inquadrano il QR che appare nella pagina.

### Giudicare dal divano

Sul PC premi **Giudica dal telefono** e inquadra il codice: il telefono diventa un telecomando con gli stessi comandi del PC. Le canzoni si caricano sul PC, che continua a suonarle: la sua pagina deve restare aperta. Dopo averla ricaricata, il browser può chiedere un click sulla pagina prima di far partire l'audio.

Il codice vale finché il server resta acceso. Non mostrarlo alle squadre: chi lo inquadra comanda la partita. Lo stesso indirizzo (`/?k=...`) è scritto nella finestra del server. Se la pagina sul PC è chiusa, può suonare un altro dispositivo: si preme **Suona da qui** e si caricano lì le canzoni.

## Come si gioca

1. Trascina le canzoni nella pagina. Restano salvate nel browser anche se la ricarichi. Il nome del file è il titolo da indovinare.
2. Le squadre si iscrivono dal telefono: nome, suono e una foto di gruppo (o una delle immagini pronte).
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

### La foto di gruppo

Si scatta dal telefono o si prende dalla galleria, si inquadra trascinandola e diventa pixel art. La riduzione avviene sul telefono: al PC arriva solo l'immagine da 128x128 pixel, tenuta in memoria e mai salvata su disco. Sparisce a fine partita.

## Personalizzare

- **Immagini:** metti GIF, PNG, JPG o WebP in `GIF/`, poi lancia `npm run gif`. Crea in `GIF/pixel/` versioni in pixel art da pochi KB (serve [ffmpeg](https://ffmpeg.org)). Senza questo passaggio il gioco usa gli originali, che possono essere molto pesanti per i telefoni. Con `npm run gif -- --tutte` le rigenera tutte.
- **Suoni:** MP3, WAV, OGG o M4A in `Sounds/`.
- **Nomi suggeriti:** `Hint/nomi_squadre.txt` e `Hint/nomi_membri.txt`, separati da virgole. I nomi delle squadre possono avere al massimo 24 caratteri.
- **Grafica:** gli sprite sono disegnati a caratteri in `public/js/pixel.js`, i cantanti in `public/js/singers.js`, le loro scene in `public/js/celebrate.js`.

## Struttura

```
server.js            stato della partita e regole dei buzzer
public/index.html    console del giudice   (js/host.js, js/player.js, js/songs.js)
public/mobile.html   telefono              (js/phone.js, js/photo.js)
public/js/celebrate.js, singers.js   spettacolo di chi raggiunge un obiettivo
public/js/pixel.js   sprite, sfondi e aiuti condivisi
tools/gif.js         crea le immagini leggere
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

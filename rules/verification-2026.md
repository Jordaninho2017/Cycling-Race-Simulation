# Tour Down Under uomini 2026 · verifica V3.56

Stato di sviluppo fino alla seconda tappa inclusa. Nessuna autorizzazione di rilascio.

- [UCI, Parte II, edizione ottobre 2026](https://assets.ctfassets.net/761l7gh5x5an/6FEzFHeA2oKMBGb5sdIvQ7/8da66a180bbc28aa877c1cbacce6881d/2-ROA-20261019-E.pdf), artt. 2.6.015–021, 2.10.002–008. Verificati spareggi di gara, primi tre tempi per squadra, tabella prologo/tappe (60–2), maglia di leader (10), primi 20 per squadra e 8 per nazione. L'edizione consultata è successiva alla gara. La simulazione accredita la maglia al leader dopo ciascuna frazione conclusa. L'ordine del prologo a pari secondi è quello già mostrato da CRS (dorsale), senza inventare frazioni.
- [Guida ufficiale alle tappe](https://tourdownunder.com.au/blog-articles/your-guide-to-the-2026-santos-tour-down-under-mens-stages). Tanunda ha tre sprint e tre GPM di categoria 3. I chilometri esatti sono quelli del gioco.
- [Risultati ufficiali](https://tourdownunder.com.au/race/mens/results) e [cronometrista Matsport](https://iframe.cycling.matsport.com/competition/2026_TDU). In rankingTypes i risultati IPA, IPE e IME confermano i 15 punteggi di arrivo di Tanunda (183 totali), gli sprint 3/2/1 e i tre GPM 5/3/2. Le colonne bonus confermano 3/2/1 e 10/6/4 secondi. Il prologo non ha punti sprint né abbuoni. Sono stati usati i risultati effettivamente assegnati, perché la configurazione generica degli eventi differisce dai risultati per il prologo e gli arrivi delle tappe 3 e 5. Le scale delle tappe 3–5 sono registrate per confronto, senza abilitarle. Roadbook non recuperato (HTTP 520).
- La lista ufficiale e la classifica IJG del prologo confermano le 20 formazioni e i 19 giovani del campo completo. Il club salvato rimane la base del ranking UCI. Mancano dati su contratti e trasferimenti.
- La vista provvisoria usa le date simulate e include la gara attiva. Il consolidato usa i risultati ricevuti prima del martedì, alla data locale dopo le 02 CET. Il calcolo usa giorni interi e non distingue le ore di ricezione. Per le gare rinviate oltre 52 settimane occorre la data della nuova edizione. Il calendario integra risultati conclusi solo se la voce di archivio contiene un oggetto `uci` con `season`, `editionKey`, `end`, `entries` ed eventualmente `received` e `nextEditionEnd`. Le date sono ISO YYYY-MM-DD. Le voci punti contengono `eventId`, `riderId` (ID ufficiale come stringa), `points` e, solo per generali finali o gare di un giorno, `finalPlace`. Le parità senza dati sono mostrate a pari merito. Restano da verificare gli spareggi di fine stagione e i trasferimenti. Nessuna tappa dopo Uraidla è abilitata dal presente aggiornamento.
- Gli ordini di passaggio vengono ricostruiti dallo storico, dal registro e dai residui delle scale V3.55. Il motore mantiene le scale storiche nei dati grezzi. Le classifiche e CRS SPORT ricalcolano i punti con le scale verificate, senza sommarli ai valori preesistenti.
- La lettura non migra i risultati. La prima scrittura su una stagione esistente ne salva una copia locale con suffisso -before-v356. Conservare il JSON originale anche fuori dal browser.

## Collaudo

Eseguire `node --test engine/*.test.mjs` e `node engine/embed.mjs`. Dopo modifiche ai moduli rigenerare il blocco con `node engine/embed.mjs --write`. Per verificare nel browser usare un profilo isolato, caricare la copia della stagione nella V3.55, aprire lo sviluppo sulla stessa origine, confrontare i dati della corsa prima e dopo Continua e ripristino, confrontare le sezioni CRS SPORT con le classifiche e verificare la pausa CONTINUA.

Con Chromium e Playwright per Python, dalla radice del repository con la storia Git completa, eseguire `python tests/browser.py /percorso/backup.json`. Il test usa un profilo temporaneo isolato e blocca le richieste esterne. Non aggiungere il backup al repository.

## Tappa 2 · Norwood – Uraidla

Dopo il ripristino selezionare **Continua stagione**, poi **Inizia tappa 2**. Una volta estratto il mazzo, Continua stagione riprende la fase salvata. Il campo road2 è separato da road1. La generale resta quella di Tanunda finché non vengono confermati tutti i distacchi finali.

- [Matsport, tappa 2](https://api.cycling.matsport.com/stages/2026_TDU_STAGE_02) per profilo campionato ogni 500 metri, passaggi e punti. La guida dell'organizzatore indica Norton Summit (10 km) e Corkscrew Road (2,4 km per ciascun passaggio). Le salite usano MM e MTN. Il resto usa FLA per i calcoli CRS.
- Scelte di simulazione sul modello della prima tappa: fuga HIL su 40 carte, stamina iniziale da scheda, mazzo 5 di media montagna con arrivo in salita, 14 carte evento ogni 10 km e rifornimenti leggeri ai km 25, 45, 65, 85, 105, 125. Il GPM al km 10 segue la carta allo stesso km. Il profilo grafico non impone altri cambi di terreno.
- Il test browser usa una copia temporanea, dadi di prova e carte neutre per il percorso completo. Controlla la ripresa durante un D10, l'export, il ripristino finale, la stampa e l'invarianza delle prime due frazioni. Non copre tutte le combinazioni delle cento carte.

## V3.56.2 · Carte D100

Ogni numero indica quante posizioni su 100 sono riservate alla famiglia. Le frequenze MM sono scelte di gioco intermedie fra collina e alta montagna a parità di finale. Le sei distribuzioni precedenti sono conservate.

| Tipo | Incidenti e guasti | Crisi | Attacchi | Selezioni | Tattica | Ricongiungimenti e inseguimenti | Meteo | Stabilità |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 Pianura |6|4|12|2|20|35|5|16|
| 2 HIL/FLA |8|10|25|15|15|15|7|5|
| 3 HIL/HIL |8|10|25|20|10|15|7|5|
| 4 MM/FLA |7|12|23|23|12|15|5|3|
| 5 MM/MM |7|12|25|28|8|12|5|3|
| 6 MTN/FLA |5|15|20|30|10|15|3|2|
| 7 MTN/MTN |5|15|25|35|5|10|3|2|
| 8 Pavé |20|10|20|25|5|15|5|0|

Uraidla usa il tipo 5 per le nuove estrazioni. La guida ufficiale descrive una curva e uno strappo finale. La volata usa 60% MM, 20% SPR e 20% ACC prima di penalità STA e D10. Le carte già estratte e le volate iniziate con la versione precedente mantengono le regole originarie. Restano invariati i GPM di prima categoria su MTN e gli sprint intermedi.

## V3.56.3 · Estrazione del gruppo nelle tappe ufficiali

Una nuova carta con bersaglio variabile richiede un D100 fisico o virtuale. Ogni gruppo idoneo riceve 90/n + 10 × ciclisti del gruppo / totale idonei punti percentuali. Si arrotonda con il metodo dei maggiori resti, in ordine di corsa a parità di resto. Oltre 100 gruppi si combinano due D100 per mantenere tutti estraibili. Il risultato resta in attesa di CONTINUA anche dopo la riapertura.

Attacchi, selezioni, protezione e vento laterale richiedono almeno due corridori. Cadute, crisi fisica e guasti includono gli isolati. Per l'inseguimento si esclude la testa. Le carte con bersaglio prefissato o generale conservano le proprie regole. La verifica delle caratteristiche avviene nel gruppo estratto, senza ripescaggio. Le carte già estratte nelle versioni precedenti restano con il criterio originale. Il laboratorio isolato mantiene le sue prove precedenti.

## V3.56.4 · Selezione GPM passo per passo

Dopo i D10, premere **Esamina selezione GPM**. Per ogni gruppo vengono mostrati il migliore, la differenza di punteggio e i nomi per fascia. Aprire il nome per leggere il calcolo. Dopo il riepilogo provvisorio ogni confronto mostra chi insegue, chi è davanti, i due migliori e la soglia per rientrare. I ricongiungimenti consecutivi precedono la nuova selezione, come nella V3.56.3.

**Continua** mostra un passaggio alla volta. **Indietro** permette di rileggerlo fino alla conferma finale. La posizione è salvata in pendingGpm.step. Il motore ricostruisce i passaggi usando i dadi registrati. I gruppi di gara, il registro e i punti cambiano soltanto con la conferma finale. I GPM già chiusi restano invariati. I lanci automatici dei gruppi arretrati e degli isolati seguono le regole precedenti.

Per confrontare il risultato con la versione precedente usare `python tests/gpm_browser.py backup-in-attesa.json versione-3.56.3.html` su una copia del salvataggio di Corkscrew Road con tutti i D10 registrati.

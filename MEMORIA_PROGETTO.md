# Cycling Race Simulation 2026 · sviluppo V3.57

La stagione ufficiale comprende il prologo, Tanunda, Uraidla e Nairne. La terza tappa Henley Beach – Nairne (140,8 km) è integrata. Categoria concordata Tipo 2, collina con arrivo in pianura.

## Non partenti (DNS)

Prima della fuga iniziale di ogni nuova tappa in linea si lancia un D100 fisico o simulato. Con due D10, 00 equivale a 100 da inserire nel campo. La distribuzione approvata è la seguente.

| D100 | DNS |
|---|---:|
| 01–40 | 0 |
| 41–70 | 1 |
| 71–90 | 2 |
| 91–97 | 3 |
| 98–99 | 4 |
| 100 | 5 |

Sorteggio senza ripetizioni tra chi ha concluso la tappa precedente. Dopo il prologo i pesi sono uguali. Poi si usa la STA residua, con pesi 1 da 65, 2 da 55, 3 da 45, 4 da 35, 5 da 25, 6 da 15 e 8 sotto 15. Il lancio e i dorsali restano in active.dns per numero di tappa. Le tappe già iniziate conservano i partenti. La tappa 3 usa dnsPool, drawDns e roadStarters prima di formare il mazzo fuga.

## Ritiri in corsa (DNF)

Nella versione di prova delle tappe ufficiali un D10 individuale di 1 o 2 in caduta oppure un D6 di 6 in crisi provoca il ritiro. Frequenze da calibrare. Le vecchie carte già estratte mantengono le regole originali.

## Tappa 3 · 23 gennaio 2026

Il profilo deriva dai dati Matsport campionati ogni 500 metri. Segmenti di simulazione MTN dal km 28 al 32,2 e HIL dal km 114 al 116,4 e dal km 136 al 137,2. Finale FLA con 60% SPR e 40% ACC. Il traguardo assegna 30 punti al primo secondo la scala già verificata nei risultati della gara. Il mazzo 2 fornisce 14 eventi. Il test tests/nairne.py parte da una stagione sintetica dopo Uraidla e verifica il ripristino, i DNS, un DNF e la classifica dopo Nairne.

## V3.58 – LEGEND (ramo di sviluppo, non versione ufficiale)

- V3.57.3, `main`, motore e salvataggi UCI 2026 restano il riferimento. L'edizione Legend è selezionata dalla homepage e usa lo stesso HTML con il parametro `?season=legend`, senza condividere salvataggi, copie protette, preferenze, fotografie o classifiche con la stagione 2026.
- Il catalogo è un file privato importato una volta (`CRS_Legend_Archivio_V358.json`): il CSV PCM non viene pubblicato nel repository. L'originale e tutti i 14 valori sono conservati. ATT = BA_PCM; le valutazioni a zero e gli omonimi rimangono in archivio ma non sono convocabili.
- Primo filtro di carriera: corrispondenza nominale univoca con un anno 1960–2026 nei risultati del [Tour de France, LeTourDataSet](https://github.com/thomascamminady/LeTourDataSet/tree/0b183043d4896cc82f6304d9a0c98879773bddbf). Non è un censimento esaustivo: aggiungere evidenze per i non abbinati; non usare l'anno di nascita PCM. L'esclusione precedente di Lance Armstrong è mantenuta in via prudenziale; nessun record è cancellato.
- Le categorie Legend sono provvisorie: media dei sette migliori corridori ammessi (70% massimo tra caratteristiche di specialità, 30% media STA/RES/REC), prime 18 WorldTour e successive 16 ProTeam, restanti gruppi con almeno sette ammessi Continental; selezioni aggregate e organici incompleti non convocati. La proposta TDU è 20 squadre x 7, modificabile prima della conferma. Non influisce su dadi, regole o valutazioni dei ciclisti.
- Non attribuire nazioni o maglia giovani da valori PCM non verificati. Le relative classifiche Legend sono sospese.
- Il calendario attuale è un archivio parziale di 90 eventi; non contiene ancora le classi 1.2/2.2. Solo prologo e tappe 1–3 del TDU sono già configurati per la simulazione ufficiale. Nessuna gara non configurata deve essere dichiarata giocabile.
- Test: `node --test engine/*.test.mjs`, `node engine/embed.mjs` e `python tests/legend_browser.py` (Playwright Chromium).

### V3.58.1 – Convocazioni per il percorso (test Legend)
- Le categorie e il numero di squadre sono invariati; la lista di convocazione non coincide più con i sette migliori per forza generale.
- TDU: sette ruoli distinti, con priorità a capitano, velocista e scalatore; i quattro ruoli restanti sono assegnati ottimizzando le caratteristiche pertinenti. Ogni peso è esplicito nel motore; indici provvisori per la scelta, non nuove caratteristiche di gara.
- Le due ProTeam vengono proposte per idoneità al percorso. L'utente può sostituire squadre e/o corridori prima della conferma; i corridori scelti a mano non vengono sostituiti dall'assegnazione dei ruoli.
- Profili predisposti per grandi giri, collina, pavé e pianura. Il motore dispone di parametri per disponibilità e numero di partenze, non ancora collegati a un calendario multicorsa completo. Nessuna modifica alle gare già attive.

### V3.58.2 – Prestigio e controllo manuale (test Legend)
- A+/A/B/C/D sono livelli interni di programmazione, non categorie UCI né nuovi punteggi. Per il TDU (B) la proposta protegge i primi due leader salvo organico ristretto. I tre leader ricevono obiettivi A+/A indicativi da calendario, sino a 50 giorni e non più di due grandi giri, senza sovrapposizioni; i primi obiettivi GC sono distribuiti fra i leader. Non costituisce un calendario completo di partenze: restano da configurare le altre corse, il carico totale, il recupero e le rotazioni in multischedulazione.
- L'utente può modificare tutti i corridori (anche quelli a riposo consigliato) e tutte le squadre. Per la sola stagione Legend ammettere manualmente WorldTour, ProTeam e Continental reali complete (almeno sette idonei). Composizione TDU sempre 20 x 7, senza doppioni, valida solo dopo conferma.
- Bozza persistente nel salvataggio/backup Legend, anche con meno di sette per slot. Ripristino automatico per squadra o per tutta la lista con conferma; gara già confermata intatta. Nessuna modifica alle card o alle regole.

### V3.58.3 – Foto accessibili direttamente dal gioco Legend
- Pulsante Carica foto Legend in homepage, startlist, prologo, DNS e fuga iniziale. Seleziona la cartella PCM originale. Il prologo offre anche Foto del ciclista, per assegnare un singolo file anche se il nome non corrisponde. Contatore archivio e partenti, aggiornato dopo importazione.
- Gli archivi fotografici sono separati per stagione; le foto di Legend All Time V002 non sono automaticamente migrate. La copia privata mantiene lo stesso database IndexedDB di V3.58.2. L'aggiornamento della foto nel prologo non ricarica la schermata né cambia i dadi fisici o risultati.

### V3.58.4 – Calcolo del prologo leggibile (Legend)
- Nel lancio e nella conferma: somma PRL + D10 + D10, sottrazione 330 − totale = secondi, tempo in minuti e secondi. Anche l'ultimo arrivato mostra il passaggio intermedio. Formula, salvataggi e risultati invariati. La presentazione 2026 resta quella precedente.

### V3.59 – Versione unica (candidata, in attesa di verifica del backup reale 2026)
- Selettore UCI 2026 / Legend in cima alla homepage, stesso motore e stesso indirizzo ufficiale previsto. Chiavi di salvataggio, backup protetti, classifiche e archivi foto per stagione restano distinti, mantenendo la chiave storica 2026.
- Prima della pubblicazione verificare il backup reale 2026 dell'utente; il test Legend non va importato. Per iniziare Legend, importare il catalogo privato e ricaricare la cartella ProCyclistPhoto; non pubblicare l'archivio PCM.
- Collaudo migrazione: stessa origine, salvataggio di prova creato con V3.57.3 con prologo e due tappe concluse; confronto dati e classifiche dopo apertura V3.59 e cambio stagione. Il collaudo non certifica ancora i dati effettivi dell'utente.
- Calendario e verifiche storiche restano parziali, come nella V3.58.4. Nessuna regola di gara modificata.

### V3.59.1 – Conclusione prologo e indicazione tappa
- Backup reale Legend: 140/140 arrivi, nessun DNS né tappa 1 avviata. La classifica si apre automaticamente al termine del prologo e anche riprendendo un prologo già concluso; pulsante separato e conferma esplicita per passare al DNS di Tanunda.
- Classifica completa con foto, tempi e distacchi, classifiche di gara e UCI accessibili; punti e regole inalterati. Corretto il titolo delle classifiche in Legend e il riquadro delle tappe, con prologo e Tanunda accessibili dal calendario.
- Test con entrambi i backup reali: confronto dati, risultati e ranking 2026, esportazione Legend identica all'originale, annullamento/conferma passaggio tappa senza modificare i salvataggi.

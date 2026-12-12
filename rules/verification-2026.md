# Tour Down Under uomini 2026 · verifica V3.56

Stato di sviluppo limitato al prologo e a Tanunda. Nessuna autorizzazione di rilascio.

- [UCI, Parte II, edizione ottobre 2026](https://assets.ctfassets.net/761l7gh5x5an/6FEzFHeA2oKMBGb5sdIvQ7/8da66a180bbc28aa877c1cbacce6881d/2-ROA-20261019-E.pdf), artt. 2.6.015–017, 2.10.002–008. Verificati spareggi di gara, primi tre tempi per squadra, tabella prologo/tappe (60–2), maglia di leader (10), primi 20 per squadra e 8 per nazione. L'edizione consultata è successiva alla gara. La simulazione accredita la maglia al leader dopo ciascuna frazione conclusa. L'ordine del prologo a pari secondi è quello già mostrato da CRS (dorsale), senza inventare frazioni.
- [Guida ufficiale alle tappe](https://tourdownunder.com.au/blog-articles/your-guide-to-the-2026-santos-tour-down-under-mens-stages). Tanunda ha tre sprint e tre GPM di categoria 3. I chilometri esatti sono quelli del gioco.
- [Maglie](https://tourdownunder.com.au/race/jerseys-and-classifications). Giovani under 23 secondo il flag della lista di partenza. La pagina non convalida le scale numeriche. Roadbook collegato in tdu-2026-verified.json non recuperato (HTTP 520). Abbuoni provvisori secondo il file parziale. Le scale storiche per GPM, sprint e arrivo servono a riconciliare il salvataggio. La bozza resta disabilitata.
- La formazione in gara è dedotta dai blocchi di sette dorsali del campo completo. Da verificare in particolare i numeri 171, 183 e 191–197. Il calcolo UCI usa il club salvato. Mancano dati su contratti e trasferimenti.
- Il ranking mostrato riguarda il TDU attivo. Restano da implementare il calendario delle pubblicazioni del martedì, la finestra mobile di 52 settimane, gli spareggi da generali finali e il consolidamento multi-gara. Le parità senza dati sono mostrate a pari merito. Nessuna tappa dopo Tanunda è abilitata dal presente aggiornamento.
- La lettura non migra i risultati. La prima scrittura su una stagione esistente ne salva una copia locale con suffisso -before-v356. Conservare il JSON originale anche fuori dal browser.

## Collaudo

Eseguire `node --test engine/*.test.mjs` e `node engine/embed.mjs`. Dopo modifiche ai moduli rigenerare il blocco con `node engine/embed.mjs --write`. Per verificare nel browser usare un profilo isolato, caricare la copia della stagione nella V3.55, aprire lo sviluppo sulla stessa origine, confrontare i dati della corsa prima e dopo Continua e ripristino, confrontare le sezioni CRS SPORT con le classifiche e verificare la pausa CONTINUA.

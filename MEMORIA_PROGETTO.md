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

# GSH Sempione '82 – Risultati

Sito statico dei risultati della squadra. I dati arrivano da un Foglio Google (tab "Risultati" e "Atleti")
pubblicato sul web in formato CSV: chi aggiorna modifica solo il Foglio, il sito si aggiorna da solo.

- `config.js` contiene i due link CSV del Foglio. Se sono vuoti o non raggiungibili, il sito usa la copia in `data/`.
- `data/` è la copia di riserva dei dati (stesse colonne del Foglio).
- `assets/` contiene i loghi.
- Pagina non indicizzata (`noindex`, `robots.txt`): raggiungibile solo da chi ha il link.

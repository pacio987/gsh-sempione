# Installazione del pannello "Sito risultati"

Si fa una sola volta, dal Foglio "GSH_Sempione_Risultati".

1. Apri il Foglio e vai su Estensioni → Apps Script.
2. Nel file `Codice.gs` cancella tutto il testo e incolla il contenuto di `Code.gs`.
3. Clicca sul + accanto a "File", scegli "HTML", scrivi il nome `Pannello` (senza .html) e incolla il contenuto di `Pannello.html`.
4. Clicca sull'icona del dischetto per salvare. Se chiede un nome per il progetto, scrivi "Sito risultati".
5. Torna al Foglio e ricarica la pagina. Dopo qualche secondo compare il menu "Sito risultati".
6. Dal menu scegli "Aggiungi risultati o atleti". La prima volta Google chiede l'autorizzazione: Continua, scegli il tuo account, poi "Avanzate", "Vai a Sito risultati (non sicuro)" e "Consenti". È normale: lo script è tuo e non è stato pubblicato da Google. Riapri poi il menu.
7. Prova con un risultato finto e cancella poi la riga dal tab "Risultati".

Anche la persona che aggiorna deve fare l'autorizzazione del punto 6 la prima volta che apre il pannello.

## Pagina web separata (anche per il telefono)

Per avere la stessa schermata come pagina con un suo indirizzo:

1. Nel progetto Apps Script clicca su "Esegui il deployment" → "Nuovo deployment".
2. Clicca sull'ingranaggio accanto a "Seleziona il tipo" e scegli "App web".
3. Descrizione: "Sito risultati". Esegui come: "Utente che accede all'app web". Chi ha accesso: "Chiunque abbia un Account Google".
4. Clicca "Esegui il deployment", autorizza e copia l'URL dell'app web.
5. Apri l'URL dal telefono e aggiungilo alla schermata Home. Funziona solo per chi ha il Foglio condiviso come Editor.

Quando il codice cambia: Esegui il deployment → Gestisci i deployment → matita → Versione: "Nuova versione" → Esegui il deployment. L'URL non cambia.

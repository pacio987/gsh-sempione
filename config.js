/* Impostazioni del sito.
   RISULTATI_CSV e ATLETI_CSV sono i link "Pubblica sul web" (formato CSV) dei due tab del Foglio Google.
   Finché sono vuoti il sito usa la copia dei dati nella cartella "data". */
window.CONFIG = {
  RISULTATI_CSV: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTUxa1tSae4oPiRLCzqnYh6v7Nd9lNNXvK2rSnJt2k7AfKYmpZ92oUyy4NBUpiimGzm6eDkKdzEwkBW/pub?gid=615850668&single=true&output=csv',
  ATLETI_CSV: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTUxa1tSae4oPiRLCzqnYh6v7Nd9lNNXvK2rSnJt2k7AfKYmpZ92oUyy4NBUpiimGzm6eDkKdzEwkBW/pub?gid=552285704&single=true&output=csv',
  COPIA_RISULTATI: 'data/risultati.csv',
  COPIA_ATLETI: 'data/atleti.csv'
};

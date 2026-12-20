// Teoria approfondita: Difesa Siciliana e Gambetto di Donna.
// Le "notes" sono commenti indicizzati per semimossa (1 = dopo la prima mossa del Bianco).
{
const add = (id, lines) => OPENINGS.find(o => o.id === id).lines.push(...lines);
const ins = (after, o) => OPENINGS.splice(OPENINGS.findIndex(x => x.id === after) + 1, 0, o);

// ---------------- SICILIANA ----------------
OPENINGS.find(o => o.id === 'siciliana-najdorf').lines[0].notes = {
  2: "1...c5: il Nero non copia il Bianco. Il pedone c controlla d4 da un lato: la Siciliana è una difesa asimmetrica.",
  5: "3.d4: il Bianco apre il centro. Dopo lo scambio avrà più spazio e sviluppo, il Nero un pedone centrale in più e la colonna c.",
  6: "3...cxd4: si cambia un pedone laterale con uno centrale. È lo scambio che definisce tutta la Siciliana aperta.",
  8: "4...Cf6: attacca e4 e costringe Cc3, così il Bianco non può più giocare c4 (la morsa Maróczy).",
  10: "5...a6: la mossa di Najdorf. Toglie b5 ai pezzi bianchi e prepara ...e5 o ...b5.",
  11: "6.Ae3: l'Attacco Inglese. Il Bianco prepara f3, Dd2, arrocco lungo e la spinta g4-g5.",
  12: "6...e5: il Nero prende spazio e scaccia il cavallo, accettando la casa debole d5.",
  15: "8.f3: impedisce ...Cg4 (che attaccherebbe l'alfiere e3) e prepara g4.",
  18: "9...O-O: il re nero va sull'ala dove il Bianco attaccherà, ma l'arrocco lungo bianco diventa bersaglio di ...b5-b4.",
  21: "11.g4: inizia la corsa. Se il Bianco arriva per primo con g5 scaccia il difensore f6.",
  22: "11...b5: il contrattacco. ...b4 caccerà il cavallo c3, il difensore di e4 e d5."
};
add('siciliana-najdorf', [
  { id: 'naj-ag5', name: 'Variante principale (6.Ag5)', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4 b5 Bxf6 Nxf6 g5 Nd7 f5',
    note: "La linea più aggressiva: il Bianco sacrifica sviluppo per un attacco diretto con f4-f5 e g4-g5.",
    notes: {
      11: "6.Ag5: inchioda il cavallo f6, il difensore della casa d5 e di e4.",
      12: "6...e6: la risposta più solida, che toglie d5 al cavallo bianco.",
      13: "7.f4: minaccia e5 per colpire il cavallo inchiodato.",
      15: "8.Df3: la donna difende e4 e si prepara all'arrocco lungo.",
      17: "9.O-O-O: arrocchi opposti, gioco tagliente su entrambi i lati.",
      19: "10.g4: il pedone g vuole arrivare in g5 per scacciare l'unico difensore f6.",
      20: "10...b5: il controgioco nero è sempre sull'ala di donna, contro il re bianco.",
      21: "11.Axf6: elimina il difensore per guadagnare tempi con g5.",
      25: "13.f5: lo sfondamento tipico: apre linee verso e6 e il re nero."
    } },
  { id: 'naj-ac4', name: 'Attacco Sozin-Fischer (6.Ac4)', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5 O-O Be7 Qf3 Qc7 Qg3 O-O Bh6 Ne8',
    note: "L'arma preferita di Fischer: l'alfiere punta su e6 e prepara sacrifici in e6 o d5.",
    notes: {
      11: "6.Ac4: l'alfiere mira al punto e6 e alla diagonale verso il re nero.",
      12: "6...e6: chiude la diagonale e limita l'alfiere.",
      13: "7.Ab3: l'alfiere si mette al sicuro da ...b5 e ...d5.",
      14: "7...b5: guadagna spazio e minaccia ...b4 contro il cavallo c3.",
      17: "9.Df3: attacca la torre a8 attraverso la diagonale lunga.",
      19: "10.Dg3: la donna punta su g7: il Bianco gioca all'attacco diretto.",
      21: "11.Ah6: minaccia Axg7; il Nero difende con ...Ce8."
    } },
  { id: 'naj-h3', name: 'Variante Adams (6.h3)', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h3 e5 Nde2 h5 g3 Be6 Bg2 Nbd7 a4',
    note: "Il Bianco prepara g4 per conquistare spazio e controllare f5; il Nero risponde con ...h5.",
    notes: {
      11: "6.h3: prepara g4, che scaccia il cavallo f6 e controlla d5.",
      14: "7...h5: impedisce g4. Il prezzo è la debolezza della casa g5.",
      19: "10.a4: impedisce ...b5 e fissa l'ala di donna."
    } }
]);

add('siciliana-dragone', [
  { id: 'dra-jug-d5', name: 'Jugoslavo con 9.O-O-O d5', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 O-O-O d5 exd5 Nxd5 Nxc6 bxc6 Bd4',
    note: "Il Nero libera subito il centro con ...d5 sacrificando un pedone per l'iniziativa.",
    notes: {
      17: "9.O-O-O: arrocco lungo immediato, senza Ac4.",
      18: "9...d5!: il colpo centrale: dopo gli scambi la colonna b e la diagonale g7 sono aperte.",
      23: "12.Ad4: il Bianco cerca di cambiare il fortissimo alfiere g7."
    } },
  { id: 'dra-classico', name: 'Variante Classica (6.Ae2)', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O Be3 Nc6 Nb3 Be6 f4 Qc8',
    note: "Arrocchi sullo stesso lato: gioco più posizionale, il Nero ha un'ottima partita.",
    notes: {
      11: "6.Ae2: sviluppo tranquillo; il Bianco arroccherà corto.",
      17: "9.Cb3: evita scambi in d4 e prepara f4.",
      20: "10...Dc8: la donna controlla l'ala di re e prepara ...Ah3 o ...Tc8 a seconda dei casi."
    } }
]);

ins('siciliana-dragone', {
  id: 'siciliana-sveshnikov', group: 'be4', eco: 'B33', name: 'Siciliana Sveshnikov',
  desc: "Il Nero gioca subito ...e5, accetta un buco in d5 e un pedone arretrato in d6, in cambio di attività e coppia degli alfieri. La difesa preferita di Carlsen e Kramnik.",
  ideas: [
    "...e5 scaccia il cavallo d4 guadagnando un tempo.",
    "Il Bianco controlla d5; il Nero gioca sull'ala di re con ...f5 e sull'ala di donna con ...b5.",
    "Dopo Axf6 gxf6 la struttura nera sembra brutta, ma la coppia degli alfieri e la colonna g compensano."
  ],
  lines: [
    { id: 'sve-9axf6', name: 'Linea principale (9.Axf6)', moves: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5 Bxf6 gxf6 Nd5 f5 Bd3 Be6 O-O Bxd5 exd5 Ne7',
      note: "Struttura sbilanciata: il Nero ha pedoni centrali mobili, il Bianco la casa d5 e il cavallo da riportare in gioco.",
      notes: {
        10: "5...e5: la mossa caratteristica: il cavallo deve lasciare d4.",
        11: "6.Cdb5: minaccia Cd6+; il Nero risponde con ...d6.",
        13: "7.Ag5: punta a eliminare il cavallo f6, difensore di d5.",
        15: "8.Ca3: il cavallo finisce sul bordo: dovrà rientrare via c2 o c4.",
        16: "8...b5: toglie c4 al cavallo a3 e guadagna spazio.",
        18: "9...gxf6: il Nero accetta i pedoni doppiati per avere la colonna g e il controllo di e5 e f5.",
        20: "10...f5: attacca subito il pedone e4 e si libera."
      } },
    { id: 'sve-9cd5', name: 'Con 9.Cd5', moves: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5 Nd5 Be7 Bxf6 Bxf6 c3 O-O Nc2 Bg5 a4 bxa4 Rxa4 a5',
      note: "Il Bianco tiene il cavallo in d5 e rientra con Ca3-c2; il Nero cambia l'alfiere cattivo con ...Ag5.",
      notes: {
        17: "9.Cd5: occupa subito la casa forte.",
        23: "12.Cc2: il cavallo rientra in gioco verso e3 o b4.",
        24: "12...Ag5: l'alfiere «cattivo» di case scure trova una diagonale attiva."
      } }
  ]
});

ins('siciliana-sveshnikov', {
  id: 'siciliana-taimanov', group: 'be4', eco: 'B46–B49', name: 'Siciliane Taimanov e Kan',
  desc: "Con ...e6 il Nero tiene una struttura flessibile: niente ...d6 per ora, pezzi pronti a colpire con ...Ab4 o ...d5.",
  ideas: [
    "Il pedone e6 controlla d5: il Bianco non avrà mai quella casa facilmente.",
    "La donna in c7 e l'alfiere in b4 fanno pressione su e4.",
    "Nella Kan il Nero gioca ...a6 e ritarda lo sviluppo dei cavalli per scegliere la struttura migliore."
  ],
  lines: [
    { id: 'tai-inglese', name: 'Taimanov: Attacco Inglese', moves: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6 Qd2 Nf6 O-O-O Bb4 f3 Ne5 Nb3 b5',
      note: "Il Bianco arrocca lungo come contro la Najdorf; il Nero risponde con ...Ab4, ...Ce5-c4 e ...b5.",
      notes: {
        8: "4...Cc6: la mossa di Taimanov: pressione su d4.",
        10: "5...Dc7: controlla e5 e prepara ...a6 e ...Cf6.",
        16: "8...Ab4: inchioda il cavallo c3 e aumenta la pressione su e4.",
        18: "9...Ce5: il cavallo punta su c4 e f3.",
        20: "10...b5: guadagna spazio verso il re bianco."
      } },
    { id: 'kan-maroczy', name: 'Kan con 5.Ad3', moves: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3 Nf6 O-O Qc7 Qe2 d6 c4 g6 Nc3 Bg7 Rd1 O-O',
      note: "Il Bianco costruisce la morsa con c4; il Nero fianchetta l'alfiere e aspetta il momento per ...b5 o ...d5.",
      notes: {
        8: "4...a6: la Kan: il Nero non sviluppa ancora i cavalli.",
        9: "5.Ad3: difende e4 e prepara c4.",
        15: "8.c4: la morsa Maróczy: il Bianco controlla d5 e b5.",
        16: "8...g6: l'alfiere in g7 diventerà il pezzo più attivo."
      } },
    { id: 'drag-acc-maroczy', name: 'Dragone accelerato: morsa Maróczy', moves: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 c4 Bg7 Be3 Nf6 Nc3 O-O Be2 d6 O-O Bd7 Qd2 Nxd4 Bxd4 Bc6',
      note: "Il Nero salta ...d6 per fianchettare subito; il Bianco risponde con c4 e una morsa sul centro.",
      notes: {
        8: "4...g6: il dragone accelerato.",
        9: "5.c4: la morsa Maróczy: impedisce ...d5 per sempre.",
        20: "10...Cxd4: scambiare i pezzi alleggerisce la posizione stretta.",
        22: "11...Ac6: l'alfiere attacca e4 e prepara ...a5 e ...Cd7-c5."
      } }
  ]
});

ins('siciliana-taimanov', {
  id: 'anti-siciliane', group: 'be4', eco: 'B20–B31', name: 'Contro le Anti-Siciliane',
  desc: "Molti giocatori evitano la Siciliana aperta con sistemi meno teorici. Ecco come rispondere con il Nero ai più popolari.",
  ideas: [
    "Contro i sistemi lenti il Nero sta bene: sviluppati e lotta per il centro.",
    "Contro Ab5 (Rossolimo e Mosca) il Nero ottiene spesso la coppia degli alfieri.",
    "Contro i gambetti (Smith-Morra) restituisci il pedone al momento giusto e finisci lo sviluppo."
  ],
  lines: [
    { id: 'anti-rossolimo', name: 'Rossolimo (3.Ab5)', moves: 'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7 Re1 e5 Bxc6 dxc6 d3 Qc7 Nbd2 Nf6 Nc4 Nd7',
      note: "Il Bianco cambia in c6 e gioca contro i pedoni doppiati; il Nero ha la coppia degli alfieri e controlla d4.",
      notes: { 5: "3.Ab5: attacca il cavallo che controlla d4.", 10: "5...e5: il Nero prende spazio e chiude l'alfiere g7, ma controlla d4.", 18: "9...Cd7: il cavallo va in b6 o f8-e6." } },
    { id: 'anti-mosca', name: 'Variante Mosca (3.Ab5+)', moves: 'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6 Nc3 g6 d4 cxd4 Nxd4 Bg7 Be3 Nf6 f3 O-O',
      note: "Dopo il cambio degli alfieri chiari, il Bianco gioca una morsa Maróczy; il Nero ha una posizione solida.",
      notes: { 5: "3.Ab5+: il Bianco vuole cambiare il buon alfiere nero.", 9: "5.c4: struttura Maróczy.", 12: "6...g6: fianchetto, la soluzione più naturale." } },
    { id: 'anti-alapin', name: 'Alapin (2.c3)', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5 dxe5 Nxe5 Bd7 Nxd7 Qxd7',
      note: "Il Nero attacca subito e4 con il cavallo e poi il pedone e5: semplifica e si sviluppa bene.",
      notes: { 4: "2...Cf6: costringe e5 prima che il Bianco giochi d4.", 12: "6...d6: colpisce subito il pedone avanzato.", 16: "8...dxe5: il Nero elimina il pedone e5 e libera il gioco." } },
    { id: 'anti-grandprix', name: 'Attacco Grand Prix (2.Cc3 e f4)', moves: 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4 O-O a6 Bd3 d6',
      note: "Il Bianco punta all'attacco sul re con f4-f5; il cavallo in d4 è il pilastro della difesa nera.",
      notes: { 5: "3.f4: prepara f5 e Df1-h4 contro il re.", 10: "5...Cd4: occupa la casa forte e chiede all'alfiere di decidere." } },
    { id: 'anti-morra', name: 'Gambetto Smith-Morra accettato', moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6 Qe2 Be7 Rd1 e5',
      note: "Il Bianco ha sviluppo e colonne aperte per il pedone; il Nero si sviluppa con calma e chiude il centro con ...e5.",
      notes: { 5: "3.c3: offre un pedone per lo sviluppo.", 12: "6...e6: chiude la diagonale dell'alfiere c4 verso f7.", 18: "9...e5: blocca la colonna d e la spinta e5 del Bianco." } },
    { id: 'anti-chiusa', name: 'Siciliana Chiusa', moves: 'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 Be3 e5 Qd2 Nge7',
      note: "Partita lenta e manovrata: il Bianco attacca sull'ala di re con f4, il Nero sull'ala di donna con ...b5.",
      notes: { 12: "6...e5: struttura Botvinnik: controllo di d4.", 14: "7...Cge7: il cavallo non blocca il pedone f, così il Nero potrà giocare ...f5." } }
  ]
});

// ---------------- GAMBETTO DI DONNA ----------------
OPENINGS.find(o => o.id === 'gambetto-donna').lines[0].notes = {
  3: "2.c4: il gambetto. Il pedone c attacca d5 e se il Nero prende, il Bianco ottiene il centro con e4.",
  4: "2...e6: la difesa ortodossa: d5 è difeso, ma l'alfiere c8 resta chiuso.",
  7: "4.Ag5: inchioda il cavallo, difensore di d5.",
  10: "5...O-O: il Nero completa lo sviluppo dell'ala di re prima di risolvere il problema c8.",
  13: "7.Tc1: la torre va sulla colonna c, che si aprirà dopo ...dxc4.",
  16: "8...dxc4: il Nero cede il centro per guadagnare un tempo sull'alfiere.",
  18: "9...Cd5: la manovra di Capablanca: scambi liberatori su e7 e c3."
};
add('gambetto-donna', [
  { id: 'gd-af4', name: 'Sistema moderno con 5.Af4', moves: 'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 c5 dxc5 Bxc5 Qc2 Nc6 a3 Qa5 Rd1 Re8',
    note: "L'alfiere in f4 invece di g5: meno scambi, più tensione. Molto giocato ad alto livello.",
    notes: { 9: "5.Af4: l'alfiere si sviluppa fuori dalla catena senza inchiodare.", 12: "6...c5: la reazione più attiva contro il centro.", 15: "8.Dc2: controlla e4 e prepara Td1.", 18: "9...Da5: inchioda il cavallo c3 e prepara ...Ce4." } },
  { id: 'gd-tarrasch', name: 'Contro la Tarrasch (3...c5)', moves: 'd4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O O-O Bg5 cxd4 Nxd4 h6 Be3 Re8',
    note: "Il Nero accetta il pedone isolato in d5 per avere pezzi attivi; il Bianco lo attacca con il fianchetto g2.",
    notes: { 6: "3...c5: la Tarrasch: lotta immediata al centro.", 11: "6.g3: lo schema di Rubinstein: l'alfiere in g2 punta su d5.", 18: "9...cxd4: si forma il pedone isolato in d5.", 21: "11.Ae3: blocca il pedone e controlla d4, la casa di blocco." } },
  { id: 'gd-meran', name: 'Contro la Semi-Slava Meran', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7 O-O a6 e4 c5 d5 Qc7',
    note: "Il Nero prende in c4 e si espande con ...b5; il Bianco reagisce al centro con e4 e d5.",
    notes: { 8: "4...e6: la Semi-Slava: struttura solidissima con c6 ed e6.", 12: "6...dxc4: il Nero prende quando l'alfiere si è già mosso, guadagnando un tempo.", 14: "7...b5: l'idea Meran: espansione sull'ala di donna e alfiere in b7.", 19: "10.e4: il Bianco prende il centro.", 21: "11.d5: apre linee contro il re nero ancora al centro." } },
  { id: 'gd-albin', name: "Contro il Controgambetto Albin", moves: 'd4 d5 c4 e5 dxe5 d4 Nf3 Nc6 g3 Be6 Nbd2 Qd7 Bg2 O-O-O O-O Bh3',
    note: "Il pedone d4 dà fastidio, ma il Bianco tiene il pedone in più con il fianchetto e attacca sull'ala di donna.",
    notes: { 4: "2...e5: un gambetto vero: il Nero sacrifica un pedone.", 6: "3...d4: il pedone si incunea e toglie case ai pezzi bianchi.", 9: "5.g3: il fianchetto è la soluzione più solida.", 14: "7...O-O-O: arrocchi opposti: il Nero attacca con ...h5-h4." } },
  { id: 'gd-chigorin', name: 'Contro la Difesa Čigorin (2...Cc6)', moves: 'd4 d5 c4 Nc6 Nc3 dxc4 Nf3 Nf6 e4 Bg4 d5 Ne5 Bf4 Ng6 Be3 e5',
    note: "Il Nero gioca con i pezzi invece che con i pedoni; il Bianco prende il centro con e4 e d5.",
    notes: { 4: "2...Cc6: blocca il pedone c ma attacca d4 subito.", 9: "5.e4: il Bianco occupa il centro.", 11: "6.d5: guadagna spazio scacciando il cavallo." } },
  { id: 'gd-qga-e4', name: 'Gambetto Accettato con 3.e4', moves: 'd4 d5 c4 dxc4 e4 e5 Nf3 exd4 Bxc4 Nc6 O-O Be6 Bxe6 fxe6 Qb3 Qd7 Qxb7 Rb8 Qa6 Nf6',
    note: "Il modo più diretto: il Bianco prende il centro subito; il Nero contrattacca con ...e5.",
    notes: { 5: "3.e4: centro immediato.", 6: "3...e5: la risposta principale: sfida subito il centro.", 15: "8.Db3: attacca b7 ed e6.", 18: "9...Tb8: la torre si attiva sulla colonna b aperta." } },
  { id: 'gd-slava-cambio', name: 'Slava: variante di cambio', moves: 'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Bf4 Nc6 e3 Bf5 Nf3 e6 Bb5 Nd7',
    note: "Struttura simmetrica: il Bianco gioca per un piccolo vantaggio con il tratto e l'inchiodatura in c6.",
    notes: { 5: "3.cxd5: simmetria: poca teoria e gioco chiaro.", 15: "8.Ab5: inchioda il cavallo e prepara Ce5." } }
]);

OPENINGS.find(o => o.id === 'qgd-nero').lines[0].notes = {
  4: "2...e6: il Nero tiene d5 con un pedone.",
  12: "6...h6: chiede all'alfiere di decidere: in h4 resterà sotto il tiro di ...g5 in futuro.",
  14: "7...b6: l'idea Tartakower: l'alfiere c8 andrà in b7 o e6.",
  15: "8.cxd5: il Bianco chiarisce il centro.",
  20: "10.Cxd5 exd5: la struttura con il pedone d5 è solida e apre la diagonale di c8.",
  22: "11...Ae6: l'alfiere difende d5 e il Nero preparerà ...c5."
};
add('qgd-nero', [
  { id: 'qgd-lasker', name: 'Difesa Lasker', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 Ne4 Bxe7 Qxe7 cxd5 Nxc3 bxc3 exd5 Qb3 Rd8 c4 dxc4 Bxc4 Nc6',
    note: "Il Nero scambia due coppie di pezzi leggeri con ...Ce4: una delle difese più solide, ideale per pattare con il Nero.",
    notes: { 14: "7...Ce4: la mossa di Lasker: scambi per liberare la posizione.", 16: "8...Dxe7: la donna sostituisce l'alfiere e controlla e5.", 21: "11.Db3: attacca b7 e d5.", 24: "12...dxc4: il Nero elimina il centro bianco e gioca ...Cc6 e ...e5." } },
  { id: 'qgd-ragozin', name: 'Difesa Ragozin (4...Ab4)', moves: 'd4 d5 c4 e6 Nc3 Nf6 Nf3 Bb4 cxd5 exd5 Bg5 Nbd7 e3 c5 Bd3 Qa5 Qc2 c4 Bf5 O-O',
    note: "Un incrocio fra Gambetto di Donna e Nimzo-Indiana: pezzi attivi e gioco dinamico.",
    notes: { 8: "4...Ab4: inchioda il cavallo come nella Nimzo-Indiana.", 14: "7...c5: colpisce subito il centro.", 16: "8...Da5: inchiodatura aggiuntiva su c3.", 18: "9...c4: guadagna spazio e caccia l'alfiere d3." } },
  { id: 'qgd-vs-af4', name: 'Contro il sistema con 5.Af4', moves: 'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 c5 dxc5 Bxc5 Qc2 Nc6 a3 Qa5 Rd1 Re8',
    note: "Il Nero reagisce con ...c5 e ottiene pezzi attivi; la donna in a5 è un pezzo chiave.",
    notes: { 12: "6...c5: la risposta più attiva.", 14: "7...Axc5: l'alfiere torna in gioco con tempo.", 18: "9...Da5: inchioda c3 e prepara ...Ce4.", 20: "10...Te8: prepara ...e5 per liberare l'alfiere c8." } },
  { id: 'qgd-tarrasch-n', name: 'Difesa Tarrasch', moves: 'd4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O O-O Bg5 cxd4 Nxd4 h6 Be3 Re8',
    note: "Il pedone isolato in d5 è una debolezza ma anche una forza: dà spazio e case per i pezzi neri.",
    notes: { 6: "3...c5: la Tarrasch: il Nero lotta per il centro a costo di un pedone isolato.", 18: "9...cxd4: nasce l'isolato.", 22: "11...Te8: la torre sulla colonna e semiaperta prepara ...Ag4 o ...Af8." } }
]);

add('slava', [
  { id: 'sla-meran', name: 'Semi-Slava Meran', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7 O-O a6 e4 c5 d5 Qc7',
    note: "Il Nero prende in c4 e si espande con ...b5-...c5; posizioni dinamiche con chiare idee.",
    notes: { 8: "4...e6: la Semi-Slava.", 14: "7...b5: espansione Meran: guadagna spazio con tempo.", 16: "8...Ab7: l'alfiere sulla grande diagonale controlla e4.", 20: "10...c5: colpisce subito il centro appena il Bianco gioca e4.", 22: "11...Dc7: controlla e5 e prepara ...c4 o ...Ad6." } }
]);

ins('slava', {
  id: 'qga-nero', group: 'bd4', eco: 'D20–D29', name: 'Gambetto di Donna Accettato',
  desc: "Il Nero prende in c4 e non cerca di tenere il pedone: usa i tempi guadagnati per colpire il centro con ...c5 o ...e5.",
  ideas: [
    "Non difendere il pedone c4 con ...b5 nelle prime mosse: di solito si perde.",
    "...c5 e ...a6-b5 sono le mosse tipiche per sviluppare l'alfiere in b7.",
    "Se il Bianco gioca 3.e4, rispondi ...e5 o ...Cf6 per sfidare subito il centro."
  ],
  lines: [
    { id: 'qga-classica', name: 'Variante classica', moves: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 Bb3 b5 a4 b4 Nbd2 Bb7',
      note: "Il Nero lascia il pedone, si sviluppa e prende spazio sull'ala di donna.",
      notes: { 4: "2...dxc4: il pedone tornerà al Bianco, ma il Nero guadagna tempo.", 10: "5...c5: colpisce d4: struttura con possibile pedone isolato bianco.", 12: "6...a6: prepara ...b5 e ...Ab7.", 16: "8...b4: guadagna spazio e toglie c3 al cavallo." } },
    { id: 'qga-e4-nero', name: 'Contro 3.e4', moves: 'd4 d5 c4 dxc4 e4 e5 Nf3 exd4 Bxc4 Nc6 O-O Be6 Bxe6 fxe6 Qb3 Qd7 Qxb7 Rb8 Qa6 Nf6',
      note: "Il Nero sacrifica il pedone b7 per la colonna b e uno sviluppo veloce.",
      notes: { 6: "3...e5: il contrattacco centrale.", 12: "6...Ae6: offre il cambio degli alfieri.", 14: "7...fxe6: la struttura con e6 controlla d5 e apre la colonna f.", 18: "9...Tb8: attività in cambio del pedone." } }
  ]
});

// ---------------- Guide di teoria ----------------
window.THEORY = {
  siciliana: {
    title: 'Difesa Siciliana: teoria approfondita',
    lead: "La risposta più popolare e più combattiva a 1.e4. Il Nero rinuncia alla simmetria per avere un pedone centrale in più e la colonna c: in cambio accetta di stare un po' indietro nello sviluppo.",
    fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    sections: [
      { h: "L'idea di fondo", p: [
        "Dopo 1.e4 c5 2.Cf3 e 3.d4 cxd4 4.Cxd4 nasce la «Siciliana aperta». Il Bianco ha più spazio e uno sviluppo più rapido; il Nero ha due pedoni centrali (d ed e) contro uno solo e la colonna c semiaperta.",
        "Questa asimmetria è il motore della Siciliana: il Bianco attacca quasi sempre sull'ala di re, il Nero contrattacca sull'ala di donna. Chi è più veloce di solito vince."
      ] },
      { h: 'Le strutture di pedoni', list: [
        "<b>Scheveningen</b> (pedoni in d6 ed e6): un piccolo centro elastico. Il Nero aspetta il momento per ...d5 o ...e5. Tipica di Najdorf con ...e6, Taimanov e Kan.",
        "<b>Najdorf/Sveshnikov con ...e5</b> (d6 ed e5): il Nero prende spazio ma lascia il buco in d5. Tutta la partita ruota intorno a quella casa.",
        "<b>Dragone</b> (d6 e g6): l'alfiere g7 sulla grande diagonale è il pezzo chiave. Il Nero gioca ...Tc8, ...Ce5-c4 e spesso sacrifica la qualità in c3.",
        "<b>Morsa Maróczy</b> (pedoni bianchi in c4 ed e4): il Bianco toglie al Nero la spinta ...d5. Il Nero deve giocare con pazienza (...a5, ...Cd7-c5) e cercare ...b5 o ...f5."
      ] },
      { h: 'I piani tipici', list: [
        "<b>Bianco:</b> f3 o f4, g4-g5 per scacciare il cavallo f6, arrocco lungo e attacco con i pedoni. In alternativa, Cd5 per sfruttare il buco.",
        "<b>Nero:</b> ...a6 e ...b5-b4 per cacciare il cavallo c3 (il difensore di e4), torre in c8, sacrificio di qualità ...Txc3 per rovinare l'arrocco bianco.",
        "<b>La spinta ...d5:</b> quando il Nero riesce a giocarla senza perdere materiale, di solito ha risolto tutti i problemi dell'apertura.",
        "<b>Il sacrificio in e6 o d5:</b> se il re nero resta al centro, i pezzi bianchi (Cd5, Axe6, Cf5) possono sfondare."
      ] },
      { h: 'Temi tattici da conoscere', list: [
        "<b>Txc3!</b>: il sacrificio di qualità che apre il re bianco arroccato lungo.",
        "<b>Cd5!</b>: il cavallo bianco salta nel buco, spesso sacrificandosi, per aprire la colonna e contro il re nero.",
        "<b>Axe6 / Cf5</b>: sacrifici sul punto e6 nella Najdorf con ...e6.",
        "<b>...Cxe4</b>: quando il cavallo c3 è inchiodato o deviato, e4 cade.",
        "<b>Matti sull'arrocco lungo</b> lungo la colonna c e la diagonale a1-h8 nel Dragone."
      ] },
      { h: 'Come scegliere la tua Siciliana', list: [
        "<b>Vuoi la variante più ricca e combattiva?</b> Najdorf: tantissima teoria ma piani profondi.",
        "<b>Ami l'attacco e il rischio?</b> Dragone: tattica pura, l'alfiere g7 è un mostro.",
        "<b>Preferisci una struttura chiara e dinamica?</b> Sveshnikov: gioco concreto intorno a d5.",
        "<b>Vuoi meno teoria e posizioni flessibili?</b> Taimanov o Kan: struttura Scheveningen e pochi forzamenti.",
        "Qualunque scelta tu faccia, preparati anche contro le <b>anti-Siciliane</b> (Alapin, Rossolimo, Mosca, Grand Prix, Smith-Morra): a livello di circolo le incontrerai spesso."
      ] }
    ],
    tree: [
      { h: 'Najdorf (5...a6)', ids: ['naj-inglese', 'naj-ag5', 'naj-ac4', 'naj-ae2', 'naj-h3'] },
      { h: 'Dragone (5...g6)', ids: ['dra-jugoslavo', 'dra-jug-d5', 'dra-classico'] },
      { h: 'Sveshnikov (5...e5)', ids: ['sve-9axf6', 'sve-9cd5'] },
      { h: 'Taimanov, Kan e Dragone accelerato', ids: ['tai-inglese', 'kan-maroczy', 'drag-acc-maroczy'] },
      { h: 'Contro le Anti-Siciliane', ids: ['anti-alapin', 'anti-rossolimo', 'anti-mosca', 'anti-grandprix', 'anti-morra', 'anti-chiusa'] },
      { h: 'Con il Bianco: Alapin', ids: ['ala-nf6', 'ala-d5'] }
    ],
    games: [
      "Karpov contro Kasparov, Mosca 1985, 16ª partita del match: Kasparov con il Nero nella Siciliana Taimanov (gambetto con 8...d5) e il celebre «cavallo piovra» in d3.",
      "Fischer: la Najdorf fu la sua arma per tutta la carriera, con decine di partite modello nell'Attacco Sozin-Fischer con il Bianco e nella Najdorf con il Nero."
    ]
  },
  gambetto: {
    title: 'Gambetto di Donna: teoria approfondita',
    lead: "1.d4 d5 2.c4: la grande apertura classica. Il Bianco offre un pedone laterale per eliminare il pedone d5 e conquistare il centro. Il Nero può accettare, rifiutare con ...e6 o difendere con ...c6.",
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
    sections: [
      { h: "L'idea di fondo", p: [
        "2.c4 non è un vero gambetto: se il Nero prende con 2...dxc4, il Bianco recupera il pedone quasi sempre (e3 e Axc4, oppure e4 e Axc4). Lo scopo è togliere al Nero il pedone d5 per poter giocare e4 e avere il centro.",
        "Il Nero ha tre filosofie: <b>rifiutare</b> con 2...e6 (QGD: solidità), <b>difendere con ...c6</b> (Slava e Semi-Slava: solidità senza chiudere l'alfiere c8) o <b>accettare</b> con 2...dxc4 (QGA: gioco libero in cambio del centro)."
      ] },
      { h: 'Le strutture di pedoni', list: [
        "<b>Carlsbad</b> (dopo cxd5 exd5): il Bianco ha la maggioranza al centro, il Nero sull'ala di donna. Il piano bianco classico è l'<b>attacco di minoranza</b>: b4-b5 per creare un pedone debole in c6. In alternativa f3 ed e4.",
        "<b>Pedone isolato in d5 (o d4)</b>: nasce nella Tarrasch e in molte linee del QGA. Chi ha l'isolato ha spazio e pezzi attivi e deve attaccare; chi lo affronta blocca la casa davanti al pedone e cerca i finali.",
        "<b>Pedoni sospesi</b> (c5 e d5 affiancati): forti se possono avanzare, deboli se vengono bloccati. Tipici della Tartakower e della Lasker.",
        "<b>Struttura Slava</b> (c6 e d5): solidissima. Il Nero sviluppa l'alfiere in f5 o g4 prima di ...e6."
      ] },
      { h: 'Il problema dell\'alfiere c8', p: [
        "Nel QGD il pedone e6 chiude l'alfiere c8: è il grande problema strategico del Nero. Le soluzioni classiche sono il fianchetto ...b6 e ...Ab7 (Tartakower), la spinta liberatoria ...e5, oppure ...c5 seguito da ...Ae6.",
        "La Slava risolve il problema alla radice: l'alfiere esce in f5 prima di ...e6. In cambio il cavallo b8 perde la casa c6."
      ] },
      { h: 'I piani tipici', list: [
        "<b>Bianco:</b> Ag5 o Af4, Tc1 sulla colonna c, Dc2 e Ad3 contro l'arrocco nero; e4 quando è possibile; attacco di minoranza nella Carlsbad.",
        "<b>Nero:</b> scambi liberatori (...Ce4, ...Cd5), le spinte ...c5 ed ...e5, l'espansione ...b5 nella Meran e nel QGA.",
        "<b>Il controllo di e4:</b> se il Bianco gioca e4 senza problemi, di solito ha vinto la battaglia dell'apertura; se il Nero piazza un cavallo in e4 ben appoggiato, sta bene."
      ] },
      { h: 'Temi tattici da conoscere', list: [
        "<b>La trappola dell'elefante:</b> nel QGD dopo ...Cbd7, Cxd5? perde un pezzo per ...Cxd5! Axd8 Ab4+. La trovi in Tattiche.",
        "<b>La trappola di Lasker</b> nel Controgambetto Albin: ...exf2+ e ...fxg1=C+ con promozione a cavallo.",
        "<b>Il pedone c4 nel QGA:</b> difenderlo con ...b5 spesso fallisce per a4 e la debolezza di c6.",
        "<b>Scacchi in b4/a5:</b> inchiodature sul cavallo c3 (Ragozin, Cambridge Springs) che vincono materiale se il Bianco non sta attento."
      ] },
      { h: 'Come costruire il tuo repertorio', list: [
        "<b>Con il Bianco:</b> impara la linea principale con 4.Ag5 o 5.Af4, poi una risposta per Slava, QGA, Tarrasch, Albin e Čigorin.",
        "<b>Con il Nero, per solidità:</b> QGD con Lasker o Tartakower.",
        "<b>Con il Nero, per giocare a vincere:</b> Semi-Slava Meran o Ragozin.",
        "<b>Con il Nero, con poca teoria:</b> Slava o QGA classico."
      ] }
    ],
    tree: [
      { h: 'Con il Bianco: le linee principali', ids: ['gd-ortodossa', 'gd-af4', 'gd-cambio'] },
      { h: 'Con il Bianco: contro le altre difese', ids: ['gd-accettato', 'gd-qga-e4', 'gd-slava', 'gd-slava-cambio', 'gd-meran', 'gd-tarrasch', 'gd-albin', 'gd-chigorin'] },
      { h: 'Con il Nero: Gambetto di Donna Rifiutato', ids: ['qgd-tartakower', 'qgd-lasker', 'qgd-ragozin', 'qgd-vs-af4', 'qgd-tarrasch-n'] },
      { h: 'Con il Nero: Slava e Semi-Slava', ids: ['sla-principale', 'sla-meran'] },
      { h: 'Con il Nero: Gambetto Accettato', ids: ['qga-classica', 'qga-e4-nero'] }
    ],
    games: [
      "Fischer contro Spassky, Reykjavík 1972, 6ª partita: Fischer, che apriva quasi sempre con 1.e4, arriva per trasposizione alla Tartakower e vince una partita modello di strategia.",
      "Capablanca e Rubinstein: le loro partite nel Gambetto di Donna Rifiutato sono ancora oggi la scuola migliore per capire scambi liberatori e finali."
    ]
  }
};
}

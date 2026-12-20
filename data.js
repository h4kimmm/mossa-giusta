// Contenuti del sito: aperture, tattiche, finali.
// Tutte le linee sono verificate con chess.js e Stockfish prima della pubblicazione.

const OPENINGS = [
  // ---------------- BIANCO ----------------
  {
    id: 'italiana', group: 'w', eco: 'C50–C54', name: 'Partita Italiana',
    desc: "L'alfiere va in c4 e punta subito su f7, il punto debole del Nero. È l'apertura ideale per imparare i principi: sviluppo rapido, controllo del centro e arrocco.",
    ideas: [
      "Sviluppa i pezzi leggeri prima della donna e arrocca presto.",
      "Con c3 prepari d4 per prendere il centro con due pedoni.",
      "Nella versione lenta (d3) manovri il cavallo b1-d2-f1-g3 e attacchi sull'ala di re.",
      "Attento ai sacrifici su f7: funzionano solo se il re nero resta esposto."
    ],
    lines: [
      { id: 'ita-pianissimo', name: 'Giuoco Pianissimo', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4 O-O Re1 Ba7 h3 h6 Nbd2',
        note: "La linea più giocata ad alto livello: struttura solida, pressione lenta e manovra Nd2-f1-g3." },
      { id: 'ita-piano-d4', name: 'Giuoco Piano con c3 e d4', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5 exd5 Nxd5 Qb3 Nce7 O-O O-O Rfe1 c6',
        note: "Il Bianco ottiene il centro aperto e pezzi attivi; il Nero deve liberarsi con ...d5." },
      { id: 'ita-2cavalli', name: 'Contro i Due Cavalli (3...Cf6)', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3 Na5 Bb5 a6 Ba4 b5 Bc2 c5 Nbd2',
        note: "Con 4.d3 eviti le complicazioni dell'attacco Fegatello e giochi una partita posizionale." }
    ]
  },
  {
    id: 'spagnola', group: 'w', eco: 'C60–C99', name: 'Partita Spagnola',
    desc: "Il classico per eccellenza: Ab5 attacca il difensore di e5. Pressione lunga e manovre profonde, giocata da tutti i campioni del mondo.",
    ideas: [
      "Ab5 non vince subito il pedone e5: è una pressione che dura tutta la partita.",
      "Dopo ...a6 l'alfiere si ritira in a4 e poi b3, puntando sempre su f7.",
      "Il piano tipico è c3 e d4, con il cavallo che viaggia b1-d2-f1-g3.",
      "Contro la Berlinese si entra spesso in un finale senza donne: conta la maggioranza sull'ala di re."
    ],
    lines: [
      { id: 'spa-chiusa', name: 'Variante Chiusa (Čigorin)', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 Nbd2',
        note: "La struttura più ricca di piani: il Bianco prepara Cf1-g3 e attacco sul re, il Nero gioca sull'ala di donna." },
      { id: 'spa-berlinese', name: 'Difesa Berlinese', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8 Nc3 Ke8 h3',
        note: "Il famoso «muro di Berlino»: finale senza donne in cui il Bianco ha la maggioranza sull'ala di re." },
      { id: 'spa-cambio', name: 'Variante di Cambio', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4 c5 Nb3 Qxd1 Rxd1',
        note: "Il Bianco rovina la struttura nera e punta su un finale con il pedone in più sull'ala di re." }
    ]
  },
  {
    id: 'scozzese', group: 'w', eco: 'C44–C45', name: 'Partita Scozzese',
    desc: "Il Bianco apre subito il centro con d4: gioco aperto e chiaro, meno teoria della Spagnola.",
    ideas: [
      "Con 3.d4 liberi subito il gioco e ottieni spazio.",
      "Il cavallo in d4 è centrale e forte: il Nero cerca di scambiarlo o attaccarlo.",
      "Nella variante Mieses il pedone e5 spinge via il cavallo nero dal centro."
    ],
    lines: [
      { id: 'sco-mieses', name: 'Variante Mieses (4...Cf6)', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Ba6 b3',
        note: "Il Bianco guadagna spazio con e5 e c4; il Nero ha la coppia degli alfieri e pressione su c4." },
      { id: 'sco-classica', name: 'Variante Classica (4...Ac5)', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nxc6 Qf6 Qd2 dxc6 Nc3 Be6 Na4',
        note: "Il cavallo va in a4 per scambiare l'alfiere forte del Nero." }
    ]
  },
  {
    id: 'gambetto-donna', group: 'w', eco: 'D06–D69', name: 'Gambetto di Donna',
    desc: "1.d4 e 2.c4: il Bianco offre un pedone laterale per conquistare il centro. Solido, logico e strategico.",
    ideas: [
      "Non è un vero gambetto: se il Nero prende in c4, il pedone si recupera quasi sempre.",
      "Lo scopo è eliminare il pedone d5 e dominare il centro con e4.",
      "Nella variante di cambio si gioca l'attacco di minoranza con b4-b5."
    ],
    lines: [
      { id: 'gd-ortodossa', name: 'QGD Ortodossa', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3 dxc4 Bxc4 Nd5',
        note: "Il Nero cede il centro per liberarsi con scambi; il Bianco ha più spazio." },
      { id: 'gd-cambio', name: 'Variante di Cambio', moves: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 Nbd7 Qc2 O-O Nge2 Re8 O-O',
        note: "Struttura fissa: il Bianco può giocare f3 ed e4 oppure l'attacco di minoranza." },
      { id: 'gd-accettato', name: 'Gambetto Accettato', moves: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 dxc5 Qxd1 Rxd1 Bxc5',
        note: "Il Bianco recupera il pedone e ottiene un piccolo vantaggio di sviluppo." },
      { id: 'gd-slava', name: 'Contro la Slava', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2',
        note: "Con a4 impedisci ...b5; poi recuperi il pedone e prepari e4." }
    ]
  },
  {
    id: 'londra', group: 'w', eco: 'D02 / A48', name: 'Sistema Londra',
    desc: "Un sistema: stessa struttura contro quasi tutto (d4, Af4, e3, c3). Poca teoria, piani chiari: perfetto per chi vuole giocare subito.",
    ideas: [
      "Fai uscire l'alfiere in f4 prima di giocare e3, così non resta chiuso.",
      "La piramide d4-e3-c3 è molto solida.",
      "Il cavallo va spesso in e5, appoggiato da f4: base per l'attacco.",
      "Contro ...Db6 difendi b2 con Db3 o Dc1."
    ],
    lines: [
      { id: 'lon-d5', name: 'Contro 1...d5 e ...c5', moves: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O Bd3',
        note: "Ag3 risponde a ...Ad6 senza rovinare la struttura." },
      { id: 'lon-g6', name: 'Contro lo schema indiano (...g6)', moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 c5 c3',
        note: "h3 dà una casa all'alfiere; la struttura resta compatta." }
    ]
  },
  {
    id: 'anti-siciliana', group: 'w', eco: 'B22', name: 'Siciliana Alapin (2.c3)',
    desc: "Un'arma semplice contro la Siciliana: con 2.c3 prepari d4 e eviti montagne di teoria.",
    ideas: [
      "c3 sostiene d4: vuoi una coppia di pedoni centrali.",
      "Contro ...Cf6 spingi e5 e scacci il cavallo.",
      "Contro ...d5 la donna nera esce presto: sviluppati guadagnando tempi."
    ],
    lines: [
      { id: 'ala-nf6', name: 'Alapin con 2...Cf6', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5',
        note: "Il Bianco ha un bel centro; il Nero attacca e5." },
      { id: 'ala-d5', name: 'Alapin con 2...d5', moves: 'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2 Nc6 O-O cxd4 cxd4 Be7 Nc3 Qd6',
        note: "Struttura con pedone isolato in d4: il Bianco ha gioco di pezzi attivo." }
    ]
  },
  {
    id: 'avanzate', group: 'w', eco: 'C02 / B12', name: 'Varianti di spinta (Francese e Caro-Kann)',
    desc: "Contro la Francese e la Caro-Kann il Bianco spinge e5 e guadagna spazio.",
    ideas: [
      "Con e5 togli la casa f6 al cavallo nero.",
      "La catena d4-e5 va difesa: il Nero la attacca con ...c5 e ...f6.",
      "Avere più spazio ti permette di spostare i pezzi da un'ala all'altra."
    ],
    lines: [
      { id: 'av-francese', name: 'Francese Avanzata', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2 Na5 Rb1 Bd7',
        note: "Il Nero chiude con ...c4; il Bianco prepara g3, h4 e gioco sull'ala di re." },
      { id: 'av-caro', name: 'Caro-Kann Avanzata (Short)', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 cxd4 Nxd4 Ne7 c4',
        note: "Sistema moderno e flessibile: c4 attacca subito il centro nero." }
    ]
  },

  // ---------------- NERO contro 1.e4 ----------------
  {
    id: 'siciliana-najdorf', group: 'be4', eco: 'B90–B99', name: 'Siciliana Najdorf',
    desc: "La difesa più combattiva contro 1.e4. Con ...a6 il Nero si tiene tutte le opzioni: ...e5, ...e6, ...b5.",
    ideas: [
      "...a6 controlla b5 e prepara ...b5 per l'espansione sull'ala di donna.",
      "La colonna c semiaperta è la tua arma: torre in c8 e pressione su c3.",
      "Spesso gli arrocchi sono opposti: chi attacca prima vince.",
      "Il pedone d6 è arretrato: va difeso, ma controlla le case e5 e c5."
    ],
    lines: [
      { id: 'naj-inglese', name: 'Attacco Inglese (6.Ae3)', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O Nbd7 g4 b5',
        note: "Arrocchi opposti: il Bianco avanza g4-g5, il Nero risponde con ...b5-b4." },
      { id: 'naj-ae2', name: 'Variante Classica (6.Ae2)', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3 Be6 Qd2 Nbd7 a4',
        note: "Gioco posizionale: la lotta è per la casa d5." }
    ]
  },
  {
    id: 'siciliana-dragone', group: 'be4', eco: 'B70–B79', name: 'Siciliana Dragone',
    desc: "L'alfiere in g7 «sputa fuoco» sulla grande diagonale. Una delle aperture più taglienti degli scacchi.",
    ideas: [
      "L'alfiere g7 è il tuo pezzo migliore: non scambiarlo senza motivo.",
      "Il sacrificio di qualità ...Txc3 è un tema classico.",
      "Contro l'Attacco Jugoslavo devi contrattaccare velocemente sulla colonna c."
    ],
    lines: [
      { id: 'dra-jugoslavo', name: 'Attacco Jugoslavo', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8 Bb3 Ne5',
        note: "Il cavallo in e5 punta su c4: corsa all'attacco su ali opposte." }
    ]
  },
  {
    id: 'francese', group: 'be4', eco: 'C00–C19', name: 'Difesa Francese',
    desc: "1...e6 e 2...d5: una difesa solida che attacca il centro bianco dalla base. Struttura chiara e piani ricorrenti.",
    ideas: [
      "Attacca la catena di pedoni alla base con ...c5, poi con ...f6.",
      "L'alfiere c8 è il pezzo problematico: cerca di attivarlo o cambiarlo.",
      "Il contrattacco sull'ala di donna (...Db6, ...Cc6) mette pressione su d4."
    ],
    lines: [
      { id: 'fra-winawer', name: 'Winawer, pedone avvelenato', moves: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4 Qc7 Qxg7 Rg8 Qxh7 cxd4 Ne2 Nbc6 f4 dxc3',
        note: "Altissima tensione: il Nero sacrifica l'ala di re per un centro forte e pedoni passati." },
      { id: 'fra-avanzata', name: 'Contro la Variante Avanzata', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2 Na5',
        note: "Il Nero chiude l'ala di donna e porta il cavallo in b3." },
      { id: 'fra-tarrasch', name: 'Contro la Tarrasch (3.Cd2)', moves: 'e4 e6 d4 d5 Nd2 c5 exd5 Qxd5 Ngf3 cxd4 Bc4 Qd6 O-O Nf6 Nb3 Nc6 Nbxd4 Nxd4 Nxd4 a6',
        note: "Struttura libera e semplice: il Nero ha un pedone in più al centro sull'ala di re." }
    ]
  },
  {
    id: 'caro-kann', group: 'be4', eco: 'B10–B19', name: 'Difesa Caro-Kann',
    desc: "1...c6 e 2...d5: come la Francese ma senza chiudere l'alfiere c8. Solida e affidabile.",
    ideas: [
      "L'alfiere c8 esce in f5 o g4 prima di ...e6.",
      "La struttura di pedoni è robustissima: è difficile per il Bianco attaccarla.",
      "Nei finali il Nero sta spesso bene grazie alla struttura sana."
    ],
    lines: [
      { id: 'ck-classica', name: 'Variante Classica (4...Af5)', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6 Bd2 Ngf6 O-O-O Be7',
        note: "Posizione solida; il Nero arrocca spesso lungo o resta al centro." },
      { id: 'ck-avanzata', name: 'Contro la Variante Avanzata', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6 c3 cxd4 cxd4 Nge7',
        note: "Il cavallo va in f5 o g6 per attaccare d4." },
      { id: 'ck-cambio', name: 'Contro la Variante di Cambio', moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7 Nd2 e6 Ngf3 Bd6',
        note: "Il Nero sviluppa l'alfiere fuori dalla catena prima di ...e6." }
    ]
  },
  {
    id: 'scandinava', group: 'be4', eco: 'B01', name: 'Difesa Scandinava',
    desc: "1...d5 sfida subito il pedone e4. Facile da imparare e poco teorica: ottima per i principianti.",
    ideas: [
      "La donna esce presto ma si rifugia in a5, sicura e attiva.",
      "Struttura «Caro-Kann» con ...c6 ed ...e6: solida.",
      "Sviluppa l'alfiere in f5 o g4 prima di chiuderlo con ...e6."
    ],
    lines: [
      { id: 'sca-qa5', name: 'Linea principale con ...Da5', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6 Qe2 Bb4 Ne5 Nbd7',
        note: "Il Nero completa lo sviluppo e prepara l'arrocco." }
    ]
  },
  {
    id: 'e5-nero', group: 'be4', eco: 'C42 / C50', name: 'Rispondere 1...e5',
    desc: "La risposta classica e simmetrica: lotta diretta per il centro. Qui impari la Petrov e come affrontare l'Italiana.",
    ideas: [
      "Mantieni un pedone in e5 o d5 per non perdere il centro.",
      "Nella Petrov non copiare troppo a lungo il Bianco: attento agli scacchi di scoperta in colonna e.",
      "Contro l'Italiana copri f7 e arrocca presto."
    ],
    lines: [
      { id: 'pet-classica', name: 'Difesa Petrov', moves: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6 O-O Be7 c4 Nb4 Be2 O-O Nc3 Bf5',
        note: "Prima ...d6, poi si prende in e4: mai subito 3...Cxe4?, perché 4.De2 vince." },
      { id: 'e5-italiana', name: "Contro l'Italiana", moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4 Ba7 Re1 O-O h3 h6 Nbd2 Re8',
        note: "...a6 e ...Aa7 conservano l'alfiere dagli attacchi di b4 o d4." }
    ]
  },

  // ---------------- NERO contro 1.d4 ----------------
  {
    id: 'nimzo', group: 'bd4', eco: 'E20–E59', name: 'Difesa Nimzo-Indiana',
    desc: "...Ab4 inchioda il cavallo c3 e impedisce e4. Una delle difese più rispettate di sempre.",
    ideas: [
      "Il Nero controlla e4 con pezzi, non con pedoni.",
      "Cambiare in c3 rovina la struttura del Bianco: in cambio lui ha la coppia degli alfieri.",
      "Gioca contro i pedoni doppiati in c3 e c4."
    ],
    lines: [
      { id: 'nim-rubinstein', name: 'Rubinstein (4.e3)', moves: 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6 a3 Bxc3 bxc3 dxc4 Bxc4 Qc7',
        note: "Il Nero prepara ...e5 per sfidare il centro." },
      { id: 'nim-classica', name: 'Classica (4.Dc2)', moves: 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 d5 Nf3 dxc4 Qxc4 b6 Bg5 Ba6 Qa4',
        note: "Il Nero sviluppa rapido con ...b6 e ...Aa6 guadagnando tempi sulla donna." }
    ]
  },
  {
    id: 'est-indiana', group: 'bd4', eco: 'E60–E99', name: 'Difesa Est-Indiana',
    desc: "Il Nero lascia il centro al Bianco per poi colpirlo. Partite dinamiche con attacco sul re: l'arma di Kasparov e Fischer.",
    ideas: [
      "Fianchetto in g7, arrocco, poi ...e5 per colpire il centro.",
      "Quando il Bianco chiude con d5, attacca sull'ala di re con ...f5-f4 e ...g5.",
      "Il Bianco attacca sull'ala di donna: conta la velocità."
    ],
    lines: [
      { id: 'kid-mardelplata', name: 'Classica, Mar del Plata', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7 Nd3 f5 Bd2 Nf6 f3 f4',
        note: "Struttura bloccata: attacco nero con ...g5-g4 contro attacco bianco con c5." }
    ]
  },
  {
    id: 'slava', group: 'bd4', eco: 'D10–D19', name: 'Difesa Slava',
    desc: "2...c6 difende d5 senza chiudere l'alfiere c8. Solidissima: la scelta di molti campioni.",
    ideas: [
      "L'alfiere c8 esce in f5 prima di ...e6.",
      "Prendere in c4 e difendere il pedone con ...b5 è un tema se il Bianco non gioca a4.",
      "Struttura sana: pochi punti deboli."
    ],
    lines: [
      { id: 'sla-principale', name: 'Linea principale (5...Af5)', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O Qe2 Nbd7 e4 Bg6',
        note: "Il Nero è pronto a rispondere al centro bianco con ...e5 o ...c5." }
    ]
  },
  {
    id: 'qgd-nero', group: 'bd4', eco: 'D50–D58', name: 'Gambetto di Donna Rifiutato',
    desc: "2...e6: il Nero tiene d5 con un pedone. Classico e solido, si basa su sviluppo e scambi liberatori.",
    ideas: [
      "Mantieni il punto d5.",
      "Liberati con ...c5 o ...e5 al momento giusto.",
      "Nella Tartakower il fianchetto ...b6 risolve il problema dell'alfiere c8."
    ],
    lines: [
      { id: 'qgd-tartakower', name: 'Tartakower', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5 Bxe7 Qxe7 Nxd5 exd5 Rc1 Be6',
        note: "Il Nero ha i «pedoni sospesi» o una struttura con d5 isolato, ma pezzi attivi." }
    ]
  },
  {
    id: 'grunfeld', group: 'bd4', eco: 'D70–D99', name: 'Difesa Grünfeld',
    desc: "Il Nero lascia al Bianco un grande centro e poi lo attacca con pezzi e con ...c5. Dinamica e moderna.",
    ideas: [
      "L'alfiere g7 colpisce d4: tutto il gioco nero ruota intorno a quel pedone.",
      "...c5 e ...Cc6 aumentano la pressione su d4.",
      "Il sacrificio del pedone a2/a7 è tipico in questa linea."
    ],
    lines: [
      { id: 'gru-cambio', name: 'Variante di Cambio moderna (Tb1)', moves: 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O Be2 cxd4 cxd4 Qa5+ Bd2 Qxa2 O-O Bg4',
        note: "Il Nero prende il pedone a2: il Bianco ha compenso con lo sviluppo e il centro." }
    ]
  },
  {
    id: 'anti-londra', group: 'bd4', eco: 'D02', name: 'Contro il Sistema Londra',
    desc: "Una risposta semplice ed efficace contro il sistema più popolare dei club.",
    ideas: [
      "...c5 e ...Db6 colpiscono subito il punto debole b2.",
      "Dopo lo scambio delle donne il Nero ha una struttura comoda.",
      "Non avere fretta: il Londra non è aggressivo."
    ],
    lines: [
      { id: 'alon-qb6', name: 'Con ...c5 e ...Db6', moves: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 Qb6 Qb3 c4 Qxb6 axb6',
        note: "La colonna a semiaperta e lo spazio sull'ala di donna compensano i pedoni doppiati." }
    ]
  }
];

const OPENING_GROUPS = { w: 'Con il Bianco', be4: 'Con il Nero contro 1.e4', bd4: 'Con il Nero contro 1.d4' };

// Trappole d'apertura: posizione = mosse fino a "start"; il risolutore gioca le mosse successive.
const TRAPS = [
  { id: 't-barbiere', name: 'Matto del barbiere', theme: 'Matto in 1', moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', start: 6,
    explain: "La donna e l'alfiere puntano entrambi su f7, difeso solo dal re." },
  { id: 't-legal', name: 'Matto di Légal', theme: 'Sacrificio di donna', moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#', start: 8,
    explain: "L'inchiodatura sulla donna è finta: se il Nero prende la donna, tre pezzi leggeri danno matto." },
  { id: 't-smothered-ck', name: 'Matto affogato nella Caro-Kann', theme: 'Matto in 1', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6 Nd6#', start: 10,
    explain: "Il pedone e7 è inchiodato dalla donna: il cavallo dà matto in d6." },
  { id: 't-kieninger', name: 'Trappola Kieninger', theme: 'Matto in 1', moves: 'd4 Nf6 c4 e5 dxe5 Ng4 Nf3 Nc6 Bf4 Bb4+ Nbd2 Qe7 a3 Ngxe5 axb4 Nd3#', start: 15,
    explain: "Il pedone e2 è inchiodato dalla donna in e7: il cavallo salta in d3 con matto." },
  { id: 't-from', name: 'Trappola nel Gambetto From', theme: 'Matto in 3', moves: 'f4 e5 fxe5 d6 exd6 Bxd6 Nc3 Qh4+ g3 Qxg3+ hxg3 Bxg3#', start: 7,
    explain: "Le case scure intorno al re bianco sono indebolite da f4 e g3." },
  { id: 't-blackburne', name: 'Trappola Blackburne-Shilling', theme: 'Attacco al re', moves: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#', start: 7,
    explain: "Prendere in e5 sembra vincere un pedone, ma la donna nera entra in g2 con effetti devastanti." },
  { id: 't-elefante', name: "Trappola dell'elefante", theme: 'Inchiodatura falsa', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+', start: 11,
    explain: "Il cavallo f6 sembra inchiodato, ma dopo ...Cxd5 lo scacco ...Ab4+ recupera la donna con un pezzo in più." },
  { id: 't-arca', name: "Trappola dell'Arca di Noè", theme: 'Pezzo intrappolato', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4 Qxd4 c5 Qd5 Be6 Qc6+ Bd7 Qd5 c4', start: 15,
    explain: "I pedoni neri a6-b5-c4 formano una gabbia per l'alfiere in b3." },
  { id: 't-englund', name: "Trappola nel Gambetto Englund", theme: 'Matto', moves: 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1#', start: 11,
    explain: "Dopo 6.Ac3? il Bianco crede di intrappolare la donna, ma ...Ab4! inchioda e la donna nera dà matto in c1." },
  { id: 't-siberiana', name: 'Trappola siberiana', theme: 'Matto', moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3 Nd4', start: 17,
    explain: "Il cavallo attacca la donna e minaccia ...Dh2# insieme al cavallo in g4." },
  { id: 't-petrov', name: 'Errore classico nella Petrov', theme: 'Scacco di scoperta', moves: 'e4 e5 Nf3 Nf6 Nxe5 Nxe4 Qe2 Nf6 Nc6+', start: 8,
    explain: "Il cavallo si sposta con scacco di scoperta della donna e attacca la donna nera." },
  { id: 't-mortimer', name: 'Trappola Mortimer', theme: 'Attacco doppio', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Ne7 Nxe5 c6', start: 9,
    explain: "Prendendo in e5 il Bianco lascia due pezzi in presa: ...c6 attacca l'alfiere e ...Da5+ arriverà." }
];

// Schemi di matto: posizioni costruite e verificate con Stockfish.
const MATES = [
  { id: 'm-ultima', name: "Matto sull'ultima traversa", theme: 'Matto in 1', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', sol: 'Rd8#',
    explain: "Il re nero è chiuso dai suoi stessi pedoni." },
  { id: 'm-affogato', name: 'Matto affogato di Philidor', theme: 'Matto in 3', fen: 'r6k/6pp/8/6N1/2Q5/8/6PP/6K1 w - - 0 1', sol: 'Nf7+ Kg8 Nh6+ Kh8 Qg8+ Rxg8 Nf7#',
    explain: "Scacco doppio, poi sacrificio di donna: il re è soffocato dai suoi pezzi." },
  { id: 'm-anastasia', name: 'Matto di Anastasia', theme: 'Matto in 3', fen: '5rk1/5ppp/8/3N3Q/8/4R3/5PPP/6K1 w - - 0 1', sol: 'Ne7+ Kh8 Qxh7+ Kxh7 Rh3#',
    explain: "Cavallo in e7 e pezzo pesante sulla colonna h: un classico." },
  { id: 'm-arabo', name: 'Matto arabo', theme: 'Matto in 1', fen: '7k/7p/5N2/8/8/8/8/6RK w - - 0 1', sol: 'Rg8#',
    explain: "La torre dà matto protetta dal cavallo, che controlla anche h7." },
  { id: 'm-boden', name: 'Matto di Boden', theme: 'Matto in 2', fen: '2kr3r/pp1n1ppp/2n5/8/5B2/3B1Q2/PPP2PPP/3R2K1 w - - 0 1', sol: 'Qxc6+ bxc6 Ba6#',
    explain: "Due alfieri che si incrociano davanti al re arroccato lungo: prima si apre la diagonale con un sacrificio." },
  { id: 'm-epaulette', name: 'Matto a spalline', theme: 'Matto in 1', fen: '3rkr2/8/8/8/8/1Q6/8/6K1 w - - 0 1', sol: 'Qe6#',
    explain: "Il re è bloccato ai lati dalle proprie torri." }
];

// Finali da vincere (o pattare) contro Stockfish.
const ENDGAMES = [
  { id: 'e-kqk', name: 'Re e Donna contro Re', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', side: 'w',
    tip: "Usa la donna per restringere il re nemico a una scatola sempre più piccola, poi avvicina il tuo re. Attento allo stallo!" },
  { id: 'e-krk', name: 'Re e Torre contro Re', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'mate', side: 'w',
    tip: "Taglia il re nemico con la torre, avvicina il tuo re in opposizione e spingi il re avversario sul bordo." },
  { id: 'e-kpk', name: 'Re e Pedone: opposizione', fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', goal: 'promote', side: 'w',
    tip: "Il re deve stare davanti al pedone. Conquista l'opposizione: re contro re con una casa in mezzo, e tocca all'avversario muovere." },
  { id: 'e-kpk-patta', name: 'Difendi il finale di pedone', fen: '8/8/8/4k3/4P3/4K3/8/8 b - - 0 1', goal: 'draw', side: 'b',
    tip: "Stai davanti al pedone e, quando il re avversario si avvicina, prendi l'opposizione." },
  { id: 'e-lucena', name: 'Posizione di Lucena', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'promote', side: 'w',
    tip: "Taglia il re nero, poi «costruisci il ponte»: porta la torre in quarta traversa per ripararti dagli scacchi laterali." },
  { id: 'e-philidor', name: 'Posizione di Philidor (patta)', fen: '4k3/8/8/3PK3/8/8/7r/2R5 b - - 0 1', goal: 'draw', side: 'b',
    tip: "Tieni la torre sulla sesta traversa finché il pedone non avanza; poi dai scacchi da lontano, da dietro." },
  { id: 'e-alfieri', name: 'Due Alfieri contro Re', fen: '8/8/3k4/8/8/8/8/2B1KB2 w - - 0 1', goal: 'mate', side: 'w',
    tip: "Gli alfieri affiancati formano un muro; il re avversario va spinto in un angolo qualsiasi." }
];

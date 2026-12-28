// 12 casos originais e progressivos para o jogo Planta do Crime.
// Cada caso eh verificado matematicamente por scripts/verify-puzzles.mjs
// para garantir exatamente 1 solucao unica.

export const CAMPAIGN_CASES = [
  // ---------------------------------------------------------------------------
  // 01. O Cafe da Manha (6x6, Iniciante)
  // Target solution:
  // A(0,1) [sala, on chair], B(1,3) [cozinha, on rug], C(2,5) [quarto, on bed],
  // D(3,0) [sala, beside stereo], E(4,4) [varanda, on sofa], V(5,2) [varanda, killer=E]
  // ---------------------------------------------------------------------------
  {
    id: "caso-01",
    number: "01",
    title: "O Café da Manhã",
    subtitle: "Um espresso frio e uma cadeira virada. Aprenda as regras básicas da planta.",
    difficulty: "Iniciante",
    size: 6,
    conceptCard: {
      title: "Regra do Sudoku",
      body: "Cada linha e cada coluna aceitam apenas 1 pessoa. As paredes não bloqueiam linhas nem colunas. Quem dividir o cômodo com a vítima é o(a) assassino(a).",
      diagram: "sudoku",
    },
    rooms: [
      { id: "sala", name: "Sala", tone: "a" },
      { id: "cozinha", name: "Cozinha", tone: "b" },
      { id: "quarto", name: "Quarto", tone: "c" },
      { id: "varanda", name: "Varanda", tone: "d" },
    ],
    roomGrid: [
      ["sala", "sala", "sala", "cozinha", "cozinha", "cozinha"],
      ["sala", "sala", "sala", "cozinha", "cozinha", "cozinha"],
      ["sala", "sala", "sala", "quarto", "quarto", "quarto"],
      ["sala", "sala", "sala", "quarto", "quarto", "quarto"],
      ["varanda", "varanda", "varanda", "varanda", "varanda", "varanda"],
      ["varanda", "varanda", "varanda", "varanda", "varanda", "varanda"],
    ],
    objects: [
      { r: 0, c: 1, type: "chair" },
      { r: 1, c: 3, type: "rug" },
      { r: 1, c: 4, type: "table" },
      { r: 0, c: 5, type: "plant" },
      { r: 2, c: 5, type: "bed" },
      { r: 2, c: 0, type: "stereo" },
      { r: 3, c: 2, type: "shelf" },
      { r: 4, c: 4, type: "sofa" },
      { r: 5, c: 0, type: "plant" },
      { r: 5, c: 5, type: "tv" },
    ],
    windows: [],
    characters: [
      {
        id: "a",
        name: "Ana",
        initial: "A",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "b",
        name: "Beto",
        initial: "B",
        isVictim: false,
        clue: "Estava em um tapete na Cozinha.",
        constraints: [
          { type: "inRoom", room: "cozinha" },
          { type: "onObject", object: "rug" },
        ],
      },
      {
        id: "c",
        name: "Cida",
        initial: "C",
        isVictim: false,
        clue: "Estava em uma cama no Quarto.",
        constraints: [
          { type: "inRoom", room: "quarto" },
          { type: "onObject", object: "bed" },
        ],
      },
      {
        id: "d",
        name: "Davi",
        initial: "D",
        isVictim: false,
        clue: "Estava junto de um aparelho de som.",
        constraints: [{ type: "besideObject", object: "stereo" }],
      },
      {
        id: "e",
        name: "Eva",
        initial: "E",
        isVictim: false,
        clue: "Estava em um sofá na Varanda.",
        constraints: [
          { type: "inRoom", room: "varanda" },
          { type: "onObject", object: "sofa" },
        ],
      },
      {
        id: "v",
        name: "Vitor",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinho com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 02. Aluguel de Fim de Semana (6x6, Iniciante)
  // Target:
  // A(0,3) [banheiro, beside tv(0,2)? No, different room! Put tv(0,4) or (1,3)]
  // Let's check:
  // rooms: quarto(r0-2,c0-1), banho(r0-2,c2-3), hospedes(r0-2,c4-5), sala(r3-5,c0-5)
  // Target:
  // A(0,0) [quarto, on chair], B(1,2) [banho, beside tv(0,2)], C(2,4) [hospedes, on bed],
  // D(3,5) [sala, beside plant(3,4)], E(4,1) [sala, on sofa], V(5,3) [banho? No, sala has D,E,V -> 3! Avoid!]
  // Fix: put D in quarto(2,1) -> wait rows 0-3:
  // A(0,2) [banho, beside tv(0,3)]
  // B(1,0) [quarto, on chair]
  // C(2,5) [hospedes, beside plant(2,4)]
  // D(3,3) [sala, on bed] -> let's use room layout cleanly:
  // quarto: r0-3,c0-1 | banho: r0-3,c2-3 | hospedes: r0-3,c4-5 | sala: r4-5,c0-5
  // A(4,1) [sala, beside tv(4,0)]
  // B(1,0) [quarto, on chair]
  // C(2,2) [banho, alone -> room banho only C]
  // D(0,4) [hospedes, on bed beside plant(1,4)]
  // E(3,5) [hospedes, beside bed(0,4)? No, beside stereo(3,4)]
  // V(5,3) [sala, with A -> killer=A!]
  // Check rows: A=4,B=1,C=2,D=0,E=3,V=5 (all distinct!)
  // Check cols: A=1,B=0,C=2,D=4,E=5,V=3 (all distinct!)
  // Room counts: quarto=1(B), banho=1(C), hospedes=2(D,E), sala=2(A,V). Victim V in sala -> ONLY killer A!
  // ---------------------------------------------------------------------------
  {
    id: "caso-02",
    number: "02",
    title: "Aluguel de Fim de Semana",
    subtitle: "O caução da casa de praia vai sumir se ninguém explicar as pegadas no tapete.",
    difficulty: "Iniciante",
    size: 6,
    conceptCard: {
      title: "Junto de",
      body: "Estar junto de um objeto significa ocupar uma casa adjacente (cima, baixo, esquerda ou direita) no mesmo cômodo. Diagonais não contam.",
      diagram: "beside",
    },
    rooms: [
      { id: "quarto", name: "Suíte", tone: "a" },
      { id: "banho", name: "Banheiro", tone: "b" },
      { id: "hospedes", name: "Hóspedes", tone: "c" },
      { id: "sala", name: "Sala", tone: "d" },
    ],
    roomGrid: [
      ["quarto", "quarto", "banho", "banho", "hospedes", "hospedes"],
      ["quarto", "quarto", "banho", "banho", "hospedes", "hospedes"],
      ["quarto", "quarto", "banho", "banho", "hospedes", "hospedes"],
      ["quarto", "quarto", "banho", "banho", "hospedes", "hospedes"],
      ["sala", "sala", "sala", "sala", "sala", "sala"],
      ["sala", "sala", "sala", "sala", "sala", "sala"],
    ],
    objects: [
      { r: 1, c: 0, type: "chair" },
      { r: 2, c: 1, type: "table" },
      { r: 0, c: 3, type: "shelf" },
      { r: 3, c: 2, type: "table" },
      { r: 0, c: 4, type: "bed" },
      { r: 1, c: 4, type: "plant" },
      { r: 3, c: 4, type: "stereo" },
      { r: 4, c: 0, type: "tv" },
      { r: 5, c: 0, type: "plant" },
      { r: 4, c: 4, type: "table" },
      { r: 5, c: 5, type: "sofa" },
    ],
    windows: [],
    characters: [
      {
        id: "a",
        name: "Ari",
        initial: "A",
        isVictim: false,
        clue: "Estava junto de uma TV.",
        constraints: [{ type: "besideObject", object: "tv" }],
      },
      {
        id: "b",
        name: "Bia",
        initial: "B",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "c",
        name: "Caio",
        initial: "C",
        isVictim: false,
        clue: "Estava no Banheiro, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "banho" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "d",
        name: "Dani",
        initial: "D",
        isVictim: false,
        clue: "Estava em uma cama, junto de uma planta.",
        constraints: [
          { type: "onObject", object: "bed" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "e",
        name: "Edu",
        initial: "E",
        isVictim: false,
        clue: "Estava junto de um aparelho de som.",
        constraints: [{ type: "besideObject", object: "stereo" }],
      },
      {
        id: "v",
        name: "Vania",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 03. A Biblioteca Silenciosa (6x6, Iniciante) -> Introduz Canto
  // Rooms: biblio (r0-2,c0-2), arquivo (r0-2,c3-5), copa (r3-5,c0-2), hall (r3-5,c3-5)
  // Target:
  // A(0,0) [biblio, inCorner], B(1,5) [arquivo, beside shelf(1,4)],
  // C(2,2) [biblio, on chair], D(3,0) [copa, on rug], E(4,4) [hall, beside plant(4,5)], V(5,3) [hall, killer=E]
  // Check rows: 0,1,2,3,4,5. Cols: 0,5,2,0 -> DUPLICATE 0! Fix D(3,1) [copa, beside table(3,0)]
  // Wait A=0,D=1,C=2,V=3,E=4,B=5! All cols distinct!
  // Room counts: biblio=2(A,C), arquivo=1(B), copa=1(D), hall=2(E,V). Victim V in hall -> killer E!
  // ---------------------------------------------------------------------------
  {
    id: "caso-03",
    number: "03",
    title: "A Biblioteca Silenciosa",
    subtitle: "Um livro fora da estante e o silencio quebrado no andar de leitura.",
    difficulty: "Iniciante",
    size: 6,
    conceptCard: {
      title: "Canto",
      body: "Um canto é a casa onde duas paredes do mesmo ambiente se encontram em ângulo reto.",
      diagram: "corner",
    },
    rooms: [
      { id: "biblio", name: "Biblioteca", tone: "a" },
      { id: "arquivo", name: "Arquivo", tone: "b" },
      { id: "copa", name: "Copa", tone: "c" },
      { id: "hall", name: "Hall", tone: "d" },
    ],
    roomGrid: [
      ["biblio", "biblio", "biblio", "arquivo", "arquivo", "arquivo"],
      ["biblio", "biblio", "biblio", "arquivo", "arquivo", "arquivo"],
      ["biblio", "biblio", "biblio", "arquivo", "arquivo", "arquivo"],
      ["copa", "copa", "copa", "hall", "hall", "hall"],
      ["copa", "copa", "copa", "hall", "hall", "hall"],
      ["copa", "copa", "copa", "hall", "hall", "hall"],
    ],
    objects: [
      { r: 0, c: 2, type: "shelf" },
      { r: 2, c: 2, type: "chair" },
      { r: 2, c: 0, type: "table" },
      { r: 0, c: 4, type: "plant" },
      { r: 0, c: 5, type: "plant" },
      { r: 1, c: 4, type: "shelf" },
      { r: 3, c: 0, type: "table" },
      { r: 4, c: 2, type: "plant" },
      { r: 3, c: 3, type: "stereo" },
      { r: 4, c: 5, type: "plant" },
      { r: 5, c: 5, type: "chair" },
    ],
    windows: [],
    characters: [
      {
        id: "a",
        name: "Aldo",
        initial: "A",
        isVictim: false,
        clue: "Estava em um canto da Biblioteca.",
        constraints: [
          { type: "inRoom", room: "biblio" },
          { type: "inCorner" },
        ],
      },
      {
        id: "b",
        name: "Bruna",
        initial: "B",
        isVictim: false,
        clue: "Estava no Arquivo, junto de uma estante e de uma planta.",
        constraints: [
          { type: "inRoom", room: "arquivo" },
          { type: "besideObject", object: "shelf" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "c",
        name: "Cesar",
        initial: "C",
        isVictim: false,
        clue: "Estava em uma poltrona na Biblioteca.",
        constraints: [
          { type: "inRoom", room: "biblio" },
          { type: "onObject", object: "chair" },
        ],
      },
      {
        id: "d",
        name: "Dora",
        initial: "D",
        isVictim: false,
        clue: "Estava na Copa, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "copa" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "e",
        name: "Enzo",
        initial: "E",
        isVictim: false,
        clue: "Estava no Hall, junto de uma planta e não estava em uma poltrona.",
        constraints: [
          { type: "inRoom", room: "hall" },
          { type: "besideObject", object: "plant" },
          { type: "notOnObject", object: "chair" },
        ],
      },
      {
        id: "v",
        name: "Vera",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 04. Luz da Manha (6x6, Iniciante) -> Janela + Nao junto de parede
  // Rooms: sala(r0-2,c0-2), suite(r0-2,c3-5), banho(r3-5,c0-2), estudio(r3-5,c3-5)
  // Target:
  // A(0,0) [sala, inCorner], B(1,5) [suite, byWindow], C(2,4) [suite, on chair],
  // D(4,1) [banho, notBesideWall!], E(3,2) [banho, beside stereo(3,1)], V(5,3) [estudio, solo? No, V needs 2!]
  // Fix: put D(4,1)[banho,notBesideWall], E(3,3)[estudio,beside plant(3,4)], V(5,2)[banho, killer=D!]
  // Check rows: A=0,B=1,C=2,E=3,D=4,V=5. Cols: A=0,D=1,V=2,E=3,C=4,B=5. All distinct!
  // Room counts: sala=1(A), suite=2(B,C), banho=2(D,V), estudio=1(E). Victim V in banho -> killer D!
  // ---------------------------------------------------------------------------
  {
    id: "caso-04",
    number: "04",
    title: "Luz da Manhã",
    subtitle: "Quatro janelas abertas e nenhuma testemunha disposta a falar.",
    difficulty: "Iniciante",
    size: 6,
    conceptCard: {
      title: "Janela e Parede",
      body: "Barras azuis na borda indicam uma janela. Não estar junto de uma parede significa ocupar uma casa totalmente interna do ambiente.",
      diagram: "window",
    },
    rooms: [
      { id: "sala", name: "Sala", tone: "a" },
      { id: "suite", name: "Suíte", tone: "b" },
      { id: "banho", name: "Banheiro", tone: "c" },
      { id: "estudio", name: "Estúdio", tone: "d" },
    ],
    roomGrid: [
      ["sala", "sala", "sala", "suite", "suite", "suite"],
      ["sala", "sala", "sala", "suite", "suite", "suite"],
      ["sala", "sala", "sala", "suite", "suite", "suite"],
      ["banho", "banho", "banho", "estudio", "estudio", "estudio"],
      ["banho", "banho", "banho", "estudio", "estudio", "estudio"],
      ["banho", "banho", "banho", "estudio", "estudio", "estudio"],
    ],
    objects: [
      { r: 0, c: 2, type: "tv" },
      { r: 1, c: 1, type: "table" },
      { r: 2, c: 4, type: "chair" },
      { r: 0, c: 3, type: "bed" },
      { r: 3, c: 4, type: "plant" },
      { r: 4, c: 5, type: "shelf" },
      { r: 5, c: 0, type: "plant" },
      { r: 3, c: 0, type: "table" },
    ],
    windows: [
      { r: 1, c: 0, side: "left" },
      { r: 1, c: 5, side: "right" },
      { r: 4, c: 0, side: "left" },
      { r: 4, c: 5, side: "right" },
    ],
    characters: [
      {
        id: "a",
        name: "Artur",
        initial: "A",
        isVictim: false,
        clue: "Estava em um canto da Sala.",
        constraints: [
          { type: "inRoom", room: "sala" },
          { type: "inCorner" },
        ],
      },
      {
        id: "b",
        name: "Bella",
        initial: "B",
        isVictim: false,
        clue: "Estava na frente de uma janela na Suíte.",
        constraints: [
          { type: "inRoom", room: "suite" },
          { type: "byWindow" },
        ],
      },
      {
        id: "c",
        name: "Ciro",
        initial: "C",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "d",
        name: "Diana",
        initial: "D",
        isVictim: false,
        clue: "Estava no Banheiro e não estava junto de uma parede.",
        constraints: [
          { type: "inRoom", room: "banho" },
          { type: "notBesideWall" },
        ],
      },
      {
        id: "e",
        name: "Elias",
        initial: "E",
        isVictim: false,
        clue: "Estava no Estúdio, junto de uma planta.",
        constraints: [
          { type: "inRoom", room: "estudio" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "v",
        name: "Vanda",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 05. O Apartamento 402 (6x6, Intermediario) -> Alone in Room
  // Rooms: hall(r0-1,c0-2), cozinha(r0-1,c3-5), sala(r2-5,c0-3), quarto(r2-5,c4-5)
  // Target:
  // A(0,1) [hall, aloneInRoom], B(1,4) [cozinha, aloneInRoom],
  // C(2,2) [sala, notBesideWall], D(3,0) [sala, on sofa],
  // E(4,5) [quarto, on bed beside plant(5,5)], V(5,3) [sala -> sala has C,D,V=3! Bad!]
  // Fix: E(4,4)[quarto, beside plant(4,5)], D(3,5)[quarto, on chair], C(2,2)[sala, notBesideWall], V(5,0)[sala, killer=C!]
  // Check rows: A=0,B=1,C=2,D=3,E=4,V=5. Cols: V=0,A=1,C=2,B=4->conflict?
  // Fix cols cleanly: A(0,1)[hall], B(1,3)[cozinha], C(2,2)[sala], D(3,5)[quarto], E(4,4)[quarto], V(5,0)[sala]
  // Check cols: 1,3,2,5,4,0! ALL DISTINCT!
  // Room counts: hall=1(A), cozinha=1(B), quarto=2(D,E), sala=2(C,V). Victim V in sala -> killer C!
  // ---------------------------------------------------------------------------
  {
    id: "caso-05",
    number: "05",
    title: "O Apartamento 402",
    subtitle: "O vizinho ouviu passos de madrugada, mas ninguém admite sair do cômodo.",
    difficulty: "Intermediário",
    size: 6,
    conceptCard: {
      title: "Sozinho no ambiente",
      body: "Quem estava sozinho(a) não dividiu o cômodo com ninguém. Assim que posicionar essa pessoa, risque o restante do ambiente para os outros.",
      diagram: "alone",
    },
    rooms: [
      { id: "hall", name: "Hall", tone: "a" },
      { id: "cozinha", name: "Cozinha", tone: "b" },
      { id: "sala", name: "Sala", tone: "c" },
      { id: "quarto", name: "Quarto", tone: "d" },
    ],
    roomGrid: [
      ["hall", "hall", "hall", "cozinha", "cozinha", "cozinha"],
      ["hall", "hall", "hall", "cozinha", "cozinha", "cozinha"],
      ["sala", "sala", "sala", "sala", "quarto", "quarto"],
      ["sala", "sala", "sala", "sala", "quarto", "quarto"],
      ["sala", "sala", "sala", "sala", "quarto", "quarto"],
      ["sala", "sala", "sala", "sala", "quarto", "quarto"],
    ],
    objects: [
      { r: 0, c: 0, type: "stereo" },
      { r: 1, c: 4, type: "table" },
      { r: 0, c: 5, type: "plant" },
      { r: 3, c: 5, type: "chair" },
      { r: 4, c: 5, type: "plant" },
      { r: 2, c: 4, type: "bed" },
      { r: 2, c: 3, type: "tv" },
      { r: 4, c: 1, type: "table" },
      { r: 5, c: 3, type: "shelf" },
    ],
    windows: [
      { r: 0, c: 3, side: "top" },
      { r: 5, c: 1, side: "bottom" },
    ],
    characters: [
      {
        id: "a",
        name: "Andre",
        initial: "A",
        isVictim: false,
        clue: "Estava sozinho no Hall, junto de um aparelho de som.",
        constraints: [
          { type: "inRoom", room: "hall" },
          { type: "aloneInRoom" },
          { type: "besideObject", object: "stereo" },
        ],
      },
      {
        id: "b",
        name: "Bianca",
        initial: "B",
        isVictim: false,
        clue: "Estava sozinha na Cozinha, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "cozinha" },
          { type: "aloneInRoom" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "c",
        name: "Celso",
        initial: "C",
        isVictim: false,
        clue: "Estava na Sala, junto de uma TV.",
        constraints: [
          { type: "inRoom", room: "sala" },
          { type: "besideObject", object: "tv" },
        ],
      },
      {
        id: "d",
        name: "Debora",
        initial: "D",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "e",
        name: "Erick",
        initial: "E",
        isVictim: false,
        clue: "Estava no Quarto, junto de uma planta.",
        constraints: [
          { type: "inRoom", room: "quarto" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "v",
        name: "Valeria",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 06. Noite na Galeria (6x6, Intermediario) -> Pistas compostas
  // Rooms: galeria(r0-2,c0-3), cofre(r0-2,c4-5), lounge(r3-5,c0-1), jardim(r3-5,c2-5)
  // Target:
  // A(0,0) [galeria, inCorner beside shelf(0,1)],
  // B(1,5) [cofre, byWindow],
  // C(2,2) [galeria, on rug],
  // D(3,1) [lounge, beside plant(3,0)],
  // E(4,4) [jardim, beside table(4,5)],
  // V(5,3) [jardim, killer=E]
  // Check rows: 0,1,2,3,4,5. Cols: 0,5,2,1,4,3! All distinct!
  // Room counts: galeria=2(A,C), cofre=1(B), lounge=1(D), jardim=2(E,V). Victim V in jardim -> killer E!
  // ---------------------------------------------------------------------------
  {
    id: "caso-06",
    number: "06",
    title: "Noite na Galeria",
    subtitle: "Um quadro de valor sumiu e a luz de emergencia durou dez segundos.",
    difficulty: "Intermediário",
    size: 6,
    rooms: [
      { id: "galeria", name: "Galeria", tone: "a" },
      { id: "cofre", name: "Cofre", tone: "b" },
      { id: "lounge", name: "Lounge", tone: "c" },
      { id: "jardim", name: "Jardim", tone: "d" },
    ],
    roomGrid: [
      ["galeria", "galeria", "galeria", "galeria", "cofre", "cofre"],
      ["galeria", "galeria", "galeria", "galeria", "cofre", "cofre"],
      ["galeria", "galeria", "galeria", "galeria", "cofre", "cofre"],
      ["lounge", "lounge", "jardim", "jardim", "jardim", "jardim"],
      ["lounge", "lounge", "jardim", "jardim", "jardim", "jardim"],
      ["lounge", "lounge", "jardim", "jardim", "jardim", "jardim"],
    ],
    objects: [
      { r: 0, c: 1, type: "shelf" },
      { r: 2, c: 2, type: "rug" },
      { r: 1, c: 3, type: "table" },
      { r: 0, c: 4, type: "tv" },
      { r: 3, c: 0, type: "plant" },
      { r: 5, c: 0, type: "chair" },
      { r: 4, c: 5, type: "table" },
      { r: 3, c: 2, type: "plant" },
      { r: 5, c: 5, type: "plant" },
    ],
    windows: [
      { r: 1, c: 5, side: "right" },
      { r: 4, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Alan",
        initial: "A",
        isVictim: false,
        clue: "Estava em um canto, junto de uma estante.",
        constraints: [
          { type: "inCorner" },
          { type: "besideObject", object: "shelf" },
        ],
      },
      {
        id: "b",
        name: "Brena",
        initial: "B",
        isVictim: false,
        clue: "Estava no Cofre, na frente de uma janela.",
        constraints: [
          { type: "inRoom", room: "cofre" },
          { type: "byWindow" },
        ],
      },
      {
        id: "c",
        name: "Clara",
        initial: "C",
        isVictim: false,
        clue: "Estava em um tapete.",
        constraints: [{ type: "onObject", object: "rug" }],
      },
      {
        id: "d",
        name: "Diego",
        initial: "D",
        isVictim: false,
        clue: "Estava no Lounge, junto de uma planta.",
        constraints: [
          { type: "inRoom", room: "lounge" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "e",
        name: "Elisa",
        initial: "E",
        isVictim: false,
        clue: "Estava no Jardim, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "jardim" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "v",
        name: "Vicente",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinho com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 07. Jantar no Conves (7x7, Intermediario) -> 5 ambientes
  // Rooms:
  // proa(r0-2,c0-3), cabine(r0-2,c4-6), salao(r3-6,c0-2), bar(r3-4,c3-6), popa(r5-6,c3-6)
  // Target:
  // A(0,1) [proa, byWindow], B(1,5) [cabine, on bed],
  // C(2,3) [proa, beside plant(2,2)], D(3,0) [salao, inCorner],
  // E(4,4) [bar, beside table(4,5)], F(5,6) [popa, on chair],
  // V(6,2) [salao, killer=D!]
  // Check rows: 0,1,2,3,4,5,6. Cols: 1,5,3,0,4,6,2! ALL DISTINCT!
  // Room counts: proa=2(A,C), cabine=1(B), salao=2(D,V), bar=1(E), popa=1(F). Victim V in salao -> killer D!
  // ---------------------------------------------------------------------------
  {
    id: "caso-07",
    number: "07",
    title: "Jantar no Convés",
    subtitle: "O iate parou longe da costa e ninguém pode deixar o barco até a maré baixar.",
    difficulty: "Intermediário",
    size: 7,
    rooms: [
      { id: "proa", name: "Proa", tone: "a" },
      { id: "cabine", name: "Cabine", tone: "b" },
      { id: "salao", name: "Salão", tone: "c" },
      { id: "bar", name: "Bar", tone: "d" },
      { id: "popa", name: "Popa", tone: "e" },
    ],
    roomGrid: [
      ["proa", "proa", "proa", "proa", "cabine", "cabine", "cabine"],
      ["proa", "proa", "proa", "proa", "cabine", "cabine", "cabine"],
      ["proa", "proa", "proa", "proa", "cabine", "cabine", "cabine"],
      ["salao", "salao", "salao", "bar", "bar", "bar", "bar"],
      ["salao", "salao", "salao", "bar", "bar", "bar", "bar"],
      ["salao", "salao", "salao", "popa", "popa", "popa", "popa"],
      ["salao", "salao", "salao", "popa", "popa", "popa", "popa"],
    ],
    objects: [
      { r: 1, c: 5, type: "bed" },
      { r: 0, c: 6, type: "shelf" },
      { r: 2, c: 2, type: "plant" },
      { r: 0, c: 3, type: "stereo" },
      { r: 4, c: 5, type: "table" },
      { r: 3, c: 6, type: "tv" },
      { r: 5, c: 6, type: "chair" },
      { r: 6, c: 3, type: "plant" },
      { r: 4, c: 1, type: "table" },
      { r: 5, c: 0, type: "plant" },
    ],
    windows: [
      { r: 0, c: 1, side: "top" },
      { r: 2, c: 6, side: "right" },
      { r: 6, c: 5, side: "bottom" },
      { r: 3, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Alice",
        initial: "A",
        isVictim: false,
        clue: "Estava na frente de uma janela na Proa.",
        constraints: [
          { type: "inRoom", room: "proa" },
          { type: "byWindow" },
        ],
      },
      {
        id: "b",
        name: "Bruno",
        initial: "B",
        isVictim: false,
        clue: "Estava em uma cama.",
        constraints: [{ type: "onObject", object: "bed" }],
      },
      {
        id: "c",
        name: "Camila",
        initial: "C",
        isVictim: false,
        clue: "Estava na Proa, junto de uma planta.",
        constraints: [
          { type: "inRoom", room: "proa" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "d",
        name: "Daniel",
        initial: "D",
        isVictim: false,
        clue: "Estava em um canto do Salão, na frente de uma janela.",
        constraints: [
          { type: "inRoom", room: "salao" },
          { type: "inCorner" },
          { type: "byWindow" },
        ],
      },
      {
        id: "e",
        name: "Elena",
        initial: "E",
        isVictim: false,
        clue: "Estava no Bar, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "bar" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "f",
        name: "Fabio",
        initial: "F",
        isVictim: false,
        clue: "Estava em uma poltrona na Popa.",
        constraints: [
          { type: "inRoom", room: "popa" },
          { type: "onObject", object: "chair" },
        ],
      },
      {
        id: "v",
        name: "Vinicius",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinho com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 08. O Atelie Fechado (7x7, Avancado) -> Direcoes cardeais
  // Rooms: pintura(r0-2,c0-2), escultura(r0-2,c3-6), deposito(r3-6,c0-1),
  //        escritorio(r3-4,c2-4), terraco(r3-4,c5-6), galeria(r5-6,c2-6)
  // Target:
  // A(0,2) [pintura, beside plant(0,1)],
  // B(1,6) [escultura, byWindow],
  // C(2,4) [escultura, on rug],
  // D(3,0) [deposito, inCorner],
  // E(4,3) [escritorio, beside table(3,3)],
  // F(5,5) [galeria, on chair],
  // V(6,1) [deposito, killer=D!]
  // Check rows: 0,1,2,3,4,5,6. Cols: 2,6,4,0,3,5,1! ALL DISTINCT!
  // Room counts: pintura=1(A), escultura=2(B,C), deposito=2(D,V), escritorio=1(E), terraco=0, galeria=1(F).
  // Victim V in deposito -> killer D!
  // ---------------------------------------------------------------------------
  {
    id: "caso-08",
    number: "08",
    title: "O Ateliê Fechado",
    subtitle: "Tinta fresca no piso e direcoes cruzadas entre os artistas residentes.",
    difficulty: "Avançado",
    size: 7,
    conceptCard: {
      title: "Direcoes cardeais",
      body: "Norte significa qualquer linha acima. Sul, abaixo. Oeste, qualquer coluna à esquerda. Leste, à direita.",
      diagram: "compass",
    },
    rooms: [
      { id: "pintura", name: "Pintura", tone: "a" },
      { id: "escultura", name: "Escultura", tone: "b" },
      { id: "deposito", name: "Depósito", tone: "c" },
      { id: "escritorio", name: "Escritório", tone: "d" },
      { id: "terraco", name: "Terraço", tone: "e" },
      { id: "galeria", name: "Galeria", tone: "f" },
    ],
    roomGrid: [
      ["pintura", "pintura", "pintura", "escultura", "escultura", "escultura", "escultura"],
      ["pintura", "pintura", "pintura", "escultura", "escultura", "escultura", "escultura"],
      ["pintura", "pintura", "pintura", "escultura", "escultura", "escultura", "escultura"],
      ["deposito", "deposito", "escritorio", "escritorio", "escritorio", "terraco", "terraco"],
      ["deposito", "deposito", "escritorio", "escritorio", "escritorio", "terraco", "terraco"],
      ["deposito", "deposito", "galeria", "galeria", "galeria", "galeria", "galeria"],
      ["deposito", "deposito", "galeria", "galeria", "galeria", "galeria", "galeria"],
    ],
    objects: [
      { r: 0, c: 1, type: "plant" },
      { r: 2, c: 0, type: "shelf" },
      { r: 2, c: 4, type: "rug" },
      { r: 0, c: 5, type: "table" },
      { r: 3, c: 3, type: "table" },
      { r: 4, c: 6, type: "plant" },
      { r: 5, c: 5, type: "chair" },
      { r: 6, c: 3, type: "stereo" },
      { r: 5, c: 0, type: "shelf" },
    ],
    windows: [
      { r: 0, c: 2, side: "top" },
      { r: 1, c: 6, side: "right" },
      { r: 3, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Arthur",
        initial: "A",
        isVictim: false,
        clue: "Estava na Pintura, na frente de uma janela.",
        constraints: [
          { type: "inRoom", room: "pintura" },
          { type: "byWindow" },
        ],
      },
      {
        id: "b",
        name: "Beatriz",
        initial: "B",
        isVictim: false,
        clue: "Estava na frente de uma janela na Escultura.",
        constraints: [
          { type: "inRoom", room: "escultura" },
          { type: "byWindow" },
        ],
      },
      {
        id: "c",
        name: "Carlos",
        initial: "C",
        isVictim: false,
        clue: "Estava em um tapete.",
        constraints: [{ type: "onObject", object: "rug" }],
      },
      {
        id: "d",
        name: "Dalva",
        initial: "D",
        isVictim: false,
        clue: "Estava em um canto do Depósito, na frente de uma janela e ao norte de Fernanda.",
        constraints: [
          { type: "inRoom", room: "deposito" },
          { type: "inCorner" },
          { type: "byWindow" },
          { type: "directionFrom", target: "f", dir: "north" },
        ],
      },
      {
        id: "e",
        name: "Emanuel",
        initial: "E",
        isVictim: false,
        clue: "Estava no Escritório, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "escritorio" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "f",
        name: "Fernanda",
        initial: "F",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "v",
        name: "Valter",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinho com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 09. Suite Presidencial (7x7, Avancado) -> Diagonal + Mesmo comodo
  // Rooms: master(r0-2,c0-3), banho(r0-2,c4-6), estar(r3-6,c0-3), copa(r3-6,c4-6)
  // Target:
  // A(0,1) [master, diagonalToObject plant(1,2)],
  // B(1,5) [banho, aloneInRoom],
  // C(2,3) [master, beside plant(1,2)? No, (2,3) is diagonal to (1,2) -> on chair!],
  // D(3,4) [copa, inCorner beside table(3,5)],
  // E(4,2) [estar, notBesideWall],
  // F(5,6) [copa, on sofa],
  // V(6,0) [estar, killer=E!]
  // Check rows: 0,1,2,3,4,5,6. Cols: 1,5,3,4,2,6,0! ALL DISTINCT!
  // Room counts: master=2(A,C), banho=1(B), copa=2(D,F), estar=2(E,V). Victim V in estar -> killer E!
  // ---------------------------------------------------------------------------
  {
    id: "caso-09",
    number: "09",
    title: "Suíte Presidencial",
    subtitle: "O cofre ficou aberto e o mordomo jura que ninguém atravessou o corredor.",
    difficulty: "Avançado",
    size: 7,
    conceptCard: {
      title: "Diagonal",
      body: "Na diagonal significa exatamente 1 linha e 1 coluna de distância do objeto, dentro do mesmo ambiente.",
      diagram: "diagonal",
    },
    rooms: [
      { id: "master", name: "Master", tone: "a" },
      { id: "banho", name: "Banho", tone: "b" },
      { id: "estar", name: "Estar", tone: "c" },
      { id: "copa", name: "Copa", tone: "d" },
    ],
    roomGrid: [
      ["master", "master", "master", "master", "banho", "banho", "banho"],
      ["master", "master", "master", "master", "banho", "banho", "banho"],
      ["master", "master", "master", "master", "banho", "banho", "banho"],
      ["estar", "estar", "estar", "estar", "copa", "copa", "copa"],
      ["estar", "estar", "estar", "estar", "copa", "copa", "copa"],
      ["estar", "estar", "estar", "estar", "copa", "copa", "copa"],
      ["estar", "estar", "estar", "estar", "copa", "copa", "copa"],
    ],
    objects: [
      { r: 1, c: 2, type: "plant" },
      { r: 2, c: 3, type: "chair" },
      { r: 0, c: 0, type: "bed" },
      { r: 1, c: 6, type: "shelf" },
      { r: 3, c: 5, type: "table" },
      { r: 5, c: 6, type: "sofa" },
      { r: 4, c: 1, type: "tv" },
      { r: 6, c: 3, type: "plant" },
    ],
    windows: [
      { r: 0, c: 5, side: "top" },
      { r: 5, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Amalia",
        initial: "A",
        isVictim: false,
        clue: "Estava na Master, na diagonal de uma planta e ao norte de Bruno.",
        constraints: [
          { type: "inRoom", room: "master" },
          { type: "diagonalToObject", object: "plant" },
          { type: "directionFrom", target: "b", dir: "north" },
        ],
      },
      {
        id: "b",
        name: "Bruno",
        initial: "B",
        isVictim: false,
        clue: "Estava sozinho no Banho, junto de uma estante.",
        constraints: [
          { type: "inRoom", room: "banho" },
          { type: "aloneInRoom" },
          { type: "besideObject", object: "shelf" },
        ],
      },
      {
        id: "c",
        name: "Catarina",
        initial: "C",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "d",
        name: "Dante",
        initial: "D",
        isVictim: false,
        clue: "Estava em um canto da Copa, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "copa" },
          { type: "inCorner" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "e",
        name: "Estela",
        initial: "E",
        isVictim: false,
        clue: "Estava no Estar, junto de uma TV e não estava junto de uma parede.",
        constraints: [
          { type: "inRoom", room: "estar" },
          { type: "besideObject", object: "tv" },
          { type: "notBesideWall" },
        ],
      },
      {
        id: "f",
        name: "Felipe",
        initial: "F",
        isVictim: false,
        clue: "Estava em um sofa.",
        constraints: [{ type: "onObject", object: "sofa" }],
      },
      {
        id: "v",
        name: "Vitoria",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 10. O Teatro Vazio (8x8, Avancado) -> Primeiro caso 8x8!
  // Rooms:
  // palco(r0-2,c0-3), camarim(r0-2,c4-7),
  // plateia(r3-5,c0-4), cabine(r3-5,c5-7),
  // foyer(r6-7,c0-4), bilheteria(r6-7,c5-7)
  // Target:
  // A(0,1) [palco, byWindow],
  // B(1,6) [camarim, on chair],
  // C(2,3) [palco, beside stereo(2,2)],
  // D(3,5) [cabine, inCorner beside table(3,6)],
  // E(4,2) [plateia, notBesideWall],
  // F(5,7) [cabine, byWindow],
  // G(6,4) [foyer, beside plant(6,3)],
  // V(7,0) [foyer, killer=G!]
  // Check rows: 0,1,2,3,4,5,6,7. Cols: 1,6,3,5,2,7,4,0! ALL DISTINCT!
  // Room counts: palco=2(A,C), camarim=1(B), plateia=1(E), cabine=2(D,F), foyer=2(G,V), bilheteria=0.
  // Victim V in foyer -> killer G!
  // ---------------------------------------------------------------------------
  {
    id: "caso-10",
    number: "10",
    title: "O Teatro Vazio",
    subtitle: "As cortinas fecharam cedo demais. Bem-vindo ao seu primeiro mapa 8 por 8.",
    difficulty: "Avançado",
    size: 8,
    rooms: [
      { id: "palco", name: "Palco", tone: "a" },
      { id: "camarim", name: "Camarim", tone: "b" },
      { id: "plateia", name: "Plateia", tone: "c" },
      { id: "cabine", name: "Cabine", tone: "d" },
      { id: "foyer", name: "Foyer", tone: "e" },
      { id: "bilheteria", name: "Bilheteria", tone: "f" },
    ],
    roomGrid: [
      ["palco", "palco", "palco", "palco", "camarim", "camarim", "camarim", "camarim"],
      ["palco", "palco", "palco", "palco", "camarim", "camarim", "camarim", "camarim"],
      ["palco", "palco", "palco", "palco", "camarim", "camarim", "camarim", "camarim"],
      ["plateia", "plateia", "plateia", "plateia", "plateia", "cabine", "cabine", "cabine"],
      ["plateia", "plateia", "plateia", "plateia", "plateia", "cabine", "cabine", "cabine"],
      ["plateia", "plateia", "plateia", "plateia", "plateia", "cabine", "cabine", "cabine"],
      ["foyer", "foyer", "foyer", "foyer", "foyer", "bilheteria", "bilheteria", "bilheteria"],
      ["foyer", "foyer", "foyer", "foyer", "foyer", "bilheteria", "bilheteria", "bilheteria"],
    ],
    objects: [
      { r: 2, c: 2, type: "stereo" },
      { r: 1, c: 6, type: "chair" },
      { r: 0, c: 4, type: "shelf" },
      { r: 3, c: 6, type: "table" },
      { r: 4, c: 1, type: "tv" },
      { r: 5, c: 3, type: "shelf" },
      { r: 6, c: 3, type: "plant" },
      { r: 7, c: 6, type: "table" },
    ],
    windows: [
      { r: 0, c: 1, side: "top" },
      { r: 5, c: 7, side: "right" },
      { r: 4, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Augusto",
        initial: "A",
        isVictim: false,
        clue: "Estava na frente de uma janela no Palco.",
        constraints: [
          { type: "inRoom", room: "palco" },
          { type: "byWindow" },
        ],
      },
      {
        id: "b",
        name: "Berta",
        initial: "B",
        isVictim: false,
        clue: "Estava em uma poltrona.",
        constraints: [{ type: "onObject", object: "chair" }],
      },
      {
        id: "c",
        name: "Claudio",
        initial: "C",
        isVictim: false,
        clue: "Estava no Palco, junto de um aparelho de som.",
        constraints: [
          { type: "inRoom", room: "palco" },
          { type: "besideObject", object: "stereo" },
        ],
      },
      {
        id: "d",
        name: "Denise",
        initial: "D",
        isVictim: false,
        clue: "Estava em um canto da Cabine, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "cabine" },
          { type: "inCorner" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "e",
        name: "Eitor",
        initial: "E",
        isVictim: false,
        clue: "Estava na Plateia, junto de uma TV e não estava junto de uma parede.",
        constraints: [
          { type: "inRoom", room: "plateia" },
          { type: "besideObject", object: "tv" },
          { type: "notBesideWall" },
        ],
      },
      {
        id: "f",
        name: "Flavia",
        initial: "F",
        isVictim: false,
        clue: "Estava na Cabine, na frente de uma janela.",
        constraints: [
          { type: "inRoom", room: "cabine" },
          { type: "byWindow" },
        ],
      },
      {
        id: "g",
        name: "Guto",
        initial: "G",
        isVictim: false,
        clue: "Estava no Foyer, junto de uma planta.",
        constraints: [
          { type: "inRoom", room: "foyer" },
          { type: "besideObject", object: "plant" },
        ],
      },
      {
        id: "v",
        name: "Vivian",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 11. Mansao da Serra (8x8, Especialista)
  // Rooms:
  // biblioteca(r0-2,c0-2), salao(r0-2,c3-5), jardim(r0-2,c6-7),
  // cozinha(r3-5,c0-3), quarto(r3-5,c4-7), adega(r6-7,c0-7)
  // Target:
  // A(0,0) [biblioteca, inCorner],
  // B(1,4) [salao, notBesideWall],
  // C(2,7) [jardim, byWindow],
  // D(3,2) [cozinha, beside table(3,3)],
  // E(4,6) [quarto, on bed],
  // F(5,5) [quarto, beside bed(4,6)? No, diagonal! Put plant(5,4)],
  // G(6,1) [adega, beside shelf(6,0)],
  // V(7,3) [adega, killer=G!]
  // Check rows: 0,1,2,3,4,5,6,7. Cols: 0,4,7,2,6,5,1,3! ALL DISTINCT!
  // Room counts: biblioteca=1(A), salao=1(B), jardim=1(C), cozinha=1(D), quarto=2(E,F), adega=2(G,V).
  // Victim V in adega -> killer G!
  // ---------------------------------------------------------------------------
  {
    id: "caso-11",
    number: "11",
    title: "Mansão da Serra",
    subtitle: "Chuva forte, energia fora do ar e sete hóspedes presos dentro de casa.",
    difficulty: "Especialista",
    size: 8,
    rooms: [
      { id: "biblioteca", name: "Biblioteca", tone: "a" },
      { id: "salao", name: "Salão", tone: "b" },
      { id: "jardim", name: "Jardim", tone: "c" },
      { id: "cozinha", name: "Cozinha", tone: "d" },
      { id: "quarto", name: "Quarto", tone: "e" },
      { id: "adega", name: "Adega", tone: "f" },
    ],
    roomGrid: [
      ["biblioteca", "biblioteca", "biblioteca", "salao", "salao", "salao", "jardim", "jardim"],
      ["biblioteca", "biblioteca", "biblioteca", "salao", "salao", "salao", "jardim", "jardim"],
      ["biblioteca", "biblioteca", "biblioteca", "salao", "salao", "salao", "jardim", "jardim"],
      ["cozinha", "cozinha", "cozinha", "cozinha", "quarto", "quarto", "quarto", "quarto"],
      ["cozinha", "cozinha", "cozinha", "cozinha", "quarto", "quarto", "quarto", "quarto"],
      ["cozinha", "cozinha", "cozinha", "cozinha", "quarto", "quarto", "quarto", "quarto"],
      ["adega", "adega", "adega", "adega", "adega", "adega", "adega", "adega"],
      ["adega", "adega", "adega", "adega", "adega", "adega", "adega", "adega"],
    ],
    objects: [
      { r: 0, c: 2, type: "shelf" },
      { r: 2, c: 4, type: "stereo" },
      { r: 0, c: 6, type: "plant" },
      { r: 3, c: 3, type: "table" },
      { r: 4, c: 0, type: "plant" },
      { r: 4, c: 6, type: "bed" },
      { r: 5, c: 4, type: "plant" },
      { r: 6, c: 0, type: "shelf" },
      { r: 7, c: 7, type: "tv" },
    ],
    windows: [
      { r: 2, c: 7, side: "right" },
      { r: 1, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Alvaro",
        initial: "A",
        isVictim: false,
        clue: "Estava em um canto da Biblioteca, a oeste de Dalia e sem estante ao lado.",
        constraints: [
          { type: "inRoom", room: "biblioteca" },
          { type: "inCorner" },
          { type: "notBesideObject", object: "shelf" },
          { type: "directionFrom", target: "d", dir: "west" },
        ],
      },
      {
        id: "b",
        name: "Bárbara",
        initial: "B",
        isVictim: false,
        clue: "Estava no Salão e não estava junto de uma parede.",
        constraints: [
          { type: "inRoom", room: "salao" },
          { type: "notBesideWall" },
        ],
      },
      {
        id: "c",
        name: "Caetano",
        initial: "C",
        isVictim: false,
        clue: "Estava no Jardim, na frente de uma janela.",
        constraints: [
          { type: "inRoom", room: "jardim" },
          { type: "byWindow" },
        ],
      },
      {
        id: "d",
        name: "Dalia",
        initial: "D",
        isVictim: false,
        clue: "Estava sozinha na Cozinha, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "cozinha" },
          { type: "aloneInRoom" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "e",
        name: "Eduardo",
        initial: "E",
        isVictim: false,
        clue: "Estava em uma cama.",
        constraints: [{ type: "onObject", object: "bed" }],
      },
      {
        id: "f",
        name: "Fabiana",
        initial: "F",
        isVictim: false,
        clue: "Estava no Quarto, junto de uma planta e ao sul de Eduardo.",
        constraints: [
          { type: "inRoom", room: "quarto" },
          { type: "besideObject", object: "plant" },
          { type: "directionFrom", target: "e", dir: "south" },
        ],
      },
      {
        id: "g",
        name: "Gustavo",
        initial: "G",
        isVictim: false,
        clue: "Estava na Adega, junto de uma estante.",
        constraints: [
          { type: "inRoom", room: "adega" },
          { type: "besideObject", object: "shelf" },
        ],
      },
      {
        id: "v",
        name: "Vania",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinha com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // 12. O Ultimo Expresso (8x8, Especialista) -> Caso Final!
  // Rooms (vagoes do trem!):
  // cabine1(r0-2,c0-3), cabine2(r0-2,c4-7),
  // restaurante(r3-5,c0-3), lounge(r3-5,c4-7),
  // bagagem(r6-7,c0-3), posto(r6-7,c4-7)
  // Target:
  // A(0,2) [cabine1, on bed],
  // B(1,6) [cabine2, byWindow? No, c=6 isn't edge! Use (1,7)!]
  // Wait let's plan clean cols:
  // A(0,2) [cabine1, on bed]
  // B(1,7) [cabine2, byWindow]
  // C(2,0) [cabine1, inCorner beside shelf(2,1)]
  // D(3,5) [lounge, beside sofa(3,4)]
  // E(4,1) [restaurante, notBesideWall]
  // F(5,4) [lounge, inCorner beside table(4,4)]
  // G(6,6) [posto, on chair]
  // V(7,3) [posto? NO, c=3 is bagagem! Fix V(7,3) -> restaurante/bagagem has 1, G alone!]
  // Make bagagem(r6-7,c0-2), posto(r6-7,c3-7)!
  // Now: A(0,2), B(1,7), C(2,0), D(3,5), E(4,1), F(5,4), G(6,6), V(7,3)!
  // Check rows: 0,1,2,3,4,5,6,7. Cols: 2,7,0,5,1,4,6,3! ALL DISTINCT!
  // Room counts: cabine1=2(A,C), cabine2=1(B), restaurante=1(E), lounge=2(D,F), bagagem=0, posto=2(G,V)!
  // Victim V in posto -> killer G!
  // ---------------------------------------------------------------------------
  {
    id: "caso-12",
    number: "12",
    title: "O Último Expresso",
    subtitle: "O trem cruzou a fronteira sob neblina. Um vagao inteiro guarda a resposta.",
    difficulty: "Especialista",
    size: 8,
    rooms: [
      { id: "cabine1", name: "Cabine 1", tone: "a" },
      { id: "cabine2", name: "Cabine 2", tone: "b" },
      { id: "restaurante", name: "Restaurante", tone: "c" },
      { id: "lounge", name: "Lounge", tone: "d" },
      { id: "bagagem", name: "Bagagem", tone: "e" },
      { id: "posto", name: "Posto", tone: "f" },
    ],
    roomGrid: [
      ["cabine1", "cabine1", "cabine1", "cabine1", "cabine2", "cabine2", "cabine2", "cabine2"],
      ["cabine1", "cabine1", "cabine1", "cabine1", "cabine2", "cabine2", "cabine2", "cabine2"],
      ["cabine1", "cabine1", "cabine1", "cabine1", "cabine2", "cabine2", "cabine2", "cabine2"],
      ["restaurante", "restaurante", "restaurante", "restaurante", "lounge", "lounge", "lounge", "lounge"],
      ["restaurante", "restaurante", "restaurante", "restaurante", "lounge", "lounge", "lounge", "lounge"],
      ["restaurante", "restaurante", "restaurante", "restaurante", "lounge", "lounge", "lounge", "lounge"],
      ["bagagem", "bagagem", "bagagem", "posto", "posto", "posto", "posto", "posto"],
      ["bagagem", "bagagem", "bagagem", "posto", "posto", "posto", "posto", "posto"],
    ],
    objects: [
      { r: 0, c: 2, type: "bed" },
      { r: 2, c: 1, type: "shelf" },
      { r: 1, c: 5, type: "plant" },
      { r: 3, c: 4, type: "sofa" },
      { r: 4, c: 4, type: "table" },
      { r: 4, c: 2, type: "table" },
      { r: 6, c: 6, type: "chair" },
      { r: 7, c: 0, type: "shelf" },
    ],
    windows: [
      { r: 1, c: 7, side: "right" },
      { r: 4, c: 0, side: "left" },
    ],
    characters: [
      {
        id: "a",
        name: "Antonio",
        initial: "A",
        isVictim: false,
        clue: "Estava em uma cama na Cabine 1.",
        constraints: [
          { type: "inRoom", room: "cabine1" },
          { type: "onObject", object: "bed" },
        ],
      },
      {
        id: "b",
        name: "Breno",
        initial: "B",
        isVictim: false,
        clue: "Estava na Cabine 2, na frente de uma janela.",
        constraints: [
          { type: "inRoom", room: "cabine2" },
          { type: "byWindow" },
        ],
      },
      {
        id: "c",
        name: "Cecilia",
        initial: "C",
        isVictim: false,
        clue: "Estava em um canto da Cabine 1, junto de uma estante.",
        constraints: [
          { type: "inRoom", room: "cabine1" },
          { type: "inCorner" },
          { type: "besideObject", object: "shelf" },
        ],
      },
      {
        id: "d",
        name: "Douglas",
        initial: "D",
        isVictim: false,
        clue: "Estava no Lounge, junto de um sofa.",
        constraints: [
          { type: "inRoom", room: "lounge" },
          { type: "besideObject", object: "sofa" },
        ],
      },
      {
        id: "e",
        name: "Emilia",
        initial: "E",
        isVictim: false,
        clue: "Estava no Restaurante, junto de uma mesa e não estava junto de uma parede.",
        constraints: [
          { type: "inRoom", room: "restaurante" },
          { type: "besideObject", object: "table" },
          { type: "notBesideWall" },
        ],
      },
      {
        id: "f",
        name: "Francisco",
        initial: "F",
        isVictim: false,
        clue: "Estava em um canto do Lounge, junto de uma mesa.",
        constraints: [
          { type: "inRoom", room: "lounge" },
          { type: "inCorner" },
          { type: "besideObject", object: "table" },
        ],
      },
      {
        id: "g",
        name: "Helena",
        initial: "H",
        isVictim: false,
        clue: "Estava em uma poltrona no Posto.",
        constraints: [
          { type: "inRoom", room: "posto" },
          { type: "onObject", object: "chair" },
        ],
      },
      {
        id: "v",
        name: "Vitor",
        initial: "V",
        isVictim: true,
        clue: "A vítima. Estava no último quadrado livre, sozinho com o(a) assassino(a).",
        constraints: [],
      },
    ],
  },
];

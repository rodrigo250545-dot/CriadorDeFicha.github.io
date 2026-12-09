/* RM · Reflexos de Milhares — dados do livro de regras (Remake · 4 atributos em dados · 12 níveis) */

/* Dados: d4 d6 d8 d10 d12 · valor médio usado nas fórmulas fixas */
const DADOS = ['d4', 'd6', 'd8', 'd10', 'd12'];
const DVAL = [2, 3, 4, 5, 6];

const ATRIBUTOS = [
  { key: 'FOR', nome: 'Força', abv: 'FOR', texto: 'Ataques corpo a corpo, carregar, partir, trepar. Define a Carga (3 + 2 × valor).' },
  { key: 'AGI', nome: 'Agilidade', abv: 'AGI', texto: 'Esquiva, pontaria, furtividade, iniciativa. Define a Defesa (2 + valor).' },
  { key: 'DUR', nome: 'Dureza', abv: 'DUR', texto: 'Resistência do corpo a dor, veneno e cansaço. Define a Vida (4 + 3 × valor).' },
  { key: 'VON', nome: 'Vontade', abv: 'VON', texto: 'Determinação, controlo de si, influência social. Define o Foco (2 + 2 × valor), a Sanidade e a mão de cartas no Paralelo.' },
];

/* 12 níveis · títulos: Aprendiz 1–3 · Veterano 4–6 · Especialista 7–9 · Mestre 10–12 */
const nivelInfo = (n) => {
  n = Math.max(1, Math.min(12, parseInt(n, 10) || 1));
  return {
    n,
    titulo: n <= 3 ? 'Aprendiz' : n <= 6 ? 'Veterano' : n <= 9 ? 'Especialista' : 'Mestre',
    pontos: 3 + [3, 5, 7, 9, 11].filter(x => n >= x).length,
    maxStep: n <= 6 ? 2 : n <= 9 ? 3 : 4,
    extra: n <= 3 ? '' : n <= 6 ? '1d4' : n <= 9 ? '1d6' : '1d8',
    rage: n <= 6 ? '1d4' : n <= 9 ? '1d6' : '1d8',
  };
};

const RACAS = [
  { id: 'humano', nome: 'Humano', rom: 'I', texto: 'A raça mais comum. Adaptáveis, resilientes, completamente capazes de carregar Truques. Não têm nenhuma característica que os destaque, e é exatamente isso que os torna perigosos. Ninguém subestima o que já conhece.',
    passivas: [{ nome: 'Força de Vontade Ordinária', tag: 'Passiva', texto: 'Uma vez por sessão, relanças um teste de Determinação falhado.' }] },
  { id: 'nosferatus', nome: 'Nosferatus', rom: 'II', texto: 'Raça rara, descendente de indivíduos transformados pelo sangue da Árvore Rubra. Vivem muito mais tempo, veem na escuridão e dependem de sangue para manter o corpo em boas condições. A aparência varia: uns quase humanos, outros com pele alterada, feições deformadas e caninos desenvolvidos.',
    passivas: [{ nome: 'Sanguessuga', tag: 'Passiva', texto: 'Ao sugar o sangue de um alvo vivo, recuperas 1d6 + Dureza de Vida por turno. Se passares uma sessão sem te alimentar, o dado de Dureza desce um degrau até beberes sangue.' }] },
  { id: 'android', nome: 'Android', rom: 'III', texto: 'Há uma distinção crucial: o Android de Origem Humana (corpo parcialmente mecânico, base biológica humana intacta, tem Truques e acede ao Paralelo) e o Android Puro (sintético, construído de raiz, sem Truques e sem Reflexo).',
    variantes: [
      { id: 'humana', nome: 'Origem Humana', passivas: [{ nome: 'Interface Híbrida', tag: 'Passiva', texto: 'Gastas 1 de Foco para relançar um teste de Vontade, uma vez por cena.' }] },
      { id: 'sintetico', nome: 'Puro (Sintético)', semTruque: true, passivas: [{ nome: 'Sem Fantasmas', tag: 'Passiva', texto: 'Imune a Tormentos e a Insanidade. Sem Truque e sem Paralelo.' }] },
    ] },
];

/* [nome, aptidão principal (d8), aptidão ligada ao passado (d4), descrição] */
const ANTECEDENTES = [
  ['Contrabandista', 'sigilo', 'labia', 'Conheces os caminhos que os mapas não mostram.'],
  ['Médico de Campanha', 'medicina', 'estudos', 'Já costuraste pessoas com o que tinhas à mão.'],
  ['Músico de Rua', 'labia', 'aura', 'A tua voz ou instrumento abre portas que o dinheiro não consegue.'],
  ['Ex-Soldado', 'combate', 'resistencia', 'Sobreviveste a coisas que não deverias ter sobrevivido.'],
  ['Ladrão', 'sigilo', 'reflexos', 'Os teus dedos são mais rápidos do que os olhos dos outros.'],
  ['Investigador Particular', 'investigacao', 'labia', 'Nada passa pela tua atenção. Ou quase nada.'],
  ['Ferreiro', 'combate', 'atletismo', 'Conheces o peso das coisas. E sabes como as partir.'],
  ['Pregador', 'aura', 'determinacao', 'As tuas palavras têm um peso que vai além da fé.'],
  ['Marinheiro', 'resistencia', 'atletismo', 'O mar ensina-te a resistir ao que o mundo te atira.'],
  ['Estudioso', 'estudos', 'investigacao', 'Leste mais livros do que a maioria das pessoas viu.'],
  ['Ator / Performer', 'labia', 'aura', 'Mentires é uma forma de arte que dominas.'],
  ['Criança de Rua', 'acrobacia', 'sigilo', 'Aprendeste a sobreviver antes de aprender qualquer outra coisa.'],
].map(([nome, apt, apt2, desc]) => ({ nome, apt, apt2, desc }));

/* 12 aptidões · cada uma é um dado (d4–d12) que serve de filtro */
const APTIDOES = [
  { id: 'combate', nome: 'Combate', attr: 'FOR', desc: 'Lutar corpo a corpo em duelos, batalhas ou autodefesa.' },
  { id: 'atletismo', nome: 'Atletismo', attr: 'FOR', desc: 'Correr, saltar, escalar, nadar e feitos físicos gerais.' },
  { id: 'reflexos', nome: 'Reflexos', attr: 'AGI', desc: 'Reagir a estímulos inesperados. Absorve Coordenação e Iniciativa.' },
  { id: 'acrobacia', nome: 'Acrobacia', attr: 'AGI', desc: 'Parkour, piruetas, equilíbrio.' },
  { id: 'sigilo', nome: 'Sigilo', attr: 'AGI', desc: 'Mover-se ou agir sem ser detetado.' },
  { id: 'resistencia', nome: 'Resistência', attr: 'DUR', desc: 'Suportar fadiga, dor, frio, calor, venenos e condições adversas.' },
  { id: 'medicina', nome: 'Medicina', attr: 'DUR', desc: 'Curar ferimentos e tratar doenças.' },
  { id: 'investigacao', nome: 'Investigação', attr: 'VON', desc: 'Pistas e evidências. Absorve Percepção e Intuição.' },
  { id: 'estudos', nome: 'Estudos', attr: 'VON', desc: 'Ciência, história e tecnologia. Absorve Estratégia.' },
  { id: 'labia', nome: 'Lábia', attr: 'VON', desc: 'Persuadir, enganar ou manipular. Absorve Artes.' },
  { id: 'aura', nome: 'Aura', attr: 'VON', desc: 'Presença que inspira respeito, medo ou admiração.' },
  { id: 'determinacao', nome: 'Determinação', attr: 'VON', desc: 'Resistir a manipulações mentais e ao terror.' },
];
const aptNome = (id) => { const a = APTIDOES.find(x => x.id === id); return a ? a.nome : '—'; };
/* filtro no Paralelo: naipes que passam (d4 = 1, d6/d8 = 2, d10/d12 = 3) · v = 1..5 */
const naipes = (v) => v <= 1 ? 1 : v <= 3 ? 2 : 3;

const DTS = [['Simples', 4], ['Razoável', 6], ['Desafiador', 8], ['Formidável', 10], ['Pesadelo', 12]];

const TIPOS_TRUQUE = [
  { id: 'Individual', texto: 'Funciona apenas em ti: modificações corporais, resistências, sentidos aumentados, autorregeneração.' },
  { id: 'Suporte', texto: 'Desenhado para ajudar outros: cura, proteção, amplificação, barreiras. Raramente ofensivo.' },
  { id: 'Ofensivo', texto: 'Construído para o combate: dano direto, condições penalizantes, interferência agressiva.' },
  { id: 'Especial', texto: 'Não segue as regras normais ou tem um comportamento único. Geralmente os mais raros.' },
  { id: 'Controle', texto: 'Muda as coisas ao redor: manipulação do ambiente, de objetos ou criaturas.' },
  { id: 'Invocação', texto: 'Chama algo para o mundo. Os invocados são Familiares, com Vida igual a metade da Vida máxima do Trapaceiro.' },
];
/* o Truque tem o seu próprio dado: base d6; 2 fraquezas = d8, 3 = d10, 4 ou mais = d12 */
const truqueStep = (n) => n >= 4 ? 4 : n === 3 ? 3 : n === 2 ? 2 : 1;

const CONDICOES_EX = ['Ter de tocar fisicamente o alvo', 'Estar a sangrar ativamente', 'Pronunciar uma frase ou palavra específica', 'Estar em contacto com uma superfície refletora', 'Ter os olhos fechados', 'Estar com o Karma em 3 ou mais', 'O alvo tem de estar a olhar para ti', 'Tem de haver pelo menos um aliado em campo', 'Tem de ser noite', 'Tens de estar sozinho'];
const FRAQUEZAS_EX = ['O Truque não funciona em espaços fechados', 'Cada uso causa dano físico ao utilizador (1d4 de Vida)', 'O Truque reverte os seus efeitos se o utilizador receber dano durante a ativação', 'O Truque tem um alvo específico que nunca pode afetar', 'Usar o Truque apaga brevemente a visão do utilizador', 'O Truque não funciona se o utilizador estiver com Karma acima de 3', 'O Truque tem recarga: não pode ser usado em turnos consecutivos', 'O utilizador não se pode mover durante a ativação', 'O efeito afeta aliados tanto quanto inimigos', 'O Truque tem um contador: após X usos por sessão, para de funcionar'];
const TRUQUES_EX = [
  { nome: 'Where the Wild Roses Grow', tipos: ['Controle', 'Invocação'], cond: 'Tocar numa superfície viva', desc: 'Plantas crescem e obedecem-te.', custo: 4, fraq: 'Só funciona onde há superfície viva.' },
  { nome: 'Iron Man', tipos: ['Controle', 'Ofensivo'], cond: 'Tocar o metal', desc: 'Mudas forma, densidade ou estado do metal (+1 Foco se complexo).', custo: 4, fraq: 'Só com metal existente.' },
  { nome: 'Returnal', tipos: ['Individual', 'Especial'], cond: 'Uma rodada parado no local', desc: 'Voltas ao local marcado.', custo: 4, fraq: 'Um ponto ativo de cada vez.' },
  { nome: 'Numb', tipos: ['Ofensivo', 'Suporte'], cond: 'Tocar o alvo', desc: 'Dor, paralisia leve ou alívio.', custo: 4, fraq: 'Proximidade física.' },
  { nome: 'Gravity', tipos: ['Suporte', 'Controle'], cond: 'Riscar uma seta', desc: 'Tudo tende a mover-se na direção marcada.', custo: 4, fraq: 'Perde efeito com resistência forte.' },
  { nome: 'Rust', tipos: ['Ofensivo', 'Controle'], cond: 'Tocar', desc: 'O que tocas deteriora.', custo: 4, fraq: 'Demora a escalar.' },
  { nome: 'Hide and Seek', tipos: ['Individual', 'Especial'], cond: 'Uma rodada imóvel', desc: 'Ninguém te percebe na área.', custo: 4, fraq: 'Atacar quebra o efeito.' },
  { nome: 'Hitman', tipos: ['Especial', 'Individual'], cond: 'Alvo sem olhar para ti', desc: 'Posicionas-te fora do campo dele.', custo: 4, fraq: 'Falha se o alvo estiver atento.' },
  { nome: 'Spiderwebs', tipos: ['Individual', 'Controle'], cond: 'Tocar com pele nua', desc: 'Aderes a qualquer superfície.', custo: 4, fraq: 'Deslocamento a metade.' },
  { nome: 'Deathloop', tipos: ['Especial'], cond: 'Alvo tem de te ouvir', desc: 'Forças uma ação a repetir.', custo: 3, fraq: 'Afeta também as tuas ações.' },
  { nome: 'Hades', tipos: ['Individual'], cond: 'Chegar a 0 de Vida', desc: 'Imortal, mas morres de formas brutais. Cada morte dá +1 Karma.', custo: 5, fraq: 'O próprio Truque.' },
  { nome: 'Eye in the Sky', tipos: ['Suporte', 'Invocação'], cond: 'Mostrar a palma da mão', desc: 'O olho prende a atenção de quem o olha.', custo: 4, fraq: 'Só funciona se o alvo olhar.' },
];

/* Equipamento · preços em centavos (1C = 100c) */
const MELEE = [
  { tam: 'Pequena', dado: '1d4', peso: 1, preco: 500 },
  { tam: 'Média', dado: '1d6', peso: 3, preco: 1000 },
  { tam: 'Grande', dado: '1d8', peso: 5, preco: 2000 },
  { tam: 'Colossal', dado: '1d10', peso: 7, preco: 4000 },
  { tam: 'Descomunal', dado: '1d12', peso: 9, preco: 8000 },
];
const TECNICAS = ['Florete', 'Katana', 'Lança', 'Adaga', 'Foice', 'Chicote'];
const BRUTAIS = ['Machado', 'Martelo', 'Clava', 'Cutelo', 'Espada Longa'];
/* Pequena e Média: técnicas (AGI) · Colossal e Descomunal: brutais (FOR) · Grande: híbrida (FOR ou AGI) */
const classeMelee = (tam) => tam === 'Pequena' || tam === 'Média' ? 'tecnica' : tam === 'Grande' ? 'hibrida' : 'brutal';
const RANGED = [
  { tam: 'Pequena', dado: '1d4', peso: 1, preco: 1500 },
  { tam: 'Média', dado: '1d6', peso: 3, preco: 3000 },
  { tam: 'Grande', dado: '1d8', peso: 5, preco: 6000 },
  { tam: 'Colossal', dado: '1d10', peso: 7, preco: 12000 },
];
const PROTECOES = [
  { id: 'leve', nome: 'Leve', red: '1', def: 1, peso: 1, lento: false, preco: 800 },
  { id: 'media', nome: 'Média', red: '1d4', def: 1, peso: 3, lento: false, preco: 2000 },
  { id: 'pesada', nome: 'Pesada', red: '1d6', def: 1, peso: 7, lento: true, preco: 4500 },
  { id: 'pesadissima', nome: 'Pesadíssima', red: '1d8', def: 0, peso: 9, lento: true, preco: 9000 },
];
const ITENS_CAT = [
  { nome: 'Kit médico', c: 500 }, { nome: 'Lanterna a óleo', c: 100 }, { nome: 'Corda (10 m)', c: 50 },
  { nome: 'Tabaco, vela, fósforos', c: 10 }, { nome: 'Noite numa estalagem simples', c: 30 }, { nome: 'Refeição numa taberna', c: 20 },
];
const fmtC = (c) => Math.floor(c / 100) + 'C' + (c % 100 ? ' ' + (c % 100) + 'c' : '');

const KARMA = [
  ['1', 'Desastres Críticos adicionam Karma.'],
  ['2', 'Se tiveres um Desastre ao usar o Truque, ele fica desativado até ao fim da cena.'],
  ['3', 'As DT de salvamento em Morrendo sobem 2.'],
  ['4', 'Ameaças podem fazer um ataque adicional por cena contra ti.'],
  ['5', 'O filtro da aptidão custa 1 de Foco por rodada.'],
  ['6', 'Todos os dados (atributos, aptidões e Truque) descem um degrau.'],
];

const STEPS = [
  ['raca', 'A Raça', 'I'], ['ante', 'Antecedente', 'II'], ['attr', 'Atributos', 'III'], ['apt', 'Aptidões', 'IV'],
  ['truque', 'O Truque', 'V'], ['equip', 'Equipamento', 'VI'], ['calc', 'Cálculos', 'VII'], ['nome', 'Nome e História', 'VIII'], ['ficha', 'A Ficha', '✦'],
];

const REGRAS = {
  raca: ['Etapa I · A Raça', 'Escolhe entre Humano, Nosferatus e Android. Cada uma tem características únicas. O Android Puro (Sintético) não pode ter Truques nem Reflexo.'],
  ante: ['Etapa II · Antecedente / Hobby', 'O que eras antes de tudo isto? Dá uma <b>aptidão principal em d8</b> e uma <b>ligada ao passado em d4</b> (o Mestre pode mudar ambas). É completamente livre: inventa o que quiseres. O Mestre usa-o para criar encontros e complicações.'],
  attr: ['Etapa III · Atributos', 'Quatro atributos, cada um um dado. Todos começam em d4 e cada ponto sobe um degrau. Nível 1: 3 pontos; níveis 3, 5, 7, 9 e 11: +1. Dado máximo: d8 (níveis 1–6), d10 (7–9), d12 (10–12).'],
  apt: ['Etapa IV · Aptidões', 'Cada aptidão é um dado que serve de filtro. Na criação: 1 aptidão em d8 (do Antecedente) e 4 em d4 (uma ligada ao passado, 3 à escolha). Nos níveis 2, 4, 6, 8, 10 e 12 sobes um degrau numa aptidão ou ganhas uma nova em d4.'],
  truque: ['Etapa V · O Truque', 'Molde: Nome, Tipo, Gatilho, Efeito, Custo, Fraqueza. Dois tipos custam +1 Foco. O Truque tem o seu próprio dado (d6) que filtra com 4+; o resultado vem da Vontade. 2 fraquezas = d8, 3 = d10, 4+ = d12. Cada Reflexo tem uma versão invertida do Truque (inverte o Efeito e a Fraqueza).'],
  equip: ['Etapa VI · Equipamento', 'Tudo tem peso. Não carregues mais do que a tua Carga. Proteções pesadas e pesadíssimas reduzem o deslocamento em 2 m. Armas à distância usam sempre Agilidade; disparar sem mirar faz o dado de atributo descer um degrau. Começas com cerca de 50C.'],
  calc: ['Etapa VII · Os Cálculos', 'Por cada nível acima do 1: Vida +3 + Dureza, Foco +1 + Vontade. No Paralelo, a Vida é duplicada e convertida em Sanidade (PS), agora com fórmula própria.'],
  nome: ['Etapa VIII · Nome, História e Personalidade', 'Uma história simples e bem construída vale mais do que uma épica mal amarrada. Pensa nos defeitos tanto quanto nas qualidades.'],
  ficha: ['A Ficha', 'Marca Vida, Foco, Sanidade e Karma durante o jogo. Teste: rola o dado de atributo (o teu resultado), rola o dado de aptidão (4+ passa o filtro) e compara o resultado do atributo com a DT.'],
};

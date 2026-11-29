# Tabuleiro v7 — campo de batalha do mapa, encontros, recompensas, durações, visão e cenas por local

Este pacote **substitui** o da v6 (inclui tudo da v6: ações do token, rolagens, multiclasse).

## 1. ⚔ Lutar aqui — o mapa vira campo de batalha
- **Visão Local:** botão **⚔ Lutar aqui** na barra inferior. Leva o terreno e a vila exatos (casas, ruas, praça, muralha) para o tabuleiro de 30×20 casas (5 pés) e sai da Visão Local.
- **Ficha da cidade:** botão **⚔ Tabuleiro deste local**. Se já houver cena guardada, abre-a; senão gera uma.
- **Como é gerado:** bioma e cor do mapa; água funda/rasa; árvores (meia cobertura, terreno difícil), mato, rochas, ladeiras; edifícios = paredes; caminhos e praça; muralhas e fortaleza. A luz vem da hora do dia (dia/manhã = iluminado, entardecer = penumbra, noite = escuridão).
- Paredes bloqueiam o movimento (arrasto e setas); terreno difícil custa o dobro.

## 2. Encontros ligados ao mapa
- Painel **Cena e encontros → Encontro**: ambiente (vem do bioma: planície, floresta, colinas, montanha, pântano, deserto, ártico, costeiro, urbano…), dificuldade (Fácil a Mortal) e o grupo (níveis das fichas no tabuleiro).
- **Sortear** respeita o orçamento de XP do DMG (limiares por nível, multiplicador por número de criaturas, ajuste para grupos pequenos/grandes). **Adicionar ao tabuleiro** coloca as criaturas do lado oposto, fora de paredes.
- **Viagem:** "Rolar chance de encontro" (1d20 por turno de 4 h, ≥ 18) e, nas **Jornadas**, o botão **⚔ Sortear encontros do caminho** sorteia por dia ao longo da rota, com o ambiente de cada ponto, e abre o tabuleiro naquele local.

## 5. Fim do combate, XP, saque e descansos
- **Encerrar combate:** soma o XP dos derrotados (ficha do monstro ou tabela ND→XP), divide pelo grupo e rola o saque: moedas pelas tabelas de tesouro individual do DMG por ND e itens mágicos reais do compêndio (raridade por ND).
- **Entregar XP e saque às fichas:** XP vai para o nível da ficha, moedas e itens entram na ficha (itens como "extras" no equipamento). **Remover derrotados** limpa o tabuleiro.
- **Descanso curto** (gasta dados de vida por personagem, recupera recursos de descanso curto e pacto) e **longo** (usa a lógica da ficha; limpa condições, efeitos e concentração dos tokens).

## 4. Durações
- Condições e efeitos têm **rodadas**: ao aplicar pelo menu Efeitos (campo *Duração*) ou ao lançar magias (a duração da magia é lida; 1 minuto = 10 rodadas).
- Contam a partir do **início do turno de quem os criou**. Magias que dizem "repita a salvaguarda ao fim de cada turno" rolam a salvaguarda sozinhas no **fim do turno** do alvo e terminam o efeito.
- Perder a concentração remove os efeitos dela. A iniciativa mostra emblemas: ◎ concentração, condições e efeitos com rodadas restantes (⟳ = repete salvaguarda).

## 3. Visão, luz e cobertura
- **Cobertura (algoritmo do DMG, cantos a cantos):** meia (+2 CA e salvaguarda de Des), três-quartos (+5), total (não pode ser alvo; o ataque é cancelado sem gastar nada). Árvores, rochas, cercas e criaturas dão meia; paredes dão o resto. Aparece no registo: *vs CA 16 (+2 meia cobertura)*.
- **Luz:** iluminado / penumbra / escuridão por cena; fontes (Tocha 20/40, Lanterna 30/60, Magia Luz, Vela) por token.
- **Visão:** escuridão exige visão no escuro (lida de fichas e monstros); atacar alvo não visto = desvantagem; atacante não visto = vantagem; invisível só é visto com visão verdadeira.
- **Névoa de guerra:** Desligada / Mestre (esmaecida) / Jogadores (esconde os monstros fora de visão); memória do que já foi explorado.

## 7. Cenas por local
- **Guardar cena** grava terreno, tokens, iniciativa, luz, névoa e área explorada, com chave por cidade (ou por ponto do mapa). Reabre ao voltar ao mesmo local; guarda sozinha ao mudar luz/névoa. Lista com Abrir/Excluir.

## Edições mínimas nos teus ficheiros (para reaplicar se editares depois)
- `street.js`: no objeto devolvido, antes de `debug:`, acrescentar `scene:()=>({active:S.active,x:S.x,y:S.y,cx:S.cx,cy:S.cy,city:S.curCity,lay:S.lay,climate:S.climate||S.profile?.climate||null,lamps:[]}),`
- `journeys.js`: antes de `calculate();render();return {refresh(){…`, acrescentar `window.__journeyRoute=()=>({route:lastRoute,sim:lastSimulation});`
- `app.js`: imports de `local-battle.js` e `battle-link.js`; depois de `window.__street=street;` criar `createLocalBattle(...)` e `initBattleLink(...)`; botão `cityBattleJump` na ficha da cidade; versões `?v=` dos módulos alterados.

## Limites conhecidos
- Lâmpadas da vila não acendem luz na cena (a Visão Local não as expõe); use *Fonte de luz* nos tokens.
- Cobertura de salvaguarda de Des usa o token de origem, não o centro do modelo de área.
- Duração só é lida de magias de salvaguarda ou da tabela de efeitos; as demais mostram a descrição.
- Saque: itens são repartidos em rodízio; entram na ficha com peso 0.
- Reações, ataques de oportunidade e Resistência Lendária continuam manuais.

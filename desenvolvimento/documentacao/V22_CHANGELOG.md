# Silvengard Atlas — v22: Fortaleza de Castamor e monumentos de Elucitor

**16 de novembro de 2026 · Atualização REAL do código 3D, sobre a v21**

## Escopo implementado

### Castamor (ID 1240)

- A altura original da colina foi aumentada para um maciço de **226 m** (além do relevo local), com encostas rochosas irregulares, platô no cume e base ampla para o povoado.
- O antigo castelo quadrangular de `buildCastamorV12` deixou de ser usado em Castamor v22 e foi substituído por `buildCastamorCitadelV22`, em `monuments-v22.js`.
- A nova fortaleza reúne muralhas concêntricas, portão, torres altas, donjon central, alas, telhados, bandeiras, terraços rochosos, seteiras, contrafortes e plataformas. O gerador registrou **33 torres** e **89 segmentos de parapeito** em seu teste de cena.
- A antiga rampa foi substituída por uma estrada contínua de 2,65 voltas, **~4,52 km** em escala local, com cortes no relevo/aterros e parapeitos. A inclinação máxima medida no eixo da estrada foi **~5%** no teste automatizado.
- Ruas em anéis e radiais distribuem a vila **ao pé do penhasco**. A máscara de exclusão impede novas casas no cume e na escarpa, preservando acessos ao forte.
- Mantidas identidade imperial e cidade ID 1240, sem criação de reino nem ajuste de mapa político.

### Elucitor (ID 7)

- O novo `buildElucitorPalaceV22` substituiu o palácio procedural antigo nesta cidade. O complexo inclui três pátios, muralhas, portão aberto, alas nobres, salões, colunatas, torres, jardim e uma alta torre imperial; a cidadela continua na extremidade mais afastada do porto.
- `buildMatillaCathedralV22` substituiu a antiga catedral essencialmente cilíndrica por um grande edifício com nave, transepto, abóbada, contrafortes, fachada, rosácea, duas torres frontais, torre central circular, anexos e escadarias monumentais. A catedral **permanece em Elucitor**, como determina a crônica.
- O terreno local agora recebe quatro zonas altas diferenciadas: **palaciana 135 m**, **religiosa 83 m**, **Cidade Alta 59 m** e **nobre 30 m**, mais cristas intermediárias. Plataformas recebem grandes áreas planas para não enterrar os monumentos.
- Dois corredores monumentais em zigue-zague ligam a cidade baixa ao palácio e à catedral; o relevo é suavizado nesses corredores. As inclinações máximas medidas nos eixos foram **~4,2% e ~3,8%**, respectivamente.
- Criado **um canal de maré local com 28 m de largura**, integrado ao oceano e com **seis pontes de pedra** no teste do gerador. Não foi inserido um novo rio no mapa-múndi: trata-se de detalhamento urbano local.
- Elucitor **continua uma ilha integralmente cercada pelo mar**, com porto, vias, bairros e navegação em primeira pessoa; `world.json` não foi alterado.

### Engenharia, organização e compatibilidade

- `urban-v22-core.js`: zoneamento das duas cidades, novas avenidas, perfil de terreno, água urbana e nivelamento das rampas indexado espacialmente (sem comparação global O(n²)).
- `monuments-v22.js`: geometrias procedurais 3D compostas com o `Mesher` existente e materiais/meshes já suportados pelo aplicativo.
- `town.js` escolhe o pipeline monumental v22 só nos IDs 7 e 1240; para as outras cidades, mantém o gerador anterior. O pipeline v21 de lotes e casas continua em uso.
- `urban-v7-art.js` constrói pontes de pedra em Elucitor e mantém pontes de madeira/palafitas exclusivamente onde necessário em Crild.
- `local-field.js` integra água, relevo e rampas caminháveis. `urban-v7-core.js` respeita os limites configurados das novas plataformas.
- `app.js`, `index.html`, `street.js`, `town.js` e imports associados usam parâmetros de versão atualizados, para que o navegador não reutilize JavaScript v21 em cache.
- Toda a execução de cidade continua **sob demanda**, apenas após o comando **Ver no local / Explorar cidade**. Nenhum modelo de cidade é carregado ao abrir a ficha.
- **Velaffeld (1), Asgorath (3), Dagorah, Crild e outras localidades não foram reurbanizadas novamente** nesta versão.

## Limites conhecidos

- Os castelos e a catedral são **novas geometrias procedurais reais**, não modelos GLB externos ou reproduções exatas da ilustração de referência. A interpretação busca o porte e a silhueta monumental dentro do estilo low-poly do Atlas.
- Os modelos externos Kenney e Quaternius seguem pendentes; não foi acrescida licença de terceiros nesta versão. São mantidos os GLBs e licenças efetivamente incluídos na v21.
- Não foi possível abrir uma sessão WebGL em Chromium nem executar o `.exe` em Windows no ambiente de entrega. Testes visuais de proporção, rota em primeira pessoa e FPS devem ser repetidos no computador do usuário antes de considerar a v22 aprovada.

## Arquivos efetivamente alterados ou incluídos

- `app/dist/monuments-v22.js` — novo
- `app/dist/urban-v22-core.js` — novo
- `app/dist/town.js`, `street.js`, `local-field.js`, `urban-v7-art.js`, `urban-v7-core.js`, `urban-v21-core.js`, `imperial-v12-core.js`, `app.js`, `index.html` — modificados
- `desenvolvimento/testes/v22-cities-smoke.mjs`, `v22-monumentos.test.mjs`, `v22-metrics.mjs`, `three-vendor-loader.mjs` — novos, testes do próprio código distribuído
- `desenvolvimento/documentacao/V22_TESTES.md` — novo relatório de validação

**Não alterados:** `app/dist/world.json`, `app/dist/city-blueprints.json`, o arquivo das crônicas, arquivos de jogo/campanha e o executável Windows original.

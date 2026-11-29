# Silvengard Atlas v24 — Relatório de validação técnica

Data: 16/11/2026. A execução usou os módulos de código reais extraídos do ZIP fornecido, com Three.js local para construção geométrica **sem WebGL**.

## Resultados obtidos

- Checagem de sintaxe JS: **94 arquivos** (Node `--check`).
- JSON: **193 arquivos** analisados com parser.
- `world.json`, `city-blueprints.json` e `history-archive.json`: preservados byte a byte.
- Teste da lógica de terreno: o mar circunda a ilha em 12 direções; **zero células submersas no interior seco** da grade de amostragem; o canal/bacia v22 é desativado.
- Montagem completa de Elucitor: **1582 edifícios culturais** planejados, dos quais **1249 residências**, incluindo comércio, serviços e hospedagem. Os totais são uma execução determinística de simulação e podem variar com o contexto da cena real.
- Porto: **32 trechos de cais**, **8 píeres**, **33 lotes/edifícios complementares no setor da frente marítima**.
- Muralhas: **175 trechos do recinto externo**, **67 do recinto palaciano**, **44 trechos da Cidade Alta**, **22 contrafortes de contenção**.
- Proporção dos monumentos, na geometria base: torre principal do Palácio ~**120 unidades locais** vs altura máxima da Catedral ~**70.6 unidades locais**; a cota do terreno palaciano é superior à da catedral.
- A montagem das malhas e dos grupos procedurais concluiu sem lançar exceção (Node). A referência dos grupos do porto e da cidade existe.

## Testes não realizados

- Abertura e verificação visual do executável Windows (`Silvengard-Atlas.exe`).
- FPS, draw calls reais em GPU, sombras e qualidade dos materiais na câmera.
- Sessão de caminhada completa com controles físicos nas escadas e portões.
- Capturas de comparação real da v23/v24 no aplicativo (o ambiente de navegador bloqueou navegação/GL local).

**Importante:** os números não são uma alegação de certificação visual ou de desempenho no Windows. As duas distribuições, hotfix e upgrade, precisam ser verificadas no computador do usuário.

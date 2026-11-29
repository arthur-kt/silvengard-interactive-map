# Silvengard Atlas — v23 · Testes e limitações
Data: 16/11/2026

## Testes executados
| Verificação | Resultado |
|---|---|
| `node --check` em todos os `.js` da pasta `app/dist` | 92 arquivos OK |
| Leitura de `.json` sob `app/dist` | 193 arquivos OK |
| `node --test desenvolvimento/testes/v23-cidades.test.mjs` | 4/4 aprovados |
| `v22-monumentos.test.mjs` | 4/4 aprovados — base histórica sem ativar v23 |
| `local-field.test.mjs` | 6/6 aprovados |
| `city-blueprints.test.mjs` | 8/8 aprovados |
| `v7-urbanismo.test.mjs` | 5/5 aprovados |
| `imperial-v12.test.mjs` | 9/9 aprovados |
| `city-lifecycle.test.mjs` | 6/6 aprovados |
| SHA-256 de `world.json`, `city-blueprints.json`, `history-archive.json` comparado à v22 | Idênticos |
| Smoke test v23, usando a máscara real de ruas da aplicação | 1.058 edifícios Elucitor; 569 Castamor |
| Geometria local de Castamor | Topo ≈217m; ascensão ≈2,9km; grade máx ≈7,26% |
| Elucitor: canal/lago artificial removido | Sim |
| Elucitor: contenções e jardim | 128 trechos de muro, 15 torres e 87 elementos do vinhedo no teste |
| Regeneração das cidades 1 e 3 | Nenhuma configuração v23 aplicada |

## O que não foi comprovado
- A tentativa de abrir a aplicação no Chromium automatizado foi impedida por `ERR_BLOCKED_BY_ADMINISTRATOR`. Logo, não existem capturas 3D reais certificadas desta versão.
- O binário Windows preservado não foi iniciado neste sistema. O FPS, as colisões em primeira pessoa e a estética final da câmera dependem de teste no computador do usuário.
- A suíte completa de 45 arquivos de teste foi interrompida ao ultrapassar o limite da ferramenta. Essa tentativa não é uma aprovação da suíte inteira.
- Nenhum GLB de terceiros foi adicionado; os modelos GLB da v21 continuam no pacote.

## Recomendação de aceite visual no Windows
1. Abra Elucitor com `Ver no local`, voo e vista aérea: verifique que as casas ocupam blocos contínuos, sem lago interior, e que palácio/catedral continuam intactos.
2. Abra Castamor: confira o rochedo irregular, forte na crista, muralha da cidade baixa e casario ao pé, sem escadas em paredes impossíveis.
3. Caminhe da praça ao palácio e suba a estrada de Castamor, verificando que os degraus e a estrada não ficam suspensos.
4. Entre e saia das cidades 10 vezes, avalie FPS, memória e ausência de travamento; compare com as capturas da v22.

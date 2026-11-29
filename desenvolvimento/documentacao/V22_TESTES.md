# Silvengard Atlas — v22: relatório dos testes realizados

**Data:** 16/11/2026. **Ambiente:** Linux, Node 22.16, Python 3.13. Não é uma certificação de Windows ou de desempenho WebGL.

## Execução real

- `node --check` em **91 arquivos JavaScript** de `app/dist`: **91 passaram**.
- Parser JSON em **193 arquivos JSON** de `app/dist`: **193 passaram**.
- `node --test` com loader de Three.js local (`desenvolvimento/testes/three-vendor-loader.mjs`) em `v22-monumentos`, `v7-urbanismo`, `imperial-v12`, `local-field` e `city-blueprints`: **32 testes aprovados, 0 falhas**.
- Simulação das cidades usando dados reais de `world.json`, `city-blueprints.json`, geometria real `Mesher`, campo físico local e planejamento v21+v22, sem navegador: **Elucitor (7), Castamor (1240), Velaffeld (1), Asgorath (3) geradas**.

## Métricas da simulação

| Métrica | Elucitor | Castamor |
|---|---:|---:|
| Altura do complexo (unidades de cena) | palácio 106 / catedral 98 | fortaleza 92 |
| Altura adicional da plataforma/maciço | palácio 135 m / catedral 83 m | maciço 226 m |
| Caminho de acesso principal | 2.839 m / 1.291 m | 4.521 m |
| Declividade máxima medida no eixo do acesso | ~4,1% / ~3,7% | ~5,0% |
| Torres | catedral 7 + torres do paço | fortaleza 33 |
| Pontes de pedra sobre canal local | 6 | 0 (não é cidade portuária local) |
| Slots de edifícios/casas no teste | 1.160 | 741 |

Estas contagens são de **geração determinística com os dados reais**, mas não devem ser interpretadas como quantidade confirmada no executável Windows nem FPS.

## Compatibilidade comprovada pelos testes

- `world.json` SHA-256 = `1b1ec2f213ca4413678d946a5ffd379205fdde5ff0591ebeae9969cf0cf6b735` (mesmo hash da v21).
- `city-blueprints.json` SHA-256 = `34d8b29a7708f0a9ddbc23cf053500f84c7e9b0ebda8e8bb9ee69a6ba6b9bffe` (mesmo hash da v21).
- Em Elucitor, os modos vista geral e distrito ampliado passaram no smoke test v22. A Catedral de Mátilla e o palácio são gerados em posições distintas e terrenos altos. O campo de Elucitor continua aquático nos quatro sentidos, fora da ilha.
- O canal local tem profundidade real e pontes com piso acessível; Crild conserva suas pontes e palafitas e as cenas de Asgorath e Velaffeld mantêm os palácios v21.
- O novo teste verifica ausência de lotes residenciais dentro das áreas de exclusão de Castamor, palácio e catedral; valida inclinação máxima das vias de acesso.
- O `app.js` mantém importação dinâmica de `street.js` apenas na ação de explorar; não houve adição de carregamento pesado no mapa político ou nas fichas.

## Limitações / validação recomendada em Windows

Uma tentativa de abrir um render do projeto real no Chromium headless deste contêiner falhou na inicialização de EGL/ANGLE/WebGL (ambiente sem display gráfico compatível). **Não foram obtidas capturas reais nem medições de FPS.** O executável original `.exe` também não pôde ser executado neste Linux.

Após instalar sobre uma v21 funcional, validar manualmente em Windows:

1. Abrir mapa, clicar em cidades e fichas, conferindo que os recursos 3D não são carregados precocemente.
2. Entrar em Castamor, verificar a grande rocha, fortaleza no cume, vila abaixo, estrada contínua e portão sem obstrução; subir a pé.
3. Entrar em Elucitor, conferir ilha cercada de mar, palácio em extremo elevado, grande Catedral de Mátilla, bairros com diferentes alturas, canal e pontes; caminhar até os monumentos.
4. Inspecionar níveis de detalhe, sombras, FPS, visibilidade de paredes/telhados, escala de portas e colisões; testar com 10 entradas/saídas.
5. Entrar em Velaffeld, Asgorath, Dagorah e Crild para verificar regressões visuais.

**Resultado:** testes automatizados de integridade e geração aprovados. **Aceite visual e Windows pendentes.**

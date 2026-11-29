# Silvengard Atlas — v23 · Reorganização urbana de Castamor e Elucitor
Data: 16/11/2026 · Base: pacote funcional v22 enviado nesta conversa.

## Implementado (código real do aplicativo)
### Castamor (ID 1240)
- Escarpa rochosa `escarpment-v23` deslocada para noroeste do núcleo urbano.
- Dimensões locais da elevação reduzidas de uma colina circular com raio de 440 m para rochedo irregular com raio de referência de 295 m; crista e paredões mais abruptos.
- Cidadela v22 preservada, reposicionada em cima do rochedo real; removidas as plataformas circulares exteriores, que davam o aspecto de bolo.
- Rua de acesso com 441 vértices, aproximadamente 2,9 km, recalibrada sobre o relevo; mantém a subida caminhável.
- Cidade baixa compacta em quarteirões, com muralha externa poligonal e portões, e sem casas na área protegida da escarpa.
- Casas maiores e predominantemente de dois ou três pavimentos, incluindo oficinas, tavernas, hospedarias, lojas e edifícios militares.
- Reduzida a cobertura de neve sobre a elevação para revelar o maciço rochoso.

### Elucitor (ID 7)
- Palácio Imperial e Catedral de Mátilla v22 preservados (os dois monumentos aprovados pelo usuário).
- Cidade baixa reurbanizada: rede hierárquica de vias locais de quarteirão, ocupação mais próxima e prédios maiores.
- Reduzidos os morros exagerados. Terraços locais do palácio, cidade alta, bairro nobre e catedral passam a ter alturas de 73/37/19/40 m, em lugar de colinas artificiais de até 135 m.
- Muralhas de contenção com torres delimitam os conjuntos palaciano e catedralício, preservando portões e acessos processionais.
- Implantado pequeno vinhedo ornamental na área nobre, com proteção de seus lotes.
- Removido o canal e a bacia/lago artificial v22 do interior. A ilha e o mar circundante foram preservados.
- Mantidas rampas de acesso ao palácio e à catedral.

### Código / continuidade
- Nova lógica local em `app/dist/urban-v23-core.js`; modificados `imperial-v12-core.js`, `urban-v22-core.js`, `monuments-v22.js`, `town.js`, `urban-v21-fabric.js`, `city-architecture-v21.js`, `street.js`, `local-field.js`, `urban-v21-core.js`, `app.js` e `index.html`.
- Reutilizados os modelos culturais v20/v21 e as árvores GLB v21. Não foram incluídos novos packs externos.
- A v23 mantém o carregamento dos modelos apenas quando o usuário escolhe `Ver no local`. O mapa não carrega os módulos urbanos pesados antecipadamente.
- Outros dois pilotos, Velaffeld e Asgorath, permanecem sob o comportamento anterior.
- `world.json`, `city-blueprints.json` e `history-archive.json` byte a byte iguais à base v22.

## Verificação / limites
- 92 arquivos JS aprovados em `node --check`, 193 arquivos JSON parseados.
- Suite específica v23: 4/4 testes passando, incluindo escalas, posição da fortaleza, densidade, acessos, contenções, água e regressões.
- Testes v22, geografia local, urbanismo v7, planta urbana, cidades e ciclo de vida rodaram sem falhas no subconjunto executado.
- Teste de geração utilizando `makePathField` real: Castamor 569 lotes com modelos culturais; Elucitor 1.058 lotes. São números da simulação, não da GPU no Windows.
- Subida de Castamor simulada: inclinação máxima aproximada 7,26%.
- Sem captura real da cena 3D nem testes de FPS no executável Windows. Tentativa de browser automatizado bloqueada por política do ambiente. Validar visualmente no PC do usuário.
- A suíte completa foi interrompida pelo limite operacional de execução; não é correto afirmar que toda ela passou.

## Instalação
Hotfix sobre a pasta equivalente à v22, com backup; ou instalação separada a partir do upgrade completo v23. O ZIP completo não inclui arquivos pessoais externos e não substitui backups.

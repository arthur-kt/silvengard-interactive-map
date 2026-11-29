# SILVENGARD ATLAS — v25 · MODELOS 3D EXTERNOS CC0

**Data:** 17/11/2026 · **base:** Upgrade v24 de Elucitor.

## Implementado no código

- Integrado carregador de modelos 3D externos `.glb`, `.gltf` e `.obj` em `city-gltf-v25.js` e `city-obj-v25.js`, com uso de materiais PBR simples, cores, texturas quando disponíveis e normalização de pivô/escala para InstancedMesh.
- Acrescentado manifesto local `assets/external/manifest-v25.json` e dispatcher `city-external-v25.js`, chamado APENAS depois de `Ver no local` no Atlas; sem CDN em tempo de execução, sem pré-carregamento ao selecionar marcador.
- Substituição de residências (e edifícios compatíveis) por peças EXTERNAS completas quando instaladas nos quatro pilotos: Elucitor (7), Castamor (1240), Velaffeld (1) e Asgorath (3). O fallback v21 preserva o jogo quando os pacotes ainda não foram instalados ou um arquivo falha.
- Árvores externas Quaternius utilizadas nas quatro cidades piloto, organizadas por bioma e InstancedMesh, substituindo árvores v21 quando o kit está disponível.
- Instalador Windows `INSTALAR-MODELOS-3D-EXTERNOS-V25.cmd` + `.ps1`: busca pacotes de origem, valida caminhos de ZIP, extrai na instalação, inventaria modelos 3D utilizáveis, registra origem/licença e hash SHA-256 do ZIP no manifesto. Após instalação o jogo funciona offline.
- Integração de Quaternius Medieval Village Pack 2020 (edifícios completos OBJ), Quaternius Stylized Nature MegaKit Standard (árvores GLB/glTF), Kenney Fantasy Town e Castle (peças culturais); as peças modulares de Kenney são catalogadas separadamente, não usadas como se uma parede isolada fosse uma casa completa.
- `app.js` e `index.html` usam cache-busting v25 para carregar o novo motor.

## Limitações transparentes

- **O ambiente desta execução NÃO baixou os arquivos de terceiros.** Por isso, os ZIPs v25 contêm o carregador e o instalador, mas os modelos externos ficam ausentes até a primeira execução do instalador no computador do usuário. Não afirmar que os arquivos originais foram embutidos.
- Os testes realizados verificaram modelos GLB já disponíveis no projeto e um OBJ/MTL sintético. Os modelos exatos dos fornecedores e sua aparência dentro do Windows **não puderam ser testados aqui**.
- O Kenney Castle Kit e Fantasy Town Kit são **modulares**. São inventariados, mas o renderizador de monumentos procedurais existente não foi substituído por conjuntos de fortificações pré-montadas nesta revisão.
- Nem todas as 152 cidades usam o novo pipeline. O piloto abrange quatro cidades, com fallback explícito.
- Outras pendências: otimizar LOD/occlusion para modelos maiores, testes reais de FPS e avaliação visual de escala/estilo.

## Inalterado

`world.json`, `city-blueprints.json`, cronologia 1277 AQD, IDs, limites políticos, instalador/executável Windows, modo RPG/economia/editor e método de carregamento sob demanda.

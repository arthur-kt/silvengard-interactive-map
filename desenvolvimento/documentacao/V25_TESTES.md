# V25 — RELATÓRIO DE TESTES

17/11/2026. Base: v24. **Testes automatizados realizados em Linux/Node; o .exe Windows não foi executado.**

- `node --check` para arquivos .js: **PASSOU — 97 arquivos JS**.
- Parsing JSON para arquivos .json: **PASSOU — 194 arquivos JSON**.
- Teste GLB glTF 2.0: leitura de um GLB **já disponível no projeto**, metadados, manifesto local e instanciamento sobre 42 lotes: **PASSOU**. Árvores: duas instâncias: **PASSOU**.
- Teste OBJ/MTL sintético com faces trianguladas, duas cores de materiais, translação de pivô e substituição com 128 instâncias: **PASSOU**.
- Validação de direitos de caminho: validação estática do limite `assets/external/` presente, sem requests de CDNs pelo motor local.
- Verificação de dados originais: `world.json` e `city-blueprints.json` preservados no ZIP v24 como base de desenvolvimento.
- Pacotes ZIP finais: teste CRC/ZipFile (registrar somente após execução real).

### Não testado

- Download real dos quatro arquivos externos (ambiente sem rede); a rotina Windows deve ser validada com conexão em uma máquina Windows.
- Parsing de uma amostra REAL dos fornecedores; o teste GLB usou um modelo anterior de Silvengard e OBJ/MTL foi gerado para validação.
- Teste visual, FPS/draw calls reais, qualidade dos materiais em tempo real, caminhabilidade após instalação dos assets externos e execução do Silvengard-Atlas.exe em Windows.
- Renderização de peças individuais Kenney como fortes inteiros; apenas há inventário de modelos modulares.

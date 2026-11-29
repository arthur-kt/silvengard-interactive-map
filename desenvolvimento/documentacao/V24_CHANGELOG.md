# Silvengard Atlas — Atualização urbana v24: Elucitor (ID 7)

Data: 16/11/2026. **Base:** ZIP `silvengard-interactive-map.zip` enviado pelo usuário, contendo revisões urbanas v23 e funcionalidades posteriores do aplicativo (v44). As alterações são **executáveis no gerador de cenas 3D**, não imagens estáticas.

## Alterações implementadas

1. **Geografia local da ilha:** a ilha permanece cercada de mar; a representação local foi compactada para aproximadamente 810 × 792 m de raios, com enseada portuária próxima dos bairros. Nenhuma alteração do mapa-múndi, das fronteiras, dos IDs ou da população.
2. **Cidade contínua:** nova malha determinística de ruas com quarteirões e critérios de ocupação por bairro, sem o padrão de casas isoladas por uma extensão rural desproporcional. Os bairros comerciais e a Cidade Baixa ficam contíguos à frente marítima. Os bairros nobres continuam mais abertos.
3. **Porto grande:** frente marítima contínua em pedra, píeres, barcos, guindastes e lotes de alfândega/armazéns/comércio/hospedagem distribuídos atrás do cais.
4. **Relevo arquitetônico:** removidos os antigos morros circulares v22/v23 e o canal/bacia artificial; criados patamares orientados com elevação mais moderada (palácio 43 m adicionais, cidade alta 17 m, catedral 9 m), com paredes de contenção e acessos graduados.
5. **Paço Imperial e Catedral de Mátilla:** preservados os modelos v22 que agradaram, mas a escala do palácio foi aumentada para 113%, a da catedral reduzida para 72%, e o templo foi afastado para possuir praça e bairro religioso próprios.
6. **Muralhas e cidade alta:** substituída a antiga muralha circular genérica por muralha urbana poligonal, recinto palaciano e contenções da Cidade Alta. Trechos têm colisores e interrupções de acesso; a planta urbana foi atualizada para representar essas divisões.
7. **Solo sem pedras decorativas avulsas:** o espalhamento procedural de pedras na cena de Elucitor foi desativado; outras cidades não são afetadas.
8. **Carregamento sob demanda:** todos os novos módulos continuam sendo importados somente pelo modo local, ativado após a ação **Ver no local**. Os dados políticos e as histórias permanecem intactos.

## Arquivos-chave

- `app/dist/urban-v24-core.js`: terreno, quarteirões, bairros e regras de ocupação.
- `app/dist/monuments-v24.js`: nova muralha, pátios e contenções da Cidade Alta.
- `app/dist/town.js`: integração do porto, malha urbana e monumentos.
- `app/dist/monuments-v22.js`: escala relativa de palácio/catedral, mantendo Castamor inalterada.
- `app/dist/local-field.js`: altura dos patamares sem canal interno.
- `app/dist/urban-v23-core.js`, `urban-v21-fabric.js`, `street.js`, `city-plan-preview.js`, `app.js`, `index.html`: encaixe, contagem e atualização de cache de módulos.

## Limites

- **Castamor não foi modificada nesta entrega** (a captura mais recente e o escopo atual pediam Elucitor).
- Sem captura 3D em Windows e sem medição de FPS: os testes disponíveis foram estáticos e de montagem de cena sem GPU. Fazer teste visual no `.exe` antes de considerar a arte final.
- O mapa histórico e a contagem populacional não foram reescalados. O que mudou foi a interpretação local da geometria de Elucitor.

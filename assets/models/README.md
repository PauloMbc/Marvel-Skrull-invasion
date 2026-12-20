# Modelos 3D do Homem de Ferro

O dossiê e o personagem em combate usam o **mesmo carregador Three.js e os mesmos arquivos GLB locais**. O menu não usa mais um iframe separado do Sketchfab.

## Arquivos esperados

Coloque os arquivos autorizados nesta pasta, com estes nomes exatos:

- `iron-man.glb` — modelo Iron Man enviado pelo usuário: https://sketchfab.com/3d-models/iron-man-69dde1ad49e94852984e3d83928efd65
- `hulkbuster.glb` — Mark XLIV enviado pelo usuário: https://sketchfab.com/3d-models/mark-xliv-the-hulkbuster-1aa0218cd5f94c07ba114ca1d5c34923

O jogo carrega o GLB escolhido no dossiê e novamente no personagem de combate. O arquivo é clonado para cada instância, mantendo o mesmo modelo e permitindo que menu e batalha existam ao mesmo tempo. Se o arquivo estiver ausente ou não puder ser carregado, o jogo mantém o modelo procedural temporário e informa isso no dossiê.

## Licenças, download e créditos

- **Iron Man — Grant Riley:** a página marca o modelo como Creative Commons Attribution-NonCommercial (CC BY-NC). É necessário atribuir o crédito e respeitar a restrição de uso não comercial. Não use em distribuição comercial sem autorização apropriada.
- **Mark XLIV Hulkbuster — el_robotto:** a página enviada é uma listagem paga da Sketchfab Store. O autor informa que o pacote vendido não é uma versão rigada. É necessário obter o arquivo por compra/licença válida antes de incluí-lo no projeto ou redistribuí-lo.

O download de modelos pela API oficial do Sketchfab requer autenticação da conta e uma solicitação de download autorizada. O projeto não contorna esse fluxo nem baixa arquivos protegidos automaticamente.

## Animações e rig

O carregador toca animações incluídas no GLB e procura clipes chamados Idle/Stand/Wait, Walk/Run, Attack, Heavy, Shoot, Dodge, Block, Hit e Special. Quando esses clipes não existem, a movimentação do personagem continua, mas golpes não podem articular braços/pernas de um modelo estático.

A versão Hulkbuster indicada pelo autor não é rigada. Para animações de corpo inteiro, será preciso rigar o modelo em Blender e exportar um GLB compatível com as animações do Mixamo (ou outro esqueleto compatível). O carregador já reconhece clipes quando eles estiverem incluídos no arquivo.

## Créditos

- Iron Man: Grant Riley — Sketchfab.
- Hulkbuster Mark XLIV: el_robotto — Sketchfab.

Mantenha os créditos e a licença junto dos arquivos. Não envie GLBs ao repositório até confirmar que a licença permite esse tipo de uso e distribuição.

# Localizador de Pessoas (People Locator)

<p align="center">
  <a href="https://people-locator.vercel.app"><img src="docs/hero.png" alt="People Locator" width="100%"></a>
</p>

<p align="center">
  <a href="https://people-locator.vercel.app"><strong>Demo ao vivo</strong></a> ·
  <a href="#instalar-no-android">APK</a> ·
  <a href="#como-funciona">Como funciona</a> ·
  <a href="README.md">English</a> ·
  <a href="LICENSE">MIT</a>
</p>

App para duas ou mais pessoas se encontrarem. Uma pessoa cria uma sala de 8 caracteres (códigos antigos de 5 continuam entrando), todo mundo compartilha o GPS, e cada aparelho mostra uma seta na bússola apontando para a pessoa rastreada, um mapa com todos, um chat e chamadas de voz e vídeo — tudo num único arquivo HTML.

Sem cadastro, sem servidor próprio, sem banco de dados. As posições viajam por um broker MQTT público, criptografadas com AES-GCM. Com senha na sala, só quem sabe a senha lê a sala; sem senha, a chave vem só do código da sala, então quem adivinhar o código pode ler — defina uma senha.

## Tela por tela

| | |
|---|---|
| ![Bússola](docs/screenshots/02-compass.png) | ![Mapa](docs/screenshots/03-map.png) |
| **Bússola** — a seta aponta para quem você rastreia, com relógio de direção e distância atualizando a cada segundo. Toque na bússola para escolher quem rastrear quando há mais pessoas na sala. | **Mapa** — todos da sala aparecem. Escolha linha direta (pausinhos), rota a pé (calçadas, faixas, parques) ou de carro (respeitando mão única). As rotas recalculam sozinhas. |
| ![Chat](docs/screenshots/05-chat.png) | ![Chamada](docs/screenshots/06-call.png) |
| **Chat** — mensagens criptografadas pela mesma chave da sala, com badge de não lidas. | **Chamada** — voz e vídeo por WebRTC sinalizado no próprio MQTT. Minimiza para um PiP, troca as telas grande/pequena, muda de câmera no meio da chamada. |

Em telas mais largas que 900 px o app vira um layout de site de verdade: mapa full-bleed, coluna da bússola centralizada, diálogos centrados.

![Desktop](docs/screenshots/08-desktop-map.png)

## Como funciona

1. O host escolhe uma senha opcional. O app deriva o canal (`SHA-256(sala + senha)`) e a chave de criptografia (`PBKDF2` a partir da senha → `AES-GCM-128`) no aparelho. A senha nunca sai do aparelho.
2. Cada aparelho publica a própria posição por MQTT a cada movimento (a frequência depende do modo de bateria). Sem senha, o canal é derivado da sala sozinho — as mensagens ainda vão com id anônimo, mas curiosos tecnicamente podem ler; use senha se isso importa.
3. A bússola usa o magnetômetro do aparelho quando disponível e cai para o norte "para cima" quando não.
4. Chamadas usam WebRTC; a sinalização (offer, answer, ICE) passa criptografada pelo mesmo canal da sala.

Detalhes que fazem diferença:

- **GPS que poupa bateria**: três modos (precisão máxima, equilibrado, economia). O equilibrado sobe para alta precisão sozinho quando alguém está a menos de 120 m e pausa o GPS em segundo plano.
- **Linhas que não se cruzam**: quando duas pessoas ficam a menos de 25 m uma da outra, os pausinhos do mapa se fundem num só até se separarem.
- **Tudo local**: nome, foto e preferências ficam no `localStorage`. Nada sai por caminho diferente do canal criptografado da sala.

## Rodando local

```bash
git clone https://github.com/lucasgabrieldevgg/people-locator
cd people-locator
python3 -m http.server 8742
# abra http://127.0.0.1:8742
```

Abra por `http://localhost` (ou HTTPS). Abrindo o arquivo direto do disco (`file://`) o navegador pede permissão de localização a cada uso — o app detecta isso e diminui o incômodo, mas o caminho pelo servidor é melhor.

Para testar a duas, abra a demo em dois aparelhos (ou duas janelas), crie a sala num lado e entre com o código no outro. O **modo demo** nos Ajustes simula uma segunda pessoa andando pela Avenida Paulista, para testar sozinho.

## Instalar no Android

Baixe o APK na [última release](https://github.com/lucasgabrieldevgg/people-locator/releases/latest) ou em [`apk/`](apk/PeopleLocator-v1.1.2.apk) (~113 KB). É uma casca WebView enxuta com o HTML do app embutido — por isso é pequeno, e isso é normal. Com internet a casca carrega o app ao vivo (sempre atualizado); sem internet abre a cópia embutida, mas mapa e tempo real continuam precisando de conexão. A v1.1.2 corrige o áudio e a câmera das chamadas: a voz chega nos dois celulares mesmo quando o broker pisca (relay TURN + sinalização em fila), o botão da câmera liga e desliga o vídeo no meio da chamada sem falhar, a tela de chamada recebida mostra a foto e o vídeo de quem liga só nas chamadas de vídeo, e o MQTT continua compatível com WebViews Android antigas.

Se a página de download também oferecer um arquivo `.idsig` pequeno, ele é só a assinatura lateral do Android — o app é o `.apk`.

O APK é assinado com chave de desenvolvimento. Para recompilar ou inspecionar, veja [`apk/README.md`](apk/README.md).

## Estrutura

```
index.html        o app inteiro (HTML + CSS + JS, sem etapa de build)
docs/             logo, hero e screenshots
apk/              APK assinado + notas de build
```

As dependências em runtime são a Leaflet (mapa) e o MQTT.js (canal em tempo real), carregados por CDN; os tiles vêm da Esri e os dados do OpenStreetMap.

## Privacidade e consentimento

É uma ferramenta para encontrar pessoas que querem ser encontradas — não
para vigiar ninguém. Só entre numa sala para a qual você foi convidado e só
compartilhe sua localização enquanto quiser. Todo mundo na sala vê sua
posição aproximada (com ± de precisão, nunca um ponto exato) enquanto você
estiver nela; sair da sala para o compartilhamento, e o app não guarda nada
num servidor próprio.

O que terceiros podem ver: o broker MQTT público vê metadados de conexão
(seu IP, horários e um nome de canal anônimo derivado da sala — não suas
coordenadas de forma legível quando há senha); os servidores de tiles do
mapa veem seu IP e a área que você visualiza; o serviço de rotas (OSRM)
recebe as coordenadas de início/fim de uma rota que você pedir. Sem senha
na sala, a chave de criptografia é derivada só do código da sala, então
trate uma sala sem senha como legível por quem adivinhar o código.

## Limitações, com franqueza

- O broker MQTT público é para uso leve. Para algo sério, rode um broker próprio (o app só muda duas constantes).
- Rotas usam instâncias públicas do OSRM/FOSSGIS — mesma história se virar serviço de verdade.
- Quem tem o código + senha entra; não há autenticação de identidade. É uma ferramenta para se encontrar, não para vigiar.

## Créditos

- [OpenStreetMap](https://www.openstreetmap.org/copyright) — dados cartográficos
- [Esri World Street Map](https://www.arcgis.com/home/item.html?id=3b9ca37f83cf45cf9ca4ca42f6ca6b06) — tiles
- [OSRM / FOSSGIS](https://routing.openstreetmap.de/) — rotas a pé e de carro
- [Leaflet](https://leafletjs.com/) — mapa
- [MQTT.js](https://github.com/mqttjs/MQTT.js) — canal em tempo real
- [broker.emqx.io](https://www.emqx.com/en/mqtt-public-mqtt-broker) — broker público de demonstração

## Desenvolvimento
```bash
npm test   # suíte do núcleo (código de sala, cripto AES-GCM, geometria) — só Node, sem deps, sem rede
```

## Licença

[MIT](LICENSE)

# People Locator — contexto

App para duas ou mais pessoas se encontrarem: sala de 8 caracteres (antigas de 5 ainda entram), posição GPS
compartilhada, bússola apontando para a pessoa rastreada, mapa, chat e
chamadas de voz/vídeo — tudo num único `index.html`, sem contas e sem backend
próprio. As posições viajam por um broker MQTT público e são criptografadas
com AES-GCM usando a senha da sala como chave (ver `README.md`).

- Não altere a lógica de localização/criptografia sem pedido explícito.
- `apk/` guarda o APK Android; `docs/` guarda imagens do README.
- README bilíngue: `README.md` (EN) e `README.pt-BR.md` — mantenha os dois em sincronia.

# Regras de design
- Nada de gradiente roxo/azul genérico; use cores sólidas com contraste de verdade.
- Nada de fonte padrão sem graça; escolha uma fonte com personalidade pros títulos.
- Nada de hero centralizado com título genérico; layout assimétrico, texto à esquerda.
- Nada de emoji como ícone; use formas, linhas ou SVG simples.
- Nada de cards todos iguais em fileira; varie tamanhos e espaçamentos.

## Identidade e privacidade
- Marca: pin branco com seta de bússola sobre cor sólida do tema (`docs/logo.svg`, sem gradiente/glass); UI em inglês. Textos de localização sempre com consentimento e sem prometer criptografia no modo sem senha (chave derivada do código) — ver seção Privacy and consent dos READMEs. Ícones raster/hero ainda têm o render com gradiente; regenerar do `docs/logo.svg` numa passada com binário.

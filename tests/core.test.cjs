/* Suíte inicial do People Locator — lógica principal, sem rede e sem jsdom.
   Extrai as funções puras do index.html (código de sala, cripto AES-GCM,
   geometria, formatação) e roda no Node com o WebCrypto nativo.
   Rodar: node tests/core.test.cjs   (ou npm test) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function trecho(inicio, fim) {
  const a = html.indexOf(inicio);
  const b = html.indexOf(fim, a);
  if (a < 0 || b < 0) throw new Error('trecho não encontrado no index.html: ' + inicio);
  return html.slice(a, b);
}

// uid/roomCode/initials/safePhoto/cripto/geometria/formatadores…
const nucleo = trecho('function uid()', '/* ---------- conexão MQTT');
// …seta (menor caminho angular)…
const seta = trecho('function shortestTo(', 'function tickArrow(');
// …e agrupamento de alvos próximos no mapa
const cluster = trecho('function clusterTargets(', 'function setLines(');

const ctx = {
  console,
  window: { crypto: globalThis.crypto },
  crypto: globalThis.crypto,
  btoa, atob, TextEncoder, TextDecoder,
  state: { key: null, me: { lat: 0, lng: 0 } },
};
vm.createContext(ctx);
vm.runInContext(
  'const TOPIC_BASE = "locator50/v3/";\n' + nucleo + '\n' + seta + '\n' + cluster +
  '\n;globalThis.__api = { uid, roomCode, initials, safePhoto, deriveTopicAndKey,' +
  ' seal, unseal, haversine, bearing, fmtDist, fmtAcc, accTone, accKind,' +
  ' shortestTo, clusterTargets };',
  ctx
);
const A = ctx.__api;

let ok = 0, fail = 0;
function t(nome, cond) {
  if (cond) { ok++; console.log('  ✓ ' + nome); }
  else { fail++; console.log('  ✗ FALHOU: ' + nome); }
}
const perto = (a, b, tol) => Math.abs(a - b) <= tol;

(async () => {
  console.log('\n📍 suíte People Locator (núcleo)\n');

  // ─── código de sala / ids ───
  const codigos = Array.from({ length: 200 }, () => A.roomCode());
  t('roomCode: sempre 8 caracteres', codigos.every(c => c.length === 8));
  t('roomCode: só alfabeto sem ambíguos (sem I, L, O, 0, 1)',
    codigos.every(c => /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/.test(c)));
  t('uid: string não vazia e variada', A.uid().length >= 4 && A.uid() !== A.uid());

  // ─── avatar / foto segura ───
  t('initials: duas letras maiúsculas', A.initials('Ana Maria') === 'AM');
  t('initials: nome vazio vira ?', A.initials('') === '?');
  t('safePhoto: aceita data URL de imagem', A.safePhoto('data:image/png;base64,iVBORw0KGgo=') !== '');
  t('safePhoto: recusa javascript:/HTML', A.safePhoto('javascript:alert(1)') === '' && A.safePhoto('<svg onload=alert(1)>') === '');
  t('safePhoto: recusa imagem gigante', A.safePhoto('data:image/png;base64,' + 'A'.repeat(60000)) === '');

  // ─── geometria ───
  const origem = { lat: 0, lng: 0 };
  t('haversine: mesmo ponto = 0', A.haversine(origem, origem) === 0);
  t('haversine: 1° de latitude ≈ 111,2 km', perto(A.haversine(origem, { lat: 1, lng: 0 }), 111195, 50));
  t('haversine: simétrica', perto(
    A.haversine({ lat: -15.6, lng: -56.1 }, { lat: -23.5, lng: -46.6 }),
    A.haversine({ lat: -23.5, lng: -46.6 }, { lat: -15.6, lng: -56.1 }), 0.001));
  t('bearing: norte = 0°', perto(A.bearing(origem, { lat: 1, lng: 0 }), 0, 0.01));
  t('bearing: leste = 90°', perto(A.bearing(origem, { lat: 0, lng: 1 }), 90, 0.01));
  t('bearing: sul = 180°', perto(A.bearing(origem, { lat: -1, lng: 0 }), 180, 0.01));
  t('bearing: oeste = 270°', perto(A.bearing(origem, { lat: 0, lng: -1 }), 270, 0.01));
  t('shortestTo: cruza o 360 pelo caminho curto', A.shortestTo(350, 10) === 370 && A.shortestTo(10, 350) === -10);
  t('shortestTo: sem volta desnecessária', A.shortestTo(90, 120) === 120);

  // ─── formatação de distância/precisão ───
  t('fmtDist: centímetros abaixo de 1 m', A.fmtDist(0.42).u === 'cm' && A.fmtDist(0.42).v === 42);
  t('fmtDist: metros com 1 casa abaixo de 10', A.fmtDist(3.26).v === '3.3' && A.fmtDist(3.26).u === 'm');
  t('fmtDist: km acima de 1000 m', A.fmtDist(2500).u === 'km');
  t('fmtAcc: desconhecida vira ?', A.fmtAcc(null) === '?');
  t('fmtAcc: arredonda (dezenas acima de 100 m)', A.fmtAcc(147) === '150 m' && A.fmtAcc(47) === '47 m' && A.fmtAcc(4) === '4 m');
  t('accTone: ok/warn/bad nos limites', A.accTone(20) === 'ok' && A.accTone(21) === 'warn' && A.accTone(101) === 'bad' && A.accTone(null) === '');
  t('accKind: distingue GPS de rede', /GPS/.test(A.accKind(10)) && /network/.test(A.accKind(2000)));

  // ─── cluster de alvos ───
  ctx.state.me = { lat: 0, lng: 0 };
  const perto1 = { name: 'a', lat: 0.0001, lng: 0 };
  const perto2 = { name: 'b', lat: 0.00015, lng: 0 };
  const longe = { name: 'c', lat: 0.01, lng: 0 };
  const semPos = { name: 'd', lat: null, lng: null };
  const cls = A.clusterTargets([perto1, perto2, longe, semPos]);
  t('clusterTargets: junta quem está a <25 m e ignora sem posição', cls.length === 2);
  t('clusterTargets: representante é o mais perto de mim', cls[0].name === 'a');
  ctx.state.me = { lat: null, lng: null };
  t('clusterTargets: sem minha posição, nada', A.clusterTargets([perto1]).length === 0);

  // ─── cripto da sala (AES-GCM + PBKDF2) ───
  const sala1 = await A.deriveTopicAndKey('ABCDE', 'senha-segura');
  const sala2 = await A.deriveTopicAndKey('ABCDE', 'senha-segura');
  const salaOutraSenha = await A.deriveTopicAndKey('ABCDE', 'outra-senha');
  const salaSemSenha = await A.deriveTopicAndKey('ABCDE', '');
  t('derive: tópico determinístico pra mesma sala+senha', sala1.topic === sala2.topic);
  t('derive: tópico muda com a senha (não vaza quem está na sala)', sala1.topic !== salaOutraSenha.topic);
  t('derive: tópico não contém a senha', !sala1.topic.includes('senha'));
  t('derive: chave AES gerada com e sem senha', !!sala1.key && !!salaSemSenha.key);

  ctx.state.key = sala1.key;
  const pacote = await A.seal({ tipo: 'pos', lat: -15.6, lng: -56.1 });
  t('seal: pacote cifrado não mostra a posição', !pacote.includes('-15.6') && JSON.parse(pacote).v === 1);
  const aberto = await A.unseal(pacote);
  t('unseal: ida e volta preserva o objeto', aberto && aberto.lat === -15.6 && aberto.tipo === 'pos');
  const pacote2 = await A.seal({ tipo: 'pos', lat: -15.6, lng: -56.1 });
  t('seal: IV aleatório (mesmo conteúdo, pacotes diferentes)', pacote !== pacote2);

  ctx.state.key = salaOutraSenha.key;
  t('unseal: senha errada não abre', (await A.unseal(pacote)) === null);

  ctx.state.key = sala1.key;
  const adulterado = JSON.parse(pacote);
  adulterado.d = (adulterado.d[0] === 'A' ? 'B' : 'A') + adulterado.d.slice(1);
  t('unseal: pacote adulterado é recusado (GCM)', (await A.unseal(JSON.stringify(adulterado))) === null);
  t('unseal: lixo não quebra, retorna null', (await A.unseal('não é json')) === null && (await A.unseal('{"v":9}')) === null);

  ctx.state.key = null;
  const plain = await A.seal({ tipo: 'oi' });
  t('seal sem chave: modo plain explícito', JSON.parse(plain).plain.tipo === 'oi');
  t('unseal plain só sem chave', (await A.unseal(plain)).tipo === 'oi');
  ctx.state.key = sala1.key;
  t('unseal: plain é recusado quando a sala tem chave', (await A.unseal(plain)) === null);
  ctx.state.key = null;

  // ─── guardas estáticas ───
  t('sem segredo no index.html', !/ghp_[A-Za-z0-9]{20,}|sk-or-v1-|sk-ant-|vcp_[A-Za-z0-9]{20,}/.test(html));
  t('broker e base de tópico presentes', html.includes('broker.emqx.io') && html.includes('locator50/v3/'));

  console.log(`\n═══ RESULTADO: ${ok} ✓ · ${fail} ✗ ${fail === 0 ? '— NÚCLEO ÍNTEGRO 📍' : '— HÁ REGRESSÕES!'} ═══`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.error('CRASH:', e); process.exit(1); });

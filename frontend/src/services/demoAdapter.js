import data from './demo-data.json';

/**
 * Demonstration mode (REACT_APP_DEMO=1): the site answers from recorded data of a fictional account, so it can be
 * shown without the API. Nothing leaves the browser and nothing is saved; writes answer success and change nothing.
 * Never built into the real site: the flag is replaced at build time and the import below is dropped otherwise.
 */
/** Fictional accounts of the demonstration build; the data behind both is the same recorded account. */
export const ACCOUNTS = [
  { username: 'homolog', password: 'homolog' },
  { username: 'demo', password: 'demo' },
];
const day = (seconds) => Math.floor(Date.now() / 1000) + seconds;
const b64 = (value) => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fakeToken = () => `${b64({ alg: 'none' })}.${b64({ sub: 'demo', exp: day(60 * 60 * 24) })}.demo`;

const reply = (config, status, body) =>
  Promise.resolve({ data: body, status, statusText: String(status), headers: {}, config, request: {} });

const stripBase = (url) => url.replace(/^https?:\/\/[^/]+/, '').replace(/^\/api\/v1/, '');

function lookup(config) {
  const raw = stripBase(config.url || '');
  const params = config.params ? `?${new URLSearchParams(config.params)}` : '';
  const exact = data.gets[raw + params];
  if (exact !== undefined) return exact;
  const [path] = raw.split('?');
  // Same path with another query (another month, horizon or page): the nearest recorded answer.
  const key = Object.keys(data.gets).find((item) => item.split('?')[0] === path);
  return key === undefined ? undefined : data.gets[key];
}

// ponytail: keyword routing to the recorded answers, so the suggestions (PT and EN) and free questions typed at a
// stand land on the right scene. A question about nothing recorded gets the assistant's own "unknown" answer.
const ROUTES = [
  [/celular|phone/i, 'Posso comprar um celular de 900?'],
  [/notebook|laptop|parcel|\d+\s*x|cart[ãa]o|card/i, 'Posso comprar um notebook de 4000 em 10x no cartão?'],
  [/por dia|per day|gastar hoje/i, 'Quanto posso gastar por dia?'],
  [/negativ/i, 'Por que meu saldo fica negativo?'],
  [/comprometid|destino|committed/i, 'Quanto já está comprometido?'],
  [/renda|sal[áa]rio|payday|income/i, 'Quando cai minha próxima renda?'],
  [/demais|too much|gastando/i, 'Estou gastando demais?'],
  [/m[ée]todo|method/i, 'Qual método combina comigo?'],
  [/juntar|guardar|economizar|meta|save/i, 'Quero juntar 3000 em 12 meses'],
  [/revis|review/i, 'O que preciso revisar?'],
];
export const recordedQuestion = (asked) =>
  (ROUTES.find(([pattern]) => pattern.test(asked)) || [null, 'Qual ação devo comprar na bolsa?'])[1];

export default function demoAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  const path = stripBase(config.url || '').split('?')[0];
  if (method === 'post' && path === '/auth/login') {
    const { username, password } = JSON.parse(config.data || '{}');
    // Like a real login: the demonstration accounts are the only ones that get in.
    const known = ACCOUNTS.some((account) => account.username === username && account.password === password);
    return known
      ? reply(config, 200, { ...data.login, token: fakeToken(), type: 'Bearer' })
      : reply(config, 401, { message: 'Bad credentials' });
  }
  if (method === 'post' && path === '/future/ask') {
    const asked = JSON.parse(config.data || '{}').question || '';
    return reply(config, 200, data.asks[asked] || data.asks[recordedQuestion(asked)]);
  }
  if (method === 'post' && path === '/insights/reports') {
    const { months, language } = JSON.parse(config.data || '{}');
    return reply(config, 200, data.reports[`${months}|${language}`] || data.reports['3|pt-BR']);
  }
  if (method === 'post' && path === '/categories/rules/preview') return reply(config, 200, data.preview);
  if (method === 'get') {
    const found = lookup(config);
    return found === undefined ? reply(config, 404, null) : reply(config, 200, found);
  }
  return reply(config, 200, {});
}

import { recordedQuestion } from './demoAdapter';
import i18n from '../i18n';

test('every suggestion of the Ask screen, in both languages, has a recorded answer of its own', () => {
  const routed = {};
  ['pt-BR', 'en'].forEach((lng) => {
    for (let n = 1; n <= 8; n += 1) {
      const question = i18n.getFixedT(lng)(`ask.s${n}`);
      routed[`${lng} s${n}`] = recordedQuestion(question);
    }
  });
  expect(Object.values(routed)).not.toContain('Qual ação devo comprar na bolsa?');
  expect(routed['pt-BR s2']).toBe('Posso comprar um notebook de 4000 em 10x no cartão?');
  expect(routed['pt-BR s4']).toBe('Quanto já está comprometido?');
  expect(routed['en s4']).toBe('Quanto já está comprometido?');
  expect(recordedQuestion('Qual ação devo comprar na bolsa?')).toBe('Qual ação devo comprar na bolsa?');
});

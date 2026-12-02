import axios from './axios';
import { safeReturnPath } from './HttpService';

jest.mock('./axios', () => ({ interceptors: { response: { use: jest.fn() } } }));

const [, onError] = axios.interceptors.response.use.mock.calls[0];
const failure = (status, headers = {}) => Object.assign(new Error('x'), { response: { status }, config: { headers } });

let assign;
beforeEach(() => {
  sessionStorage.setItem('user', JSON.stringify({ token: 'a.b.c' }));
  assign = jest.fn();
  delete window.location;
  window.location = { origin: 'http://localhost', pathname: '/future', search: '?horizon=60', assign };
});

test('an expired session ends it and goes to login keeping the way back', async () => {
  await expect(onError(failure(401, { Authorization: 'Bearer x' }))).rejects.toThrow();
  expect(sessionStorage.getItem('user')).toBeNull();
  expect(assign).toHaveBeenCalledWith(`/login?from=${encodeURIComponent('/future?horizon=60')}`);
});

test('a 401 on the login itself (no token sent) is a wrong password, not a redirect', async () => {
  await expect(onError(failure(401))).rejects.toThrow();
  expect(assign).not.toHaveBeenCalled();
  expect(sessionStorage.getItem('user')).not.toBeNull();
});

test('other errors pass through untouched', async () => {
  await expect(onError(failure(500, { Authorization: 'Bearer x' }))).rejects.toThrow();
  expect(assign).not.toHaveBeenCalled();
});

test('only internal paths are accepted as the way back', () => {
  expect(safeReturnPath('/future?horizon=60')).toBe('/future?horizon=60');
  expect(safeReturnPath('//evil.example')).toBe('/');
  expect(safeReturnPath('https://evil.example')).toBe('/');
  expect(safeReturnPath('/login')).toBe('/');
  expect(safeReturnPath(null)).toBe('/');
});

test('paths a browser would read as another site are refused', () => {
  [
    '/\\evil.example',
    '/\\/evil.example',
    '\\/evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/ /evil.example',
    '/%5Cevil.example',
    '/%5c/evil.example',
    // eslint-disable-next-line no-script-url -- the attack being refused
    'javascript:alert(1)',
    'https://evil.example/dashboard',
    'http://localhost.evil.example/',
    '',
  ].forEach((from) => expect(safeReturnPath(from)).toBe('/'));
});

test('a valid internal path keeps its query and hash', () => {
  expect(safeReturnPath('/transactions?wallet=3&page=2')).toBe('/transactions?wallet=3&page=2');
  expect(safeReturnPath('/insights#reference-1')).toBe('/insights#reference-1');
  expect(safeReturnPath('/login?from=/future')).toBe('/');
});

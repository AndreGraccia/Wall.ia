import AuthHeader from './AuthHeader';
import AuthService from './AuthService';
import axios from './axios';

// Browsers read `\` as `/` and drop tabs/newlines while parsing a URL, so `/\evil.example` or `/<TAB>/evil.example`
// become `//evil.example` (another site). Any backslash (raw or `%5C`), whitespace or control character is refused,
// and whatever is left must still resolve to this origin.
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const UNSAFE_IN_PATH = /[\\\s\u0000-\u001f\u007f]|%5c/i;

/** Where to come back after logging in again: only an internal path, never the login itself. */
export const safeReturnPath = (from) => {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//') || UNSAFE_IN_PATH.test(from))
    return '/';
  try {
    const url = new URL(from, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith('/login')) return '/';
  } catch {
    return '/';
  }
  return from;
};

// An authenticated call answering 401 means the session is over: every screen goes back to the login and
// returns here afterwards, instead of a "try again" that fails forever. Calls sent without a token
// (login, signup) keep their own 401, which means "wrong password".
axios.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && error.config?.headers?.Authorization) {
    AuthService.logout();
    const { pathname, search } = window.location;
    if (!pathname.startsWith('/login'))
      window.location.assign(`/login?from=${encodeURIComponent(safeReturnPath(pathname + search))}`);
  }
  return Promise.reject(error);
});

const postWithoutAuth = (url, body) => {
  const request = axios.post(url, body);
  return request.then((response) => response.data);
};

const getWithAuth = (url) => {
  const request = axios.get(url, { headers: AuthHeader() });
  return request.then((response) => response.data);
};

const postWithAuth = (url, body) => {
  const request = axios.post(url, body, { headers: AuthHeader() });
  return request.then((response) => response.data);
};

const putWithAuth = (url, body) => {
  const request = axios.put(url, body, { headers: AuthHeader() });
  return request.then((response) => response.data);
};

const deleteWithAuth = (url) => {
  const request = axios.delete(url, { headers: AuthHeader() });
  return request.then((response) => response.data);
};

const HttpService = {
  postWithoutAuth,
  getWithAuth,
  postWithAuth,
  putWithAuth,
  deleteWithAuth,
};

export default HttpService;

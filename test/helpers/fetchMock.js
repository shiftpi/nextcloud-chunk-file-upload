const EXPECTED_AUTH = `Basic ${Buffer.from('foo:bar').toString('base64')}`;

export const state = {};

export const reset = () => {
  state.failingMethod = null;
  state.mkcolPaths = [];
  state.failingUrl = null;
  state.failStatus = 500;
  state.failBody = '';
  state.networkError = false;
  state.retriesTillPass = Number.MAX_VALUE;
  state.mkcolCnt = 0;
  state.putCnt = 0;
  state.moveCnt = 0;
  state.deleteCnt = 0;
};

export const fetchMock = async (url, options = {}) => {
  const method = (options.method || 'GET').toLowerCase();

  const isMkcol = method === 'mkcol'
    && (
      url.match(/^https:\/\/remoteurl\/uploads\/foospace\/[0-9a-f]{64}$/i) && state.mkcolPaths.includes('/')
      || url === 'https://remoteurl/files/foospace/foo' && state.mkcolPaths.includes('/foo')
      || url === 'https://remoteurl/files/foospace/foo/bar' && state.mkcolPaths.includes('/foo/bar')
    );

  const isPut = method === 'put' && url.match(/^https:\/\/remoteurl\/uploads\/foospace\/[0-9a-f]{64}\/\d{3}-\d{3}$/i);
  const isMove = method === 'move' && url.startsWith('https://remoteurl/uploads/foospace') && url.endsWith('.file')
    && options.headers?.Destination?.startsWith('https://remoteurl/files/foospace/');
  const isDelete = method === 'delete' && url.match(/^https:\/\/remoteurl\/uploads\/foospace\/[0-9a-f]{64}$/i);

  const isMkcolFail = state.failingMethod === 'mkcol' && method === 'mkcol' && (
    url.match(/^https:\/\/remoteurl\/uploads\/foospace\/[0-9a-f]{64}$/i) && state.failingUrl === '/'
    || url === 'https://remoteurl/files/foospace/foo' && state.failingUrl === '/foo'
    || url === 'https://remoteurl/files/foospace/foo/bar' && state.failingUrl === '/foo/bar'
  );

  if (options.headers?.Authorization !== EXPECTED_AUTH) {
    throw new Error('Invalid credentials');
  }

  state[`${method}Cnt`]++;

  if (!(isMkcol || isPut || isMove || isDelete)) {
    throw new Error(`Unexpected request: ${method} ${url}`);
  }

  const fails = isMkcolFail
    || (state.failingMethod !== 'mkcol' && state.failingMethod === method && state.retriesTillPass + 1 >= state[`${method}Cnt`]);

  if (!fails) {
    return new Response(null, {status: method === 'mkcol' || method === 'put' ? 201 : 204});
  }

  if (state.networkError) {
    throw new TypeError('fetch failed');
  }

  return new Response(state.failBody, {status: state.failStatus});
};

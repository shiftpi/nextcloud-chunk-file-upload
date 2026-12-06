import {fetchMock, reset as resetFetch, state as fetchState} from './helpers/fetchMock.js';
import * as fsMock from './helpers/fsMock.js';

const {jest} = import.meta;

jest.unstable_mockModule('node:fs', () => ({createReadStream: fsMock.createReadStream}));
jest.unstable_mockModule('node:fs/promises', () => ({stat: fsMock.stat}));

const {default: Upload} = await import('../src/upload.js');

describe('upload', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    fsMock.reset();
    resetFetch();
    global.fetch = fetchMock;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  test('upload successfully', () => {
    fetchState.mkcolPaths = ['/'];

    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 1)
      .then(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(1);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeTruthy();
      });
  });

  test('read from stream fails', () => {
    fsMock.state.failing = true;
    fetchState.mkcolPaths = ['/'];

    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 1)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(0);
        expect(fetchState.moveCnt).toBe(0);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(0);
        expect(e.complete).toBeFalsy();
      });
  });

  test('mkcol fails', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'mkcol';
    fetchState.mkcolPaths = ['/'];
    fetchState.failingUrl = '/';

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 1)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(0);
        expect(fetchState.moveCnt).toBe(0);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBeNull();
        expect(e.complete).toBeFalsy();
      });
  });

  test('put fails, retries also fail, chunks deleted by default', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'put';
    fetchState.mkcolPaths = ['/'];

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 3)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(0);
        expect(fetchState.deleteCnt).toBe(1);

        expect(e.chunkNo).toBe(0);
        expect(e.complete).toBeFalsy();
      });
  });

  test('put fails, retries also fail without deleting chunks', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'put';
    fetchState.mkcolPaths = ['/'];

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 3, false, false)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(0);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(0);
        expect(e.complete).toBeFalsy();
      });
  });

  test('put fails, retries pass', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'put';
    fetchState.retriesTillPass = 2;
    fetchState.mkcolPaths = ['/'];

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 3)
      .then(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(7);
        expect(fetchState.moveCnt).toBe(1);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeTruthy();
      });
  });

  test('move fails, chunks deleted by default', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'move';
    fetchState.mkcolPaths = ['/'];

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 3)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(1);
        expect(fetchState.deleteCnt).toBe(1);

        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeFalsy();
      });
  });

  test('move fails without deleting chunks', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'move';
    fetchState.mkcolPaths = ['/'];

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 3, false, false)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(1);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(1);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeFalsy();
      });
  });

  test('create sub directories successfully', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.mkcolPaths = ['/', '/foo', '/foo/bar'];

    return uploader.uploadFile('/foobar.jpg', '/foo/bar/baz.jpg', 100, 1, true)
      .then(e => {
        expect(fetchState.mkcolCnt).toBe(3);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(1);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeTruthy();
      });
  });

  test('create sub directory exists', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.mkcolPaths = ['/', '/foo', '/foo/bar'];
    fetchState.failingMethod = 'mkcol';
    fetchState.failingUrl = '/foo';
    fetchState.failStatus = 405;
    fetchState.failBody = '<somecontent><s:message>The resource you tried to create already exists</s:message></somecontent>';

    return uploader.uploadFile('/foobar.jpg', '/foo/bar/baz.jpg', 100, 1, true)
      .then(e => {
        expect(fetchState.mkcolCnt).toBe(3);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(1);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeTruthy();
      });
  });
  
  test('create sub directories fails, chunks deleted by default', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.mkcolPaths = ['/', '/foo'];
    fetchState.failingMethod = 'mkcol';
    fetchState.failingUrl = '/foo';

    return uploader.uploadFile('/foobar.jpg', '/foo/bar/baz.jpg', 100, 1, true)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(2);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(0);
        expect(fetchState.deleteCnt).toBe(1);

        expect(e.chunkNo).toBeNull();
        expect(e.complete).toBeFalsy();
      });
  });

  test('create sub directories fails without deleting chunks', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.mkcolPaths = ['/', '/foo'];
    fetchState.failingMethod = 'mkcol';
    fetchState.failingUrl = '/foo';

    return uploader.uploadFile('/foobar.jpg', '/foo/bar/baz.jpg', 100, 1, true, false)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(2);
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.moveCnt).toBe(0);
        expect(fetchState.deleteCnt).toBe(0);

        expect(e.chunkNo).toBeNull();
        expect(e.complete).toBeFalsy();
      });
  });

  test('mkcol fails, event carries HTTP status and body', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'mkcol';
    fetchState.mkcolPaths = ['/'];
    fetchState.failingUrl = '/';
    fetchState.failStatus = 507;
    fetchState.failBody = '<error>Insufficient Storage</error>';

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 1)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(e.httpErrorCode).toBe(507);
        expect(e.httpErrorMessage).toBe('<error>Insufficient Storage</error>');
      });
  });

  test('put fails, event carries HTTP status and body', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'put';
    fetchState.mkcolPaths = ['/'];
    fetchState.failStatus = 503;
    fetchState.failBody = 'Service Unavailable';

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 1)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.putCnt).toBe(2);
        expect(e.httpErrorCode).toBe(503);
        expect(e.httpErrorMessage).toBe('Service Unavailable');
      });
  });

  test('put network error, retries also fail with delete chunks', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'put';
    fetchState.mkcolPaths = ['/'];
    fetchState.networkError = true;

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 3, false, true)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.putCnt).toBe(4);
        expect(fetchState.deleteCnt).toBe(1);

        expect(e.chunkNo).toBe(0);
        expect(e.complete).toBeFalsy();
        expect(e.httpErrorCode).toBeNull();
        expect(e.httpErrorMessage).toBeNull();
      });
  });

  test('move network error', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.failingMethod = 'move';
    fetchState.mkcolPaths = ['/'];
    fetchState.networkError = true;

    return uploader.uploadFile('/foobar.jpg', '/baz.jpg', 100, 1)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.moveCnt).toBe(1);
        expect(e.chunkNo).toBe(4);
        expect(e.complete).toBeFalsy();
        expect(e.httpErrorCode).toBeNull();
      });
  });

  test('create sub directories fails, event carries HTTP status', () => {
    const uploader = new Upload('https://remoteurl', 'foospace', 'foo', 'bar');

    fetchState.mkcolPaths = ['/', '/foo'];
    fetchState.failingMethod = 'mkcol';
    fetchState.failingUrl = '/foo';
    fetchState.failStatus = 403;
    fetchState.failBody = 'Forbidden';

    return uploader.uploadFile('/foobar.jpg', '/foo/bar/baz.jpg', 100, 1, true)
      .then(() => expect(true).toBeFalsy())
      .catch(e => {
        expect(fetchState.mkcolCnt).toBe(2);
        expect(e.httpErrorCode).toBe(403);
        expect(e.httpErrorMessage).toBe('Forbidden');
      });
  });
});

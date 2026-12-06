import UploadFromIndex from '../src/index.js';
import Upload from '../src/upload.js';

describe('index', () => {
  test('exports Uploader', () => {
    expect(new UploadFromIndex('https://remoteurl', 'foospace', 'foo', 'bar')).toBeInstanceOf(Upload);
  });
});

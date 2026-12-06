# Nextcloud Chunk File Upload

Upload files to Nextcloud using chunks

Nextcloud offers a chunked upload library, which makes your life a lot easier, if you want to upload large files to
your Nextcloud instance over a bad network.

Use this library if you want to build some sort of upload client in node.js and do that with the joy of Promises 🙌.

## Installation

```
npm install --save nextcloud-chunk-file-upload
```

## Usage

### Upload

The core part of this library is a class called `Upload`, which takes care of server parameters, like the server's
address and your credentials. If you want to start an upload, call ``uploadFile``.
The return value of this method is Promise, indicating the success or failure of the upload process.

#### Methods

**constructor(url, userspace, username, password)**

| Name      | Required | Type   | Default | Description                                                             |
|-----------|----------|--------|---------|-------------------------------------------------------------------------|
| url       | yes      | string |         | URL to WebDav API                                                       |
| userspace | yes      | string |         | User key on the filesystem on the server (usually the same as username) |
| username  | yes      | string |         | Credentials: Username                                                   |
| password  | yes      | string |         | Credentials: Password                                                   |

**uploadFile(localPath, remotePath, chunkSize, retryChunks, createDirsRecursively, deleteChunksOnFailure): Promise&lt;Event&gt;**

| Name                      | Required | Type    | Default | Description                                                  |
|---------------------------|----------|---------|---------|--------------------------------------------------------------|
| localPath                 | yes      | string  |         | Path of file on local machine                                |
| remotePath                | yes      | string  |         | Path the file should be placed on the server                 |
| chunkSize                 | no       | number  | 2MB     | The max size of chunks in bytes                              |
| retryChunks               | no       | number  | 5       | Number of retry attempts for uploading a chunk               |
| createDirsRecursively     | no       | boolean | true   | Create sub directories of upload path recursively            | 
| deleteChunksOnFailure | no       | boolean | true   | Delete uploaded chunk files when the upload operation failed |

### Event

`Upload.uploadFile` returns a promise containing an event object. This object holds information about the result of the
upload.

#### Member variables

| Name             | Type    | Description                          |
|------------------|---------|--------------------------------------|
| filename         | string  | Local file path                      |
| chunkNo          | number  | Sequence number of the current chunk |
| message          | string  | Event reason                         |
| complete         | boolean | Whether the upload was successful    |
| httpErrorCode    | number  | HTTP response code, if upload failed |
| httpErrorMessage | string  | HTTP response body, if upload failed |

#### Methods

**toString(): string**

Returns a string containg the event data

### Example

A simple upload code could look like this:

```javascript
import Upload from 'nextcloud-chunk-file-upload';
const upload = new Upload('https://example.com/remote.php/dav', 'myuser', 'myspace', 'secret');

try {
    const result = await upload.uploadFile('/path/to/localfile.jpg', '/path/to/remotefile.jpg');
    console.log('Success!');
    console.log(result.toString());
} catch (e) {
    console.error('Sth. went wrong');
    console.error(e.toString());
}
```

In CommonJS modules use `require()` and access the `default` export (requires Node 22.12 or higher). Top-level `await`
is not available in CommonJS, so wrap the call in an async function or use `then()`/`catch()`:

```javascript
const Upload = require('nextcloud-chunk-file-upload').default;
const upload = new Upload('https://example.com/remote.php/dav', 'myuser', 'myspace', 'secret');

upload.uploadFile('/path/to/localfile.jpg', '/path/to/remotefile.jpg')
    .then(result => {
        console.log('Success!');
        console.log(result.toString());
    })
    .catch(e => {
        console.error('Sth. went wrong');
        console.error(e.toString());
    });
```

## Upgrade from v1

### Support for old Node versions dropped

nextcloud-chunk-file-upload requires Node 22 or higher.

### The package is now an ES module

Switch to imports:
```javascript
// Old
const Upload = require('nextcloud-chunk-file-upload');
```
becomes
```javascript
// New
import Upload from 'nextcloud-chunk-file-upload';
```

If you can't switch to ES modules, you can still use `require()` and access the `default` export (requires Node 22.12
or higher):
```javascript
// New (CommonJS)
const Upload = require('nextcloud-chunk-file-upload').default;
```

### Default values changed

The default values of `createDirsRecursively` and `deleteChunksOnFailure` changed from `false` to `true`.

In case you need the old behaviour, you can still pass them manually:
```javascript
await upload.uploadFile(localPath, remotePath, undefined, undefined, false, false);
```

### Event object changes
- `httpErrorMessage` always contains the response body as a string
- If the local file doesn't exist or can't be read, the promise is rejected with an event containing the message `Failed reading the local file`


## License

This project is licensed under the MIT license. See LICENSE file.

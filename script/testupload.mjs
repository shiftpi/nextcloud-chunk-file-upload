import {join} from 'node:path';
import Upload from '../src/index.js';

if (process.argv.length !== 5) {
    console.error(`Usage: node ${ process.argv[1] } <baseUrl> <user> <apiToken>`);
    process.exit(1);
}

const upload = new Upload(`${ process.argv[2] }/remote.php/dav`, process.argv[3], process.argv[3], process.argv[4]);

try {
    const result = await upload.uploadFile(join(import.meta.dirname, '10MB.bin'), '/foo/bar/10MB.bin');
    console.log('Success!');
    console.log(result.toString());
} catch (e) {
    console.error('Sth. went wrong');
    console.error(e);
    
    process.exit(2);
}

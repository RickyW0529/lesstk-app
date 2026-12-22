import assert from 'node:assert/strict';
import test from 'node:test';
import { crc32, inflateSync } from 'node:zlib';
import { categories, translationLocales } from '../src/discover-validate.mjs';
import { cardImage } from './discover-card.mjs';

function pixels(image, height) {
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const chunks = new Map();
  for (let i=8;i<image.length;) {
    const length = image.readUInt32BE(i);
    const type = image.toString('ascii',i+4,i+8);
    const end = i+8+length;
    assert.equal(image.readUInt32BE(end),crc32(image.subarray(i+4,end)),type + ' CRC');
    chunks.set(type,image.subarray(i+8,end));
    i=end+4;
  }
  assert.deepEqual([...chunks.keys()],['IHDR','PLTE','IDAT','IEND']);
  const header = chunks.get('IHDR');
  assert.equal(header.readUInt32BE(),1200);
  assert.equal(header.readUInt32BE(4),height);
  assert.equal(header[9],3);
  const data = inflateSync(chunks.get('IDAT'));
  assert.equal(data.length,1201*height);
  for (let y=0;y<height;y++) assert.equal(data[y*1201],0);
  return data;
}

const sample = {slug:'musescore', name:'MuseScore Studio', category:'media', lang:'en', height:630};
test('Discover cards have eight distinct topic marks, distinct languages and reproducible bytes', () => {
  const first = cardImage(sample);
  assert.deepEqual(first,cardImage(sample));
  const marks = ['submit','discover',...categories].map(category => {
    const data = pixels(cardImage({...sample,category}),630);
    const rows = [];
    for (let y=200;y<400;y++) rows.push(data.subarray(y*1201+851,y*1201+1051));
    return crc32(Buffer.concat(rows));
  });
  assert.equal(new Set(marks).size,marks.length);
  const editions = ['en',...translationLocales].map(lang => crc32(cardImage({...sample,lang})));
  assert.equal(new Set(editions).size,editions.length);
});

test('Discover titles fit in both formats, retain the last character and fall back to the full slug', () => {
  for (const height of [600,630]) {
    const slug = 'm'.repeat(60);
    const render = (name, key=slug) => cardImage({...sample,height,name,slug:key});
    assert.deepEqual(render('图形工具'),render(slug));
    assert.notDeepEqual(render('图形工具'),render('图形工具',slug.slice(0,-1)+'x'));
    assert.notDeepEqual(render('W'.repeat(50)),render('W'.repeat(49)+'X'));
    for (const name of ['jq', 'Submit a project', sample.name, 'W'.repeat(50), '图形工具']) {
      const data = pixels(render(name),height);
      let titleVisible = false;
      for (let y=127;y<height-127;y++) {
        const row = data.subarray(y*1201+1,(y+1)*1201);
        assert.ok(!row.subarray(0,64).includes(1));
        assert.ok(!row.subarray(730,806).includes(1));
        if (row.subarray(64,730).includes(1)) {
          assert.ok(y>=145 && y<height-145);
          titleVisible = true;
        }
      }
      assert.ok(titleVisible);
    }
  }
});

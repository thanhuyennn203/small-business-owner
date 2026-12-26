function generateFixtures(dir) {
  const fs = require('node:fs');
  const path = require('node:path');
  const { crc32 } = require('node:zlib');

  fs.mkdirSync(dir, { recursive: true });

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPQmBoNAAIBARnAzsj7AAAAAElFTkSuQmCC',
    'base64'
  );

  const jpg = Buffer.from(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCaAKk3/9k=',
    'base64'
  );

  const webp = Buffer.from(
    'UklGRjQAAABXRUJQVlA4ICgAAABwAQCdASoBAAEAAUAmJaACdAF1AAD+6mX0nEFIE//PzP/4H/909wAA',
    'base64'
  );

  const save = (name, data) =>
    fs.writeFileSync(path.join(dir, name), data);

  save('valid.png', png);
  save('valid.jpg', jpg);
  save('valid.webp', webp);

  save('invalid.txt', 'This is not an image');
  save('fake.jpg', 'This is not a JPEG image');
  save('empty.png', Buffer.alloc(0));

  // Create valid PNG files with exact byte sizes
  // using an ancillary tEXt chunk.

  function exactPng(size) {
    const payload = Buffer.alloc(
      size - png.length - 12,
      65
    );

    Buffer.from('Comment\0').copy(payload);

    const type = Buffer.from('tEXt');

    const length = Buffer.alloc(4);
    length.writeUInt32BE(payload.length);

    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE(
      crc32(Buffer.concat([type, payload]))
    );

    return Buffer.concat([
      png.subarray(0, png.length - 12),
      length,
      type,
      payload,
      checksum,
      png.subarray(png.length - 12),
    ]);
  }

  const MB = 1024 * 1024;

  save('size-2mb.png', exactPng(2 * MB));
  save('size-2mb-plus-1.png', exactPng(2 * MB + 1));
  save('size-5mb.png', exactPng(5 * MB));
  save('size-5mb-plus-1.png', exactPng(5 * MB + 1));
}

generateFixtures(__dirname);

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Each workflow film's stated length (`seconds` in lib/workflow-demo.ts, shown on its card) must match
// its mp4 in public/ within one second, so a recut cannot leave the card wrong. The length is read from
// the file's own header (the `mvhd` box), so the test needs no ffprobe.
const { workflowFilms } = await import("../lib/workflow-demo.ts");

const boxes = function* (buffer, start, end) {
  let offset = start;
  while (offset + 8 <= end) {
    let size = buffer.readUInt32BE(offset);
    const type = buffer.toString("latin1", offset + 4, offset + 8);
    let header = 8;
    if (size === 1) {
      size = Number(buffer.readBigUInt64BE(offset + 8));
      header = 16;
    } else if (size === 0) {
      size = end - offset;
    }
    assert.ok(size >= header && offset + size <= end, `box ${type} at ${offset} fits`);
    yield { type, start: offset + header, end: offset + size };
    offset += size;
  }
};

const mp4Seconds = (file) => {
  const buffer = readFileSync(file);
  const moov = [...boxes(buffer, 0, buffer.length)].find((box) => box.type === "moov");
  assert.ok(moov, `${file} has a moov box`);
  const mvhd = [...boxes(buffer, moov.start, moov.end)].find((box) => box.type === "mvhd");
  assert.ok(mvhd, `${file} has an mvhd box`);
  const version = buffer.readUInt8(mvhd.start);
  const timescale = buffer.readUInt32BE(mvhd.start + (version === 1 ? 20 : 12));
  const duration =
    version === 1
      ? Number(buffer.readBigUInt64BE(mvhd.start + 24))
      : buffer.readUInt32BE(mvhd.start + 16);
  assert.ok(timescale > 0, `${file} timescale`);
  return duration / timescale;
};

test("there are films to check", () => {
  assert.ok(workflowFilms.length > 0);
});

for (const film of workflowFilms) {
  test(`${film.slug}: the card's length matches the film within one second`, () => {
    const file = new URL(`../public${film.src}`, import.meta.url);
    const seconds = mp4Seconds(file);
    assert.ok(
      Math.abs(seconds - film.seconds) < 1,
      `${film.src} is ${seconds.toFixed(2)} s; the card says ${film.seconds} s`,
    );
  });
}

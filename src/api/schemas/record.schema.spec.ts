import { RecordSchema } from './record.schema';

describe('RecordSchema', () => {
  it('should define record identity and search indexes', () => {
    expect(RecordSchema.indexes()).toEqual(
      expect.arrayContaining([
        [
          { artist: 1, album: 1, format: 1 },
          expect.objectContaining({ unique: true }),
        ],
        [{ album: 1 }, expect.any(Object)],
        [{ format: 1 }, expect.any(Object)],
        [{ category: 1 }, expect.any(Object)],
      ]),
    );
  });
});

import { MusicBrainzService } from './musicbrainz.service';

describe('MusicBrainzService', () => {
  let service: MusicBrainzService;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    service = new MusicBrainzService();
    fetchMock = jest.fn();
    global.fetch = fetchMock;
  });

  it('should fetch and parse tracks from MusicBrainz XML', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      text: jest.fn().mockResolvedValue(`
        <metadata>
          <release>
            <medium-list>
              <medium>
                <track-list>
                  <track>
                    <position>1</position>
                    <length>259000</length>
                    <recording>
                      <title>Come Together</title>
                    </recording>
                  </track>
                  <track>
                    <number>2</number>
                    <length>182000</length>
                    <recording>
                      <title>Something &amp; More</title>
                    </recording>
                  </track>
                </track-list>
              </medium>
            </medium-list>
          </release>
        </metadata>
      `),
    });

    const result = await service.fetchTracklist(
      'b10bbbfc-cf9e-42e0-be17-e2c3e1d2600d',
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://musicbrainz.org/ws/2/release/b10bbbfc-cf9e-42e0-be17-e2c3e1d2600d?inc=recordings&fmt=xml',
      expect.objectContaining({
        headers: expect.objectContaining({
          'User-Agent': expect.any(String),
        }),
      }),
    );
    expect(result).toEqual([
      {
        position: '1',
        title: 'Come Together',
        length: 259000,
      },
      {
        position: '2',
        title: 'Something & More',
        length: 182000,
      },
    ]);
  });

  it('should return an empty tracklist when no mbid is provided', async () => {
    await expect(service.fetchTracklist()).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('should return an empty tracklist when MusicBrainz rejects the mbid', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
    });

    await expect(service.fetchTracklist('invalid-mbid')).resolves.toEqual([]);
  });
});

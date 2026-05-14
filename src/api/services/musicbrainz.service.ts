import { Injectable } from '@nestjs/common';
import { Track } from '../schemas/record.schema';

@Injectable()
export class MusicBrainzService {
  private readonly baseUrl = 'https://musicbrainz.org/ws/2/release';

  async fetchTracklist(mbid?: string): Promise<Track[]> {
    if (!mbid) {
      return [];
    }

    const response = await fetch(
      `${this.baseUrl}/${encodeURIComponent(mbid)}?inc=recordings&fmt=xml`,
      {
        headers: {
          'User-Agent': 'BrokenRecordStore/1.0 (record-store-api)',
        },
      },
    );

    if (!response.ok) {
      return [];
    }

    return this.parseTracklist(await response.text());
  }

  private parseTracklist(xml: string): Track[] {
    const trackMatches = xml.match(/<track(?:\s[^>]*)?>[\s\S]*?<\/track>/g);

    if (!trackMatches) {
      return [];
    }

    return trackMatches
      .map((trackXml): Track | undefined => {
        const recordingXml = this.extractTagValue(trackXml, 'recording');
        const title =
          this.extractTagValue(recordingXml || trackXml, 'title') ||
          this.extractTagValue(trackXml, 'title');

        if (!title) {
          return undefined;
        }

        const length = Number(this.extractTagValue(trackXml, 'length'));

        return {
          position:
            this.extractTagValue(trackXml, 'position') ||
            this.extractTagValue(trackXml, 'number'),
          title,
          length: Number.isFinite(length) ? length : undefined,
        };
      })
      .filter((track): track is Track => Boolean(track));
  }

  private extractTagValue(xml: string, tagName: string): string | undefined {
    const match = xml.match(
      new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`),
    );

    return match ? this.decodeXml(match[1].trim()) : undefined;
  }

  private decodeXml(value: string): string {
    return value
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }
}

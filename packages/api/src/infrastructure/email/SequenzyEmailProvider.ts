import { EmailData, ExtendedEmailProvider } from './EmailProvider';

const SEQUENZY_SEND_URL = 'https://api.sequenzy.com/api/v1/transactional/send';

export class SequenzyEmailProvider implements ExtendedEmailProvider {
  private readonly apiKey: string;
  private readonly defaultFrom: string;

  constructor(apiKey: string, defaultFrom: string) {
    this.apiKey = apiKey;
    this.defaultFrom = defaultFrom;
  }

  async send(to: string, subject: string, html: string): Promise<void> {
    await this.sendExtended({ to, subject, html });
  }

  async sendExtended(data: EmailData): Promise<void> {
    const response = await fetch(SEQUENZY_SEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: data.from || this.defaultFrom,
        to: data.to,
        subject: data.subject,
        body: data.html,
      }),
    });

    const payload = (await response.json().catch(() => null)) as {
      success?: boolean;
      error?: string;
    } | null;

    if (!response.ok || payload?.success === false) {
      const detail = payload?.error || response.statusText || 'Unknown error';
      throw new Error(`Sequenzy email send failed (${response.status}): ${detail}`);
    }
  }
}

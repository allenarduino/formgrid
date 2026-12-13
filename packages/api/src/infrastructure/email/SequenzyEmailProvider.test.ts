import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { SequenzyEmailProvider } from './SequenzyEmailProvider';

describe('SequenzyEmailProvider', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('sends transactional email payload via Sequenzy API', async () => {
    let url = '';
    let init: RequestInit | undefined;
    globalThis.fetch = (async (input: string | URL | Request, opts?: RequestInit) => {
      url = String(input);
      init = opts;
      return new Response(JSON.stringify({ success: true, emailSendId: 'send_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const provider = new SequenzyEmailProvider('seq_live_test', 'noreply@example.com');
    await provider.send('user@example.com', 'Submission', '<p>Hello</p>');

    assert.equal(url, 'https://api.sequenzy.com/api/v1/transactional/send');
    assert.equal((init?.headers as Record<string, string> | undefined)?.Authorization, 'Bearer seq_live_test');
    assert.deepEqual(JSON.parse(String(init?.body)), {
      from: 'noreply@example.com',
      to: 'user@example.com',
      subject: 'Submission',
      body: '<p>Hello</p>',
    });
  });

  it('throws on API error without leaking API key', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const provider = new SequenzyEmailProvider('seq_live_secret_value', 'noreply@example.com');
    await assert.rejects(
      () => provider.send('user@example.com', 'Submission', '<p>Hello</p>'),
      (err: Error) => {
        assert.match(err.message, /401/);
        assert.ok(!err.message.includes('seq_live_secret_value'));
        return true;
      },
    );
  });
});

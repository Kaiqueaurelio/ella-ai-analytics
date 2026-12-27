import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('api honesta', () => {
  it('sem token, getCurrentUser é null sem chamar a rede', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.getCurrentUser()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('backend fora do ar vira erro, nunca resposta pronta', async () => {
    store.set('ella_token', 'token-de-teste');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('network')));
    const onToken = vi.fn();
    const onDone = vi.fn();
    const error = await new Promise<string>((resolve) => {
      api.sendMessageStream({ content: 'oi' }, onToken, (err) => resolve(err), onDone);
    });
    expect(error).toContain('Não consegui falar com o servidor');
    expect(onToken).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('stream SSE real entrega tokens e conclui com o id do servidor', async () => {
    store.set('ella_token', 'token-de-teste');
    const sse = [
      'data: {"type":"start","conversation_id":"conv-1"}',
      'data: {"type":"token","token":"Olá"}',
      'data: {"type":"token","token":", Kaique!"}',
      'data: {"type":"done","conversation_id":"conv-1"}',
      '',
    ].join('\n');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }),
      ),
    );
    const tokens: string[] = [];
    const doneId = await new Promise<string>((resolve, reject) => {
      api.sendMessageStream(
        { content: 'oi', model: 'z-ai/glm-5.3-flash' },
        (t) => tokens.push(t),
        (err) => reject(new Error(err)),
        resolve,
      );
    });
    expect(tokens.join('')).toBe('Olá, Kaique!');
    expect(doneId).toBe('conv-1');
  });

  it('erro do servidor no stream é reportado com a conversa', async () => {
    store.set('ella_token', 'token-de-teste');
    const sse = [
      'data: {"type":"start","conversation_id":"conv-2"}',
      'data: {"type":"error","error":"Limite gratuito da NVIDIA atingido.","conversation_id":"conv-2"}',
      '',
    ].join('\n');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(sse, { status: 200 })));
    const result = await new Promise<{ err: string; id?: string }>((resolve) => {
      api.sendMessageStream({ content: 'oi' }, () => {}, (err, id) => resolve({ err, id }), () => {});
    });
    expect(result.err).toContain('Limite gratuito');
    expect(result.id).toBe('conv-2');
  });

  it('envia IDs estáveis de conversa e turno para repetir sem duplicar', async () => {
    store.set('ella_token', 'token-de-teste');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('data: {"type":"done","conversation_id":"conv-fixa"}\n\n', { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    await new Promise<void>((resolve, reject) => {
      api.sendMessageStream(
        {
          conversation_id: 'conv-fixa',
          client_turn_id: 'turno-fixo',
          content: 'oi',
          regenerate: false,
        },
        () => {},
        (err) => reject(new Error(err)),
        () => resolve(),
      );
    });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.conversation_id).toBe('conv-fixa');
    expect(body.client_turn_id).toBe('turno-fixo');
    expect(body.regenerate).toBe(false);
  });

  it('401 limpa a sessão local', async () => {
    store.set('ella_token', 'expirado');
    store.set('ella_user', '{"id":"1"}');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Sessão inválida ou expirada.', { status: 401 })),
    );
    await expect(api.getCurrentUser()).resolves.toBeNull();
    expect(store.has('ella_token')).toBe(false);
    expect(store.has('ella_user')).toBe(false);
  });
});

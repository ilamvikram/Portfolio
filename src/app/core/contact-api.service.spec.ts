import { TestBed } from '@angular/core/testing';
import { ContactApiService } from './contact-api.service';

describe('ContactApiService', () => {
  const payload = { name: 'Priya', email: '', message: 'Hello', website: '' };
  let service: ContactApiService;

  beforeEach(() => {
    service = TestBed.inject(ContactApiService);
  });

  it('posts JSON to /api/contact and resolves true on success', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.resolveTo(new Response('{"ok":true}', { status: 200 }));
    expect(await service.send(payload)).toBeTrue();
    const [url, init] = fetchSpy.calls.mostRecent().args as [string, RequestInit];
    expect(url).toBe('/api/contact');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(payload);
  });

  it('resolves false when the server answers with an error', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response('{}', { status: 502 }));
    expect(await service.send(payload)).toBeFalse();
  });

  it('resolves false when the network fails', async () => {
    spyOn(window, 'fetch').and.rejectWith(new TypeError('offline'));
    expect(await service.send(payload)).toBeFalse();
  });
});

import { Injectable } from '@angular/core';

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  /** honeypot, must stay empty */
  website: string;
}

/** Talks to the serverless function in /api/contact (see api/contact.js). */
@Injectable({ providedIn: 'root' })
export class ContactApiService {
  /** Resolves true when the server accepted the message, false on any failure. */
  async send(payload: ContactPayload): Promise<boolean> {
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

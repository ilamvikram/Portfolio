import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContactApiService } from '../../core/contact-api.service';
import { WA_NUMBER } from '../../core/whatsapp.service';
import { ContactComponent } from './contact.component';

describe('ContactComponent', () => {
  let fixture: ComponentFixture<ContactComponent>;
  let component: ContactComponent;
  let send: jasmine.Spy;

  const submit = async () => {
    const form: HTMLFormElement = fixture.nativeElement.querySelector('#contact-form');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const status = () => (fixture.nativeElement.querySelector('#form-status') as HTMLElement).textContent ?? '';

  beforeEach(() => {
    send = jasmine.createSpy('send').and.resolveTo(true);
    TestBed.configureTestingModule({ providers: [{ provide: ContactApiService, useValue: { send } }] });
    fixture = TestBed.createComponent(ContactComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('has a Submit button', () => {
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('#wa-send');
    expect(btn.textContent).toContain('Submit');
    expect(btn.type).toBe('submit');
  });

  it('does not send when name or message is empty', async () => {
    await submit();
    expect(send).not.toHaveBeenCalled();
    expect(component.status()).toBe('missing');
    expect(status()).toContain('Please add your name');
  });

  it('sends the message to the server and clears the form', async () => {
    component.name.set(' Priya ');
    component.email.set('priya@example.com');
    component.message.set(' Need an Angular dev ');
    await submit();
    expect(send).toHaveBeenCalledOnceWith({
      name: 'Priya',
      email: 'priya@example.com',
      message: 'Need an Angular dev',
      website: '',
    });
    expect(component.status()).toBe('sent');
    expect(status()).toContain('Message sent');
    expect(component.name()).toBe('');
    expect(component.message()).toBe('');
  });

  it('offers a WhatsApp link with the message when automatic sending fails', async () => {
    send.and.resolveTo(false);
    component.name.set('Priya');
    component.message.set('Hello there');
    await submit();
    expect(component.status()).toBe('failed');
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('#form-status a');
    expect(link.href).toContain(`https://wa.me/${WA_NUMBER}?text=`);
    expect(decodeURIComponent(link.href)).toContain('Hello there');
    // what the visitor typed is kept so nothing is lost
    expect(component.message()).toBe('Hello there');
  });

  it('ignores a second submit while the first one is still sending', async () => {
    let finish!: (v: boolean) => void;
    send.and.returnValue(new Promise<boolean>((r) => (finish = r)));
    component.name.set('Priya');
    component.message.set('Hello');
    const first = component.submit(new Event('submit'));
    await component.submit(new Event('submit'));
    expect(send).toHaveBeenCalledTimes(1);
    finish(true);
    await first;
    expect(component.status()).toBe('sent');
  });
});

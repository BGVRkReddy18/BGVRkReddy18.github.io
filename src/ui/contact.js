import { EMAIL } from '../state.js';

/*
 * Contact form delivery.
 * Paste your Formspree endpoint here (https://formspree.io → New form) to receive
 * messages directly. While empty, the form opens the visitor's mail app instead.
 */
const FORM_ENDPOINT = 'https://formspree.io/f/xpprqvdn';

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

export async function copyEmail(button) {
  try {
    await navigator.clipboard.writeText(EMAIL);
    toast('Email copied to clipboard ✓');
    if (button) {
      const label = button.querySelector('span');
      button.classList.add('is-copied');
      if (label) label.textContent = 'Copied';
      setTimeout(() => {
        button.classList.remove('is-copied');
        if (label) label.textContent = 'Copy';
      }, 2000);
    }
  } catch {
    window.location.href = `mailto:${EMAIL}`;
  }
}

export function initContact() {
  document.querySelectorAll('[data-copy-email]').forEach((btn) =>
    btn.addEventListener('click', () => copyEmail(btn))
  );

  const form = document.getElementById('contact-form');
  if (!form) return;
  const note = document.getElementById('form-note');
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit.querySelector('.btn-label');

  form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let valid = true;
    form.querySelectorAll('input, textarea').forEach((field) => {
      const ok = field.checkValidity() && field.value.trim() !== '';
      field.closest('.field').classList.toggle('is-invalid', !ok);
      if (!ok) valid = false;
    });
    if (!valid) {
      note.textContent = 'Please fill in every field with a valid email.';
      form.querySelector('.is-invalid input, .is-invalid textarea')?.focus();
      return;
    }

    const data = new FormData(form);

    if (!FORM_ENDPOINT) {
      const subject = encodeURIComponent(`Portfolio enquiry from ${data.get('name')}`);
      const body = encodeURIComponent(`${data.get('message')}\n\n— ${data.get('name')} (${data.get('email')})`);
      window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
      note.textContent = 'Opening your email app…';
      return;
    }

    submit.disabled = true;
    submitLabel.textContent = 'Sending…';
    note.textContent = '';
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      note.textContent = "Thanks — your message is on its way. I'll reply soon.";
      toast('Message sent ✓');
    } catch {
      note.textContent = `Something went wrong. Please email me directly at ${EMAIL}.`;
    } finally {
      submit.disabled = false;
      submitLabel.textContent = 'Send message';
    }
  });
}

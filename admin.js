// المفتاح بينحفظ على جهاز الأدمن بس، وGitHub هو اللي بيتحقق منه.
const API = 'https://api.github.com/repos/0Ahmad0/layali-aden/contents/prices.json';
const KEY = 'layali-token';
const $ = (id) => document.getElementById(id);
const say = (text) => { $('msg').textContent = text; };

const encode = (obj) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj, null, 2) + '\n')));
const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0))));
console.assert(decode(encode({ a: '٧٥ ألف' })).a === '٧٥ ألف', 'encode/decode');

async function api(options = {}) {
  const res = await fetch(API, {
    cache: 'no-store',
    ...options,
    headers: { Authorization: `Bearer ${localStorage.getItem(KEY)}`, Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status });
  return res.json();
}

function explain(e) {
  if (e.status === 401) return 'المفتاح غلط أو خلصت مدته. اعمل مفتاح جديد.';
  if (e.status === 403 || e.status === 404) return 'المفتاح ما عنده صلاحية. تأكد من اختيار layali-aden وContents: Read and write.';
  if (e.status === 409) return 'الأسعار تغيّرت من جهاز تاني. حدّث الصفحة وجرّب مرة تانية.';
  return 'ما زبط الاتصال. تأكد من النت وجرّب مرة تانية.';
}

function show(id) {
  $('login').hidden = id !== 'login';
  $('editor').hidden = id !== 'editor';
}

let sha;
async function open() {
  if (!localStorage.getItem(KEY)) return show('login');
  say('عم حمّل الأسعار...');
  try {
    const [file, html] = await Promise.all([api(), fetch('index.html', { cache: 'no-cache' }).then((r) => r.text())]);
    sha = file.sha;
    const prices = decode(file.content);
    // الأصناف بتنقرا من صفحة الموقع نفسها، فما في لائحة تانية لازم تتحدّث
    const dishes = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('[data-price]');
    $('rows').replaceChildren(...[...dishes].map((li) => {
      const dish = li.closest('.dish'), size = li === dish ? '' : ` (${li.textContent})`;
      const label = document.createElement('label'), img = new Image(64, 64), input = document.createElement('input');
      img.src = dish.querySelector('img').getAttribute('src');
      img.alt = '';
      input.name = li.dataset.price;
      input.value = prices[li.dataset.price] || '';
      input.maxLength = 40;
      input.autocomplete = 'off';
      label.append(img, dish.querySelector('h3').textContent + size, input);
      return label;
    }));
    say('');
    show('editor');
  } catch (e) {
    if (e.status) localStorage.removeItem(KEY);
    show('login');
    say(explain(e));
  }
}

$('login').addEventListener('submit', (e) => {
  e.preventDefault();
  localStorage.setItem(KEY, $('token').value.trim());
  $('token').value = '';
  open();
});

$('editor').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = e.submitter;
  button.disabled = true;
  say('عم احفظ...');
  const prices = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()]));
  try {
    const saved = await api({ method: 'PUT', body: JSON.stringify({ message: 'Update prices', content: encode(prices), sha }) });
    sha = saved.content.sha;
    say('انحفظت. بتبيّن عالموقع خلال دقيقة أو دقيقتين.');
  } catch (err) {
    say(explain(err));
  }
  button.disabled = false;
});

$('logout').addEventListener('click', () => {
  localStorage.removeItem(KEY);
  show('login');
  say('طلعت. المفتاح انمسح من هالجهاز.');
});

open();

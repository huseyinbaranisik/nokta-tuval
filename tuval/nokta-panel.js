// Tuvalin istek kutusu. Sayfa ne olursa olsun bu kutu altta durur.
// Shadow DOM içinde: sayfanın kendi stilleri bozamaz.
(() => {
  // document.write sonrası window aynı kalır, o yüzden bayrak değil DOM'a bak
  if (document.getElementById('nokta-panel')) return;

  const host = document.createElement('div');
  host.id = 'nokta-panel';
  // body'nin dışına: sayfanın düzenine (grid, flex) karışmasın
  document.documentElement.appendChild(host);
  const root = host.attachShadow({ mode: 'open' });

  root.innerHTML = `
    <style>
      :host { all: initial; }
      form {
        position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%);
        z-index: 2147483647; display: flex; gap: 8px; align-items: center;
        width: min(560px, calc(100vw - 32px)); box-sizing: border-box;
        padding: 6px 6px 6px 16px; border-radius: 999px;
        background: rgba(255,255,255,.92); backdrop-filter: blur(8px);
        border: 1px solid rgba(0,0,0,.12); box-shadow: 0 6px 24px rgba(0,0,0,.12);
        font: 15px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #111;
      }
      input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; color: inherit; }
      button {
        border: 0; border-radius: 999px; padding: 8px 16px; cursor: pointer;
        background: #111; color: #fff; font: inherit; white-space: nowrap;
      }
      button:disabled { opacity: .5; cursor: default; }
      .msg {
        position: fixed; left: 50%; bottom: 76px; transform: translateX(-50%);
        z-index: 2147483647; max-width: min(560px, calc(100vw - 32px));
        padding: 6px 14px; border-radius: 10px; background: #111; color: #fff;
        font: 13px/1.4 system-ui, sans-serif; text-align: center;
      }
      .msg[hidden] { display: none; }
      .msg a { color: #9cf; }
    </style>
    <div class="msg" hidden></div>
    <form>
      <input name="istek" autocomplete="off" placeholder="Bu sayfaya ne olsun?" aria-label="İstek" />
      <button type="submit">Büyüt</button>
    </form>`;

  const form = root.querySelector('form');
  const input = root.querySelector('input');
  const button = root.querySelector('button');
  const msg = root.querySelector('.msg');

  const show = (html, ms) => {
    msg.innerHTML = html;
    msg.hidden = false;
    clearTimeout(show.t);
    if (ms) show.t = setTimeout(() => (msg.hidden = true), ms);
  };

  const last = sessionStorage.getItem('nokta-son');
  if (last) {
    sessionStorage.removeItem('nokta-son');
    show(last, 6000);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const istek = input.value.trim();
    if (!istek) return;

    let sifre = localStorage.getItem('nokta-sifre') || '';

    button.disabled = input.disabled = true;
    show('Büyüyor… (biraz sürebilir)');
    try {
      const gonder = () =>
        fetch('/api/grow', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ istek, sifre }),
        });
      let res = await gonder();
      let data = await res.json().catch(() => ({}));
      if (res.status === 401 && data.sifreGerekli) {
        localStorage.removeItem('nokta-sifre');
        sifre = prompt('Tuval şifresi:') || '';
        if (!sifre) throw new Error('Şifre girilmedi.');
        res = await gonder();
        data = await res.json().catch(() => ({}));
      }
      if (!res.ok) throw new Error(data.hata || `Hata ${res.status}`);

      if (sifre) localStorage.setItem('nokta-sifre', sifre);
      sessionStorage.setItem('nokta-son', 'Büyüdü ✓');
      document.open();
      document.write(data.html);
      document.close();
    } catch (err) {
      show(String(err.message || err), 8000);
      button.disabled = input.disabled = false;
      input.focus();
    }
  });
})();

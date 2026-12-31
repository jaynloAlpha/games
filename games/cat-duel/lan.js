// Room invitations and connection lifetime. The server assigns seats and advances the fight.
class LanRoom {
  constructor(onState, onFrame, onLeave) {
    const get = this.get = id => document.getElementById(id);
    this.onState = onState;
    this.onFrame = onFrame;
    this.onLeave = onLeave;
    this.panel = get('lobby');
    this.field = get('code');
    this.socket = null;
    this.state = null;
    this.seat = 0;
    get('lan').onclick = () => this.open();
    get('leave').onclick = () => this.close();
    get('create').onclick = () => this.connect();
    get('join').onsubmit = e => {
      e.preventDefault();
      if (/^[0-9]{4}$/.test(this.field.value)) this.connect(this.field.value);
    };
    this.field.oninput = () => {
      this.field.value = this.field.value.replace(/[^0-9]/g, '').slice(0, 4);
      get('enter').disabled = this.field.value.length !== 4;
    };
    get('cycle').onclick = () => {
      this.addressIndex = (this.addressIndex + 1) % this.invites.length;
      this.drawQR();
    };
    get('address').onclick = e => e.target.select();
    get('copy').onclick = () => this.copy();
    window.addEventListener('pagehide', () => { if (this.socket) this.close(); });
  }

  init() {
    const room = /^#join=([0-9]{4})$/.exec(location.hash);
    if (location.protocol !== 'file:' && (room || location.hash === '#host')) this.connect(room?.[1]);
  }

  get paired() { return this.state !== null; }
  get playing() { return ['play', 'paused', 'result'].includes(this.state?.phase); }

  panelView(view, title, status, kind = '') {
    const get = this.get;
    this.panel.hidden = false;
    this.panel.dataset.status = kind;
    get('roomTitle').textContent = title;
    get('roomStatus').textContent = status;
    get('menu').hidden = get('sound').hidden = true;
    for (const id of ['entry', 'invite', 'launcher']) get(id).hidden = id !== view;
  }

  open(error = '') {
    this.field.value = this.room || '';
    this.field.oninput();
    if (location.protocol === 'file:') {
      this.panelView('launcher', '局域网对战', '联机需要先启动房间服务');
    } else {
      this.panelView('entry', '局域网对战', error || '两台设备连同一个 Wi-Fi，房主创建房间', error ? 'error' : '');
      this.get('create').focus({ preventScroll: true });
    }
  }

  close() {
    clearInterval(this.watch);
    this.get('reconnecting').hidden = true;
    const socket = this.socket;
    this.socket = null;
    this.state = null;
    socket?.close();
    this.panel.hidden = true;
    this.get('sound').hidden = false;
    if (/^#(join=\d{4}|host)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    this.onLeave();
  }

  fail(error) {
    const localPage = ['localhost','127.0.0.1'].includes(location.hostname);
    const needsLauncher = localPage && !this.accepted;
    this.close();
    if (needsLauncher) {
      this.panelView('launcher', '局域网对战', '当前页面没有启动联机服务', 'error');
    } else {
      this.open(error);
    }
  }

  send(type, fields) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify({ type, ...fields }));
  }

  connect(room) {
    if (this.socket) return;
    this.room = room;
    this.seat = room ? 1 : 0;
    this.accepted = false;
    this.panelView('', '局域网对战', room ? '正在加入房间 ' + room : '正在创建房间…', 'wait');
    const url = new URL('/api/cat-duel/ws', location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (room) url.searchParams.set('room', room);
    const socket = this.socket = new WebSocket(url);
    let last = performance.now();
    const warning = this.get('reconnecting');
    this.watch = setInterval(() => {
      const silent = performance.now() - last;
      if (silent > 8000) this.fail('连接超时，请检查网络后重试');
      else if (silent > (this.state?.phase === 'play' ? 1200 : 4200)) warning.hidden = false;
    }, 400);
    socket.onopen = () => { if (socket === this.socket) this.accepted = true; };
    socket.onclose = () => {
      if (socket === this.socket) this.fail('连接已断开，请检查网络后重试');
    };
    socket.onmessage = e => {
      if (socket !== this.socket) return;
      last = performance.now();
      if (!warning.hidden) warning.hidden = true;
      const data = JSON.parse(e.data);
      if (data.ping) return this.send('pong');
      if (data.error) {
        const errors = {
          missing: '找不到房间，请核对房号和房主地址', full: '房间已满，请换个房号',
          busy: '房间已满，请稍后再试', closed: '房主已离开，房间已关闭'
        };
        return this.fail(errors[data.error] || '连接失败，请重试');
      }
      if (Array.isArray(data)) return this.onFrame(data);
      if (data.invites) {
        this.invites = data.invites;
        this.addressIndex = 0;
        this.get('number').textContent = data.code;
        if (!this.invites.length) {
          this.close();
          this.panelView('launcher', '无法邀请朋友', '请连上局域网，并确认服务允许局域网连接', 'error');
          return;
        }
        this.invitation(false);
      } else if (data.phase === 'waiting') {
        this.state = null;
        this.onLeave();
        this.invitation(true);
      } else {
        this.panel.hidden = true;
        this.get('sound').hidden = false;
        const previous = this.state;
        this.state = data;
        this.onState(data, previous);
      }
    };
  }

  invitation(left) {
    this.panelView('invite', '房间已创建', left ? '对方已离开，可用原链接重新加入' : '等待朋友加入 · 1 / 2', left ? 'error' : 'wait');
    this.drawQR();
  }

  drawQR() {
    const get = this.get;
    const {url, pixels} = this.invites[this.addressIndex];
    get('cycle').hidden = this.invites.length < 2;
    get('copy').textContent = '复制链接';
    get('address').value = url.slice(7);
    const canvas = get('qr');
    const n = Math.sqrt(pixels.length);
    const unit = 10;
    canvas.width = canvas.height = (n + 8) * unit;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1c1020';
    for (let i = 0; i < pixels.length; i++) {
      if (pixels[i] === '1') ctx.fillRect((i % n + 4) * unit, (Math.floor(i / n) + 4) * unit, unit, unit);
    }
  }

  async copy() {
    const get = this.get;
    const url = this.invites[this.addressIndex].url;
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      // Private HTTP addresses often lack the asynchronous clipboard API.
      const field = get('address');
      field.value = url;
      field.select();
      ok = document.execCommand('copy');
      if (ok) field.value = url.slice(7);
    }
    get('copy').textContent = ok ? '已复制 ✓' : '请手动复制';
    clearTimeout(this.notice);
    this.notice = setTimeout(() => { get('copy').textContent = '复制链接'; }, 2000);
  }
}

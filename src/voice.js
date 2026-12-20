'use strict';
// Satu koneksi audio per lawan bicara. Obrolan teks tetap berfungsi tanpa WebRTC.
class RoomVoice {
  constructor(send, draw, notice, muted) {
    this.send = send;
    this.draw = draw;
    this.notice = notice;
    this.muted = muted;
    this.peers = new Map();
    this.failures = 0;
    this.available = !!(window.isSecureContext && window.RTCPeerConnection && window.MediaStream);
  }
  id() {
    return Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join(
      '',
    );
  }
  async join() {
    if (!this.available || this.call) return;
    const call = (this.call = this.id());
    this.draw();
    try {
      const result = await this.send({ op: 'join', call });
      if (this.call !== call) return;
      this.ice = result.ice || [];
      if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
        this.ice.push({ urls: 'stun:stun.cloudflare.com:3478' });
      this.active = true;
      sound.conversation(true);
      this.sync(this.view);
      this.draw();
      if (!this.active) return;
      this.timer = setInterval(async () => {
        try {
          await this.send({ op: 'pulse', call });
          if (this.call === call) this.failures = 0;
        } catch {
          if (this.call === call && ++this.failures >= 2) {
            this.stop();
            this.notice('Koneksi suara terputus. Gabung lagi saat jaringan stabil.');
          }
        }
      }, 14000);
    } catch (err) {
      if (this.call === call) {
        this.stop();
        this.notice(err.message);
      }
    }
  }
  stop(notify = false) {
    const call = this.call;
    if (!call) return;
    this.active = this.pending = false;
    this.call = null;
    this.failures = 0;
    clearInterval(this.timer);
    this.release();
    for (const peer of this.peers.values()) this.drop(peer);
    sound.conversation(false);
    this.draw();
    if (notify) this.send({ op: 'leave', call }).catch(() => {});
  }
  release() {
    this.track?.stop();
    this.track = null;
    for (const p of this.peers.values()) p.sender?.replaceTrack(null).catch(() => {});
  }
  async mic() {
    const call = this.call;
    if (!this.active || (this.pending && !this.track)) return;
    if (this.track) {
      this.release();
      this.draw();
      this.send({ op: 'mic', call, mic: false }).catch(() => {});
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return this.notice('Peramban ini tidak mendukung mikrofon.');
    this.pending = true;
    this.draw();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (call !== this.call || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const track = (this.track = stream.getAudioTracks()[0]);
      this.draw();
      track.onended = () => {
        if (this.track !== track) return;
        this.release();
        this.draw();
        this.send({ op: 'mic', call, mic: false }).catch(() => {});
        this.notice('Mikrofon terputus.');
      };
      await Promise.all([...this.peers.values()].map((p) => p.sender?.replaceTrack(track)));
      if (this.track === track) {
        await this.send({ op: 'mic', call, mic: true });
        if (!this.track && this.call === call) this.send({ op: 'mic', call, mic: false }).catch(() => {});
      }
    } catch (err) {
      if (call !== this.call) return;
      this.release();
      this.notice(
        err.name === 'NotAllowedError'
          ? 'Mikrofon belum diizinkan. Kamu masih bisa mendengarkan.'
          : err.name === 'NotFoundError'
            ? 'Mikrofon tidak ditemukan.'
            : 'Mikrofon gagal menyala. Periksa koneksi dan izin perangkat.',
      );
    } finally {
      if (call === this.call) {
        this.pending = false;
        this.draw();
      }
    }
  }
  async play(p) {
    if (!p.audio.srcObject) return;
    try {
      await p.audio.play();
      p.blocked = false;
    } catch {
      p.blocked = true;
    }
    if (this.peers.get(p.id) === p) this.draw();
  }
  audioSettings() {
    for (const p of this.peers.values()) p.audio.muted = this.muted.has(p.id);
  }
  drop(p) {
    this.peers.delete(p.id);
    clearTimeout(p.timer);
    p.pc.ontrack = p.pc.onconnectionstatechange = p.pc.oniceconnectionstatechange = null;
    p.pc.close();
    p.audio.pause();
    p.audio.srcObject = null;
    p.audio.remove();
  }
  // Tunggu kandidat ICE terkumpul agar satu sesi cukup dengan dua pesan SDP.
  async describe(p, type) {
    const pc = p.pc;
    await pc.setLocalDescription(type === 'offer' ? await pc.createOffer() : await pc.createAnswer());
    if (pc.iceGatheringState !== 'complete')
      await new Promise((done) => {
        const finish = () => {
          clearTimeout(timer);
          pc.onicegatheringstatechange = null;
          done();
        };
        const timer = setTimeout(finish, 3200);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') finish();
        };
      });
    if (this.peers.get(p.id) !== p) return;
    if (!/^a=candidate:/m.test(pc.localDescription.sdp)) {
      this.notice('Jaringan ini membatasi suara. Coba jaringan lain atau gunakan chat teks.');
      throw Error('Tidak ada jalur WebRTC.');
    }
    await this.send({
      op: 'signal',
      call: this.call,
      to: p.id,
      dest: p.call,
      attempt: p.attempt,
      type,
      sdp: pc.localDescription.sdp,
    });
  }
  async connect(other, offer, retry = 0) {
    const { id, call } = other;
    const pc = new RTCPeerConnection({ iceServers: this.ice });
    const audio = document.createElement('audio');
    audio.setAttribute('playsinline', '');
    audio.hidden = true;
    audio.muted = this.muted.has(id);
    document.body.append(audio);
    const p = { id, call, pc, audio, attempt: offer?.attempt || this.id(), status: 'Menghubungkan' };
    this.peers.set(id, p);
    const current = () => this.peers.get(id) === p;
    const failed = () => {
      if (!current() || p.failed) return;
      clearTimeout(p.timer);
      p.failed = true;
      p.status = 'Terputus';
      if (!offer && retry >= 2) this.notice('Suara belum tersambung. Coba keluar suara lalu gabung lagi.');
      if (!offer && retry < 2) {
        p.status = 'Mencoba lagi';
        p.timer = setTimeout(() => {
          if (!current()) return;
          this.drop(p);
          this.connect(other, null, retry + 1).catch(() => this.notice('Gagal menyambung suara.'));
        }, 1500);
      }
      this.draw();
    };
    p.fail = failed;
    p.timer = setTimeout(failed, 18000);
    const state = () => {
      if (!current()) return;
      const status = pc.connectionState || pc.iceConnectionState;
      if (['connected', 'completed'].includes(status)) {
        p.failed = false;
        clearTimeout(p.timer);
        p.status = 'Terhubung';
      } else if (status === 'failed') failed();
      else if (status === 'disconnected') {
        clearTimeout(p.timer);
        p.status = 'Terputus';
        p.timer = setTimeout(failed, 5000);
      }
      this.draw();
    };
    pc.oniceconnectionstatechange = pc.onconnectionstatechange = state;
    pc.ontrack = (e) => {
      if (!current() || e.track.kind !== 'audio') return;
      audio.srcObject = new MediaStream([e.track]);
      this.play(p);
    };
    try {
      let channel;
      if (offer) {
        await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
        if (!current()) return;
        channel = pc.getTransceivers()[0];
        channel.direction = 'sendrecv';
      } else channel = pc.addTransceiver('audio', { direction: 'sendrecv' });
      p.sender = channel.sender;
      await p.sender.replaceTrack(this.track || null);
      if (current()) await this.describe(p, offer ? 'answer' : 'offer');
    } catch {
      failed();
    }
  }
  sync(view) {
    this.view = view;
    if (!this.active || !view) return;
    const { people, me, links } = view;
    if (people.find((p) => p.id === me)?.call !== this.call) {
      this.stop();
      this.notice('Sesi suara berakhir. Gabung kembali untuk mendengarkan.');
      return;
    }
    for (const p of this.peers.values())
      if (!people.some((u) => u.id === p.id && u.call === p.call)) this.drop(p);
    for (const other of people) {
      if (other.id === me || !other.call) continue;
      const peer = this.peers.get(other.id);
      const link = links.find((l) => l.from === other.id && l.call === other.call && l.dest === this.call);
      // Hanya ID lebih kecil membuat offer, termasuk saat dua pemain masuk bersamaan.
      if (me < other.id) {
        if (!peer) this.connect(other).catch(() => this.notice('Koneksi suara tidak tersedia.'));
        else if (link?.type === 'answer' && link.attempt === peer.attempt && !peer.answered) {
          peer.answered = true;
          peer.pc.setRemoteDescription({ type: 'answer', sdp: link.sdp }).catch(peer.fail);
        }
      } else if (link?.type === 'offer' && peer?.attempt !== link.attempt) {
        if (peer) this.drop(peer);
        this.connect(other, link).catch(() => this.notice('Koneksi suara tidak tersedia.'));
      }
    }
  }
}

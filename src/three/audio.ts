export class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private driftNoiseSrc: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private rainGain: GainNode | null = null;

  private sfxEnabled = true;
  private engineEnabled = true;
  private isStarted = false;
  private sirenPhase = 0;

  public setSettings(sfxEnabled: boolean, engineEnabled: boolean): void {
    this.sfxEnabled = sfxEnabled;
    this.engineEnabled = engineEnabled;
    if (!engineEnabled && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.turboGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    if (!sfxEnabled && this.ctx) {
      this.driftGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.sirenGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.rainGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.isStarted && this.ctx) {
      this.setupSynths();
      this.isStarted = true;
    }
  }

  private setupSynths(): void {
    if (!this.ctx) return;
    // 1. Multi-harmonic Engine + Turbocharger Synth
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const turbo = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    const tGain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    sub.type = 'triangle';
    sub.frequency.value = 27.5;
    turbo.type = 'sine';
    turbo.frequency.value = 1800;

    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.value = 0;
    tGain.gain.value = 0;

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    turbo.connect(tGain);
    tGain.connect(this.ctx.destination);

    osc.start();
    sub.start();
    turbo.start();

    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineFilter = filter;
    this.engineGain = gain;
    this.turboOsc = turbo;
    this.turboGain = tGain;

    // 2. Shared Noise Buffer for Tire Drift Screech & Rain Ambience
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const driftSrc = this.ctx.createBufferSource();
    driftSrc.buffer = buffer;
    driftSrc.loop = true;
    const dFilter = this.ctx.createBiquadFilter();
    dFilter.type = 'bandpass';
    dFilter.frequency.value = 1350;
    dFilter.Q.value = 4.5;
    const dGain = this.ctx.createGain();
    dGain.gain.value = 0;
    driftSrc.connect(dFilter);
    dFilter.connect(dGain);
    dGain.connect(this.ctx.destination);
    driftSrc.start();
    this.driftNoiseSrc = driftSrc;
    this.driftFilter = dFilter;
    this.driftGain = dGain;

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buffer;
    rainSrc.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'lowpass';
    rFilter.frequency.value = 900;
    const rGain = this.ctx.createGain();
    rGain.gain.value = 0;
    rainSrc.connect(rFilter);
    rFilter.connect(rGain);
    rGain.connect(this.ctx.destination);
    rainSrc.start();
    this.rainGain = rGain;

    // 3. Police Siren Synth
    const sOsc = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sOsc.type = 'triangle';
    sOsc.frequency.value = 660;
    sGain.gain.value = 0;
    sOsc.connect(sGain);
    sGain.connect(this.ctx.destination);
    sOsc.start();
    this.sirenOsc = sOsc;
    this.sirenGain = sGain;
  }

  public updateEngine(speedRatio: number, nitroActive: boolean, active: boolean, rpmNorm = 0.5): void {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain || !this.engineFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active || !this.engineEnabled) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.06);
      this.turboGain?.gain.setTargetAtTime(0, now, 0.06);
      return;
    }
    const clamped = Math.max(0, Math.min(1.4, speedRatio));
    const rpmDrive = Math.max(clamped, rpmNorm);
    const baseFreq = 50 + rpmDrive * 145 + (nitroActive ? 42 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(240 + rpmDrive * 1050 + (nitroActive ? 650 : 0), now, 0.05);
    this.engineGain.gain.setTargetAtTime(0.03 + clamped * 0.025, now, 0.06);

    if (this.turboOsc && this.turboGain) {
      this.turboOsc.frequency.setTargetAtTime(1600 + rpmDrive * 2400 + (nitroActive ? 900 : 0), now, 0.06);
      this.turboGain.gain.setTargetAtTime(
        (rpmDrive > 0.55 || nitroActive ? 0.008 : 0.001) + (nitroActive ? 0.006 : 0),
        now,
        0.08,
      );
    }
  }

  public updateEnvironmentLoops(params: {
    active: boolean;
    driftingIntensity: number; // 0..1
    rainRate: number; // 0..1
    wantedLevel: number;
    dt: number;
  }): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (!params.active || !this.sfxEnabled) {
      this.driftGain?.gain.setTargetAtTime(0, now, 0.06);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.06);
      this.rainGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    if (this.driftGain && this.driftFilter) {
      const targetGain = Math.min(0.055, params.driftingIntensity * 0.055);
      this.driftGain.gain.setTargetAtTime(targetGain, now, 0.04);
      this.driftFilter.frequency.setTargetAtTime(1150 + params.driftingIntensity * 550, now, 0.05);
    }

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(params.rainRate * 0.025, now, 0.15);
    }

    if (this.sirenOsc && this.sirenGain) {
      if (params.wantedLevel > 0) {
        this.sirenPhase += params.dt * 2.4;
        const hiLo = Math.sin(this.sirenPhase * Math.PI) > 0 ? 780 : 585;
        this.sirenOsc.frequency.setTargetAtTime(hiLo, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(0.016, now, 0.08);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }
  }

  public playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playClick(): void {
    this.playTone(620, 0.06, 'triangle', 0.05);
  }

  public playGearShift(): void {
    if (!this.sfxEnabled || !this.ctx) return;
    this.playTone(190, 0.08, 'triangle', 0.045);
  }

  public playHorn(): void {
    if (!this.sfxEnabled) return;
    this.playTone(392, 0.14, 'sawtooth', 0.03);
    window.setTimeout(() => this.playTone(493.88, 0.18, 'sawtooth', 0.028), 70);
  }

  public playRepair(): void {
    if (!this.sfxEnabled) return;
    this.playTone(523, 0.14, 'sine', 0.06);
    window.setTimeout(() => this.playTone(784, 0.22, 'triangle', 0.06), 100);
  }

  public playCountdown(go: boolean): void {
    this.playTone(go ? 880 : 440, go ? 0.32 : 0.16, 'square', 0.06);
  }

  public playBoostPad(): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.25);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playCollision(intensity: number): void {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.2);
    gain.gain.setValueAtTime(0.08 + intensity * 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playFinishFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.07), idx * 95);
    });
  }

  public dispose(): void {
    for (const node of [this.engineOsc, this.engineSubOsc, this.turboOsc, this.driftNoiseSrc, this.sirenOsc]) {
      if (node) {
        try {
          node.stop();
        } catch {
          // ignore
        }
      }
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const raceAudio = new RaceAudioEngine();

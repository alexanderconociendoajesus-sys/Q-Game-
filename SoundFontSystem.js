/**
 * SoundFontSystem.js - Motor de SoundFonts con Respaldo Sintetizado
 * v2.0 - Sprint 4: Fallback matemático si faltan samples (B16)
 */

class SoundFontSystem {
    constructor() {
        this.audioCtx = null;
        this.samples = {};
        this.baseNotes = {};
        this.isLoaded = false;
        this.masterGain = null;
    }

    static NOTE_FREQUENCIES = {
        'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
        'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
        'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77
    };

    init(audioCtx, masterGain) {
        this.audioCtx = audioCtx;
        this.masterGain = masterGain;
        console.log("🎼 [SoundFontSystem] Motor de SoundFonts inicializado (con fallback sintetizado).");
    }

    async loadInstrument(name, samplesMap) {
        this.samples[name] = {};
        this.baseNotes[name] = {};

        for (const [noteName, url] of Object.entries(samplesMap)) {
            try {
                const response = await fetch(url);
                if (!response.ok) throw new Error('No encontrado');
                const arrayBuffer = await response.arrayBuffer();
                const audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
                
                this.samples[name][noteName] = audioBuffer;
                this.baseNotes[name][noteName] = SoundFontSystem.NOTE_FREQUENCIES[noteName];
                
                console.log(`   ✅ ${name} ${noteName} cargado`);
            } catch (e) {
                // Silencioso: usará el fallback sintetizado
            }
        }
    }

    playNote(instrument, noteName, duration = 1.0, volume = 0.3, layerAmbient = false) {
        if (!this.audioCtx) return false;

        const noteFreq = SoundFontSystem.NOTE_FREQUENCIES[noteName];
        if (!noteFreq) return false;

        // B16: Si tenemos el sample real, lo usamos
        if (this.samples[instrument] && Object.keys(this.samples[instrument]).length > 0) {
            return this._playSample(instrument, noteFreq, duration, volume, layerAmbient);
        }

        // Si NO hay samples, sintetizamos la nota con un Oscilador
        return this._playSynthesized(noteFreq, duration, volume, layerAmbient);
    }

    _playSample(instrument, noteFreq, duration, volume, layerAmbient) {
        const sampleNames = Object.keys(this.samples[instrument]);
        let closestSample = null;
        let closestRatio = Infinity;

        for (const sName of sampleNames) {
            const baseFreq = this.baseNotes[instrument][sName];
            const ratio = noteFreq / baseFreq;
            if (Math.abs(Math.log2(ratio)) < closestRatio) {
                closestRatio = Math.abs(Math.log2(ratio));
                closestSample = sName;
            }
        }

        const buffer = this.samples[instrument][closestSample];
        const baseFreq = this.baseNotes[instrument][closestSample];
        const playbackRate = noteFreq / baseFreq;

        const source = this.audioCtx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = playbackRate;

        const gain = this.audioCtx.createGain();
        const now = this.audioCtx.currentTime;

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.02);
        gain.gain.linearRampToValueAtTime(volume * 0.6, now + duration * 0.5);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = layerAmbient ? 2000 : 5000;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        source.start(now);
        source.stop(now + duration);
        
        source.onended = () => {
            source.disconnect();
            filter.disconnect();
            gain.disconnect();
        };
        return true;
    }

    _playSynthesized(noteFreq, duration, volume, layerAmbient) {
        // B16 Fallback: Oscilador senoidal/triangular para simular flauta/piano
        const osc = this.audioCtx.createOscillator();
        osc.type = layerAmbient ? 'sine' : 'triangle';
        osc.frequency.value = noteFreq;

        const gain = this.audioCtx.createGain();
        const now = this.audioCtx.currentTime;

        // Envolvente suave (ADSR)
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume * 0.5, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = layerAmbient ? 800 : 1500;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + duration);
        return true;
    }

    hasInstrument(name) {
        return this.samples[name] && Object.keys(this.samples[name]).length > 0;
    }

    hasAnySamples() {
        return Object.keys(this.samples).some(k => this.hasInstrument(k));
    }
}

window.SoundFont = new SoundFontSystem();
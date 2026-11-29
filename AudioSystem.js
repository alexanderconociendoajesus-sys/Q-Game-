/**
 * AudioSystem.js - Motor de Audio Híbrido con SoundFonts Reales
 */
class AudioSystem {
    constructor() {
        this.audioCtx = null;
        this.masterGain = null;
        this.isMuted = false;
        this.isUnlocked = false;
        
        this.musicInterval = null;
        this.currentLayer = 'surface';
        this.currentStep = 0;
        
        // Fallback sintetizado
        this.NOTES = {
            'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'B4': 493.88,
            'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 'F5': 698.46, 'G5': 783.99, 'A5': 880.00, 'B5': 987.77
        };
        this.SCORES = {
            'surface': ['A4', null, 'C5', 'E5', null, 'D5', 'C5', null, 'G4', null, 'B4', 'D4', null, 'C5', 'B4', null],
            'sky': ['C5', 'E5', 'G5', 'C5', 'E5', 'G5', 'B5', 'G5', 'D5', 'F5', 'A5', 'D5', 'F5', 'A5', 'C5', 'A5'],
            'depths': ['C4', null, 'C4', 'D4', null, 'C4', 'A3', null, 'G3', null, 'G3', 'A3', null, 'G3', 'F3', null]
        };

        // Ambient
        this.rainNode = null;
        this.windNode = null;
        this.rainGain = null;
        this.windGain = null;
        
        // Ambient con samples reales
        this.windRealBuffer = null;
        this.windRealGain = null;
        this.birdInterval = null;
        this.cricketBuffer = null;
        this.cricketGain = null;
    }

    async init() {
        console.log("🎵 [AudioSystem] Motor de Audio Híbrido inicializado.");
        this.initAudioContext();
        this.setupMasterGain();
        this.setupAmbientSounds();
        
        // 🎼 Inicializar SoundFont
        if (window.SoundFont) {
            window.SoundFont.init(this.audioCtx, this.masterGain);
            await this.loadSoundFonts();
        }
        
        // 🎵 Cargar samples ambientales reales
        await this.loadAmbientSamples();
        
        // 🔓 Desbloqueador
        const unlock = () => {
            if (!this.audioCtx) return;
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
            
            if (!this.isUnlocked) {
                this.isUnlocked = true;
                console.log("🔊 [AudioSystem] Audio desbloqueado.");
                this.startMusic(this.currentLayer);
                this.startAmbientLoop();
                if (typeof showToast === 'function') showToast("🔊 Audio Activado");
            }
            document.removeEventListener('touchstart', unlock);
            document.removeEventListener('click', unlock);
            document.removeEventListener('keydown', unlock);
        };
        
        document.addEventListener('touchstart', unlock);
        document.addEventListener('click', unlock);
        document.addEventListener('keydown', unlock);
    }

    async loadSoundFonts() {
        // 🎹 PIANO (para superficie)
        await window.SoundFont.loadInstrument('piano', {
            'C4': 'audio/samples/piano_C4.wav',
            'E4': 'audio/samples/piano_E4.wav',
            'G4': 'audio/samples/piano_G4.wav'
        });
        
        // 🎻 CUERDAS (para cielo)
        await window.SoundFont.loadInstrument('strings', {
            'C4': 'audio/samples/strings_C4.wav',
            'E4': 'audio/samples/strings_E4.wav'
        });
        
        // 🎺 FLAUTA (opcional, para variación)
        await window.SoundFont.loadInstrument('flute', {
            'C4': 'audio/samples/flute_C4.wav',
            'E4': 'audio/samples/flute_E4.wav'
        });
        
        if (window.SoundFont.hasAnySamples()) {
            console.log("🎼 [Audio] SoundFonts cargados. Audio de ALTA CALIDAD disponible.");
            if (typeof showToast === 'function') showToast("🎼 Instrumentos reales cargados");
        } else {
            console.warn("🎼 [Audio] Sin samples. Usando sintetizador procedural.");
        }
    }

    async loadAmbientSamples() {
        // 🌬️ Cargar brisa real
        try {
            const windResp = await fetch('audio/samples/wind_loop.mp3');
            if (windResp.ok) {
                const arrBuf = await windResp.arrayBuffer();
                this.windRealBuffer = await this.audioCtx.decodeAudioData(arrBuf);
                console.log("🌬️ [Audio] Brisa real cargada.");
            }
        } catch (e) { /* Silencioso si no existe */ }

        // 🦗 Cargar grillos de noche
        try {
            const cricketResp = await fetch('audio/samples/cricket_loop.mp3');
            if (cricketResp.ok) {
                const arrBuf = await cricketResp.arrayBuffer();
                this.cricketBuffer = await this.audioCtx.decodeAudioData(arrBuf);
                console.log("🦗 [Audio] Grillos reales cargados.");
            }
        } catch (e) { /* Silencioso */ }
    }

    startAmbientLoop() {
        if (!this.audioCtx || !this.isUnlocked) return;
        
        // 🌬️ Iniciar brisa real si existe
        if (this.windRealBuffer && !this.windNode) {
            this.windNode = this.audioCtx.createBufferSource();
            this.windNode.buffer = this.windRealBuffer;
            this.windNode.loop = true;
            this.windRealGain = this.audioCtx.createGain();
            this.windRealGain.gain.value = 0.05; // Volumen bajo
            this.windNode.connect(this.windRealGain);
            this.windRealGain.connect(this.masterGain);
            this.windNode.start();
        }

        // 🦗 Iniciar grillos (solo de noche)
        if (this.cricketBuffer && !this.cricketGain) {
            this.cricketGain = this.audioCtx.createGain();
            this.cricketGain.gain.value = 0;
            this.cricketGain.connect(this.masterGain);
        }

        // 🐦 Aves: Timer aleatorio
        this.birdInterval = setInterval(() => {
            if (!this.isUnlocked || this.isMuted) return;
            if (!window.ClockMgr) return;
            // Solo de día
            if (window.ClockMgr.time > 6 && window.ClockMgr.time < 18) {
                this.playBirdSound();
            }
        }, 4000 + Math.random() * 6000);
    }

    async playBirdSound() {
        const birds = ['audio/samples/bird_1.wav', 'audio/samples/bird_2.wav'];
        const url = birds[Math.floor(Math.random() * birds.length)];
        try {
            const audio = new Audio(url);
            audio.volume = 0.3;
            await audio.play();
        } catch (e) { /* Silencioso */ }
    }

    initAudioContext() {
        if (typeof window !== 'undefined') {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) this.audioCtx = new AudioContext();
        }
    }

    setupMasterGain() {
        if (!this.audioCtx) return;
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = 0.5;
        
        const filter = this.audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 4000;
        this.masterGain.connect(filter);
        filter.connect(this.audioCtx.destination);
    }

    startMusic(layer = 'surface') {
        if (!this.audioCtx || !this.isUnlocked) return;
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
        
        this.stopMusic();
        this.currentLayer = layer;
        
        // 🎼 Si SoundFont tiene samples, usar esa calidad. Si no, fallback.
        if (window.SoundFont && window.SoundFont.hasAnySamples()) {
            this.startSoundFontMusic(layer);
        } else {
            this.startProceduralMusic(layer);
        }
    }

    startSoundFontMusic(layer) {
        this.currentStep = 0;
        const stepDuration = 60 / 80 / 2; // 80 BPM
        
        // Escoger instrumento según capa
        let instrument = 'piano';
        if (layer === 'sky') instrument = 'strings';
        if (layer === 'depths') instrument = 'piano'; // piano grave con filtro
        
        const score = this.SCORES[layer] || this.SCORES['surface'];
        let nextNoteTime = this.audioCtx.currentTime;

        const schedule = () => {
            if (!this.isUnlocked || this.isMuted) return;
            while (nextNoteTime < this.audioCtx.currentTime + 0.15) {
                const noteName = score[this.currentStep % score.length];
                if (noteName) {
                    // Tocar la nota (con pitch-shift del sample más cercano)
                    if (window.SoundFont.hasInstrument(instrument)) {
                        // Usar setTimeout para sincronizar con el tiempo real
                        const delay = (nextNoteTime - this.audioCtx.currentTime) * 1000;
                        setTimeout(() => {
                            window.SoundFont.playNote(
                                instrument, 
                                noteName, 
                                stepDuration * 2.5, 
                                0.25,
                                layer === 'depths'
                            );
                        }, Math.max(0, delay));
                    }
                }
                nextNoteTime += stepDuration;
                this.currentStep++;
            }
            this.musicInterval = setTimeout(schedule, 50);
        };
        schedule();
    }

    startProceduralMusic(layer) {
        const stepDuration = 60 / 80 / 2;
        const score = this.SCORES[layer] || this.SCORES['surface'];
        let nextNoteTime = this.audioCtx.currentTime;
        this.currentStep = 0;

        const schedule = () => {
            if (!this.isUnlocked || this.isMuted) return;
            while (nextNoteTime < this.audioCtx.currentTime + 0.1) {
                const noteName = score[this.currentStep % score.length];
                const freq = this.NOTES[noteName];
                if (freq) this.playInstrument('piano', freq, nextNoteTime, stepDuration * 2.5);
                nextNoteTime += stepDuration;
                this.currentStep++;
            }
            this.musicInterval = setTimeout(schedule, 50);
        };
        schedule();
    }

    stopMusic() {
        if (this.musicInterval) clearTimeout(this.musicInterval);
    }

    playInstrument(type, frequency, startTime, duration) {
        if (!this.audioCtx || !frequency) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.type = 'triangle';
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.15, startTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.frequency.setValueAtTime(frequency, startTime);
        osc.start(startTime);
        osc.stop(startTime + duration);
    }

    // ============================================================
    // Clima Ambiental (Ruido Sintetizado + Grillos Reales)
    // ============================================================

    createNoiseBuffer() {
        const bufferSize = this.audioCtx.sampleRate * 2;
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        return buffer;
    }

    setupAmbientSounds() {
        if (!this.audioCtx) return;
        const noiseBuffer = this.createNoiseBuffer();

        // Lluvia sintetizada (fallback)
        this.rainNode = this.audioCtx.createBufferSource();
        this.rainNode.buffer = noiseBuffer;
        this.rainNode.loop = true;
        const rainFilter = this.audioCtx.createBiquadFilter();
        rainFilter.type = "lowpass";
        rainFilter.frequency.value = 1000;
        this.rainGain = this.audioCtx.createGain();
        this.rainGain.gain.value = 0;
        this.rainNode.connect(rainFilter);
        rainFilter.connect(this.rainGain);
        this.rainGain.connect(this.masterGain);
        this.rainNode.start();
    }

    updateWeatherAmbient(weather) {
        if (!this.audioCtx || this.isMuted || !this.isUnlocked) return;
        const now = this.audioCtx.currentTime;
        
        if (weather === 'rain' || weather === 'thunder') {
            this.rainGain.gain.setTargetAtTime(0.15, now, 1.5);
        } else if (weather === 'snow') {
            this.rainGain.gain.setTargetAtTime(0.05, now, 2.0);
        } else {
            this.rainGain.gain.setTargetAtTime(0.0, now, 2.0);
        }
    }

    // ============================================================
    // SFX
    // ============================================================
    playSFX(type) {
        if (!this.audioCtx || this.isMuted || !this.isUnlocked) return;
        
        const now = this.audioCtx.currentTime;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.masterGain);

        switch(type) {
            case 'coin':
                osc.type = 'square';
                osc.frequency.setValueAtTime(987, now);
                osc.frequency.setValueAtTime(1318, now + 0.1);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
                osc.start(now); osc.stop(now + 0.3);
                break;
            case 'attack':
                osc.type = 'square';
                osc.frequency.setValueAtTime(800, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
                osc.start(now); osc.stop(now + 0.1);
                break;
            case 'jump':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.linearRampToValueAtTime(400, now + 0.15);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
                osc.start(now); osc.stop(now + 0.15);
                break;
            default:
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(400, now);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
                osc.start(now); osc.stop(now + 0.2);
                break;
        }
    }
}
window.AudioMgr = new AudioSystem();
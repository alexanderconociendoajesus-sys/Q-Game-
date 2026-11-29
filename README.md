# Q-Game Engine & Prototyping

Juego 3D web/móvil construido con **Three.js** que combina exploración y combate estilo *The Legend of Zelda: Breath of the Wild / Tears of the Kingdom* con un simulador físico universal, un motor cuántico de probabilidades y un agente de IA local (el "Oráculo") que diagnostica el código en tiempo real.

> **Estado:** Prototipo estable en PC y Android. Cámara en transición al estilo TotK. Oráculo integrado y monitoreando la física.

---

## 🎮 Mecánicas Principales

- **Z-Target:** Fija enemigos, cambia la cámara al hombro y activa el escudo.
- **Pulso Cuántico (Botón B):** Lanza enemigos y partículas por los aires mediante una onda de choque probabilística.
- **Clima dinámico:** Reacciona a la órbita de la Tierra, la Luna y la temperatura.
- **Crafteo químico:** Combina agua, acero y pólvora para crear objetos.
- **Culling sensorial:** Solo se renderiza lo que el jugador ve (ahorro de CPU en móvil).

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
|------|------------|
| Render 3D | Three.js (WebGL) |
| Lógica y físicas | JavaScript ES6 (módulos) |
| Persistencia | localStorage (`SaveManager.js`) |
| IA local | `LocalAIAgent.js` (Oráculo) |
| Plataformas | PC (navegador) y Android (navegador móvil) |

---

## 📁 Arquitectura de Carpetas

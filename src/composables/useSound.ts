interface CustomAudioWindow extends Window {
  webkitAudioContext?: typeof AudioContext
}

let sharedAudioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  try {
    const customWindow = window as CustomAudioWindow
    const AudioCtx = window.AudioContext || customWindow.webkitAudioContext
    if (!AudioCtx) return null

    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx()
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {})
    }
    return sharedAudioCtx
  } catch {
    return null
  }
}

export function useSound() {
  function playBeep(frequency = 587.33, duration = 0.15, type: OscillatorType = 'sine') {
    try {
      const ctx = getAudioContext()
      if (!ctx) return
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = type
      osc.frequency.setValueAtTime(frequency, ctx.currentTime)
      gain.gain.setValueAtTime(0.2, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start()
      osc.stop(ctx.currentTime + duration)
    } catch {
      // Falha silenciosa permitida caso o navegador bloqueie áudio antes de interação
    }
  }

  function playCountdownTick(vibrate = true) {
    // Tom curto e nítido de aviso para contagem regressiva (3, 2, 1)
    playBeep(700, 0.08, 'sine')

    if (vibrate && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(40)
      } catch {
        // Ignora
      }
    }
  }

  function playTimerComplete() {
    // Tom triplo de conclusão
    playBeep(523.25, 0.12)
    setTimeout(() => playBeep(659.25, 0.12), 150)
    setTimeout(() => playBeep(783.99, 0.25), 300)

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([150, 100, 200])
      } catch {
        // Ignora
      }
    }
  }

  function playSetComplete() {
    // Tom curto de sucesso
    playBeep(659.25, 0.1)

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(80)
      } catch {
        // Ignora
      }
    }
  }

  function playCelebration() {
    // Arpejo festivo de celebração (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.50]
    notes.forEach((freq, idx) => {
      setTimeout(() => playBeep(freq, 0.14, 'triangle'), idx * 90)
    })

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([100, 50, 100, 50, 200])
      } catch {
        // Ignora
      }
    }
  }

  return {
    playCountdownTick,
    playTimerComplete,
    playSetComplete,
    playCelebration,
  }
}

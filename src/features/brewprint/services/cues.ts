import type { BrewCue, BrewCuePreferences } from '../domain/types'

const phrases: Record<BrewCue, string> = {
  countdown: 'Prepárate.', start_pour: 'Comienza el vertido.', stop_pour: 'Detén el vertido.',
  next_step_soon: 'Próxima acción en diez segundos.', mass_checkpoint: 'Confirma el peso.',
  agitate: 'Agita.', swirl: 'Haz swirl.', drawdown: 'Inicia el drawdown.',
  finish: 'Preparación finalizada.', warning: 'Revisa la preparación.',
}

const vibrationPatterns: Partial<Record<BrewCue, number | number[]>> = {
  countdown: 50, start_pour: 80, stop_pour: [60, 50, 60], mass_checkpoint: 90,
  finish: [80, 60, 120], warning: [120, 80, 120],
}

export class BrewCueService {
  private audioContext?: AudioContext
  private preferences: BrewCuePreferences
  constructor(preferences: BrewCuePreferences) { this.preferences = preferences }
  updatePreferences(preferences: BrewCuePreferences) { this.preferences = preferences }
  async playCue(cue: BrewCue) {
    const tasks: Promise<unknown>[] = []
    if (this.preferences.sound) tasks.push(this.playAudio(cue))
    if (this.preferences.speech) this.speak(cue)
    if (this.preferences.vibration) this.vibrate(cue)
    await Promise.allSettled(tasks)
  }
  private async playAudio(cue: BrewCue) {
    const AudioContextClass = globalThis.AudioContext
    if (!AudioContextClass) return
    this.audioContext ??= new AudioContextClass()
    if (this.audioContext.state === 'suspended') await this.audioContext.resume()
    const oscillator = this.audioContext.createOscillator(), gain = this.audioContext.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = cue === 'warning' ? 330 : cue === 'finish' ? 740 : 560
    gain.gain.setValueAtTime(0.0001, this.audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.12, this.audioContext.currentTime + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + 0.14)
    oscillator.connect(gain).connect(this.audioContext.destination)
    oscillator.start(); oscillator.stop(this.audioContext.currentTime + 0.15)
  }
  private speak(cue: BrewCue) {
    if (!('speechSynthesis' in globalThis) || !globalThis.SpeechSynthesisUtterance) return
    speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(phrases[cue])
    utterance.lang = 'es-CL'; utterance.rate = 1.05
    speechSynthesis.speak(utterance)
  }
  private vibrate(cue: BrewCue) {
    if (!navigator.vibrate) return
    navigator.vibrate(vibrationPatterns[cue] ?? 60)
  }
  stopAll() {
    if ('speechSynthesis' in globalThis) speechSynthesis.cancel()
    if (navigator.vibrate) navigator.vibrate(0)
  }
}

export function supportsSpeech() { return 'speechSynthesis' in globalThis && 'SpeechSynthesisUtterance' in globalThis }
export function supportsVibration() { return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' }

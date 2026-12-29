// Ignore isolated loading stalls. Recover more slowly than we step down so
// borderline devices don't resize the drawing buffer every few seconds.
export class AdaptiveResolution {
  private seconds = 0
  private frames = 0
  private fast = 0
  private step = 0
  get scale() {
    return 1 - this.step * 0.1
  }
  reset() {
    this.seconds = this.frames = this.fast = this.step = 0
  }
  sample(dt: number) {
    if (dt <= 0 || dt > 0.25) return false
    this.seconds += dt
    this.frames++
    if (this.seconds < 2) return false
    const fps = this.frames / this.seconds
    this.seconds = this.frames = 0
    this.fast = fps > 52 && this.step > 0 ? this.fast + 1 : 0
    if (fps < 34 && this.step < 3) this.step++
    else if (this.fast >= 3) {
      this.step--
      this.fast = 0
    } else return false
    return true
  }
}

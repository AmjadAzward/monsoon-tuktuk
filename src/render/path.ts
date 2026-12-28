import * as T from 'three/webgpu'
import type { Route } from '../game/route'

// All coordinates are relative to the vehicle's current tangent. This keeps the
// wheels at ground level and leaves the wet-road reflection plane local to the car.
export class RoadView {
  route!: Route
  distance = 0
  x = 0
  y = 0
  dx = 0
  dy = 0
  heading = 0
  update(route: Route, distance: number) {
    this.route = route
    this.distance = distance
    const here = route.point(distance)
    this.x = here.x
    this.y = here.y
    // Follow a chord behind the wheels, so choosing a branch cannot swing
    // the view before the vehicle moves. The body leads the camera slightly.
    const behind = route.point(distance - 7)
    const tangent = route.point(distance + 0.5).x - route.point(distance - 0.5).x
    const chord = (here.x - behind.x) / 7
    this.dx = 0.55 * chord + 0.45 * tangent
    this.heading = Math.atan(this.dx - tangent)
    this.dy = (here.y - behind.y) / 7
  }
  sample(ahead: number, straight?: number) {
    const p =
      straight === undefined
        ? this.route.point(this.distance + ahead)
        : this.route.straightPoint(straight, this.distance + ahead)
    p.x -= this.x + this.dx * ahead
    p.y -= this.y + this.dy * ahead
    return p
  }
  place(obj: T.Object3D, ahead: number, x = 0, y = 0, angle = 0, straight?: number) {
    const p = this.sample(ahead, straight)
    const q = this.sample(ahead + 0.5, straight)
    obj.position.set(x + p.x, y + p.y, -ahead)
    obj.rotation.set(Math.atan(2 * (q.y - p.y)), angle - Math.atan(2 * (q.x - p.x)), 0, 'YXZ')
  }
  block(obj: T.Object3D, origin: number, offset: number) {
    const z = this.distance - origin
    obj.matrixAutoUpdate = false
    obj.matrix.set(
      1,
      0,
      this.dx,
      offset - this.x + this.dx * z,
      0,
      1,
      this.dy,
      this.dy * z - this.y,
      0,
      0,
      1,
      z,
      0,
      0,
      0,
      1,
    )
    obj.matrixWorldNeedsUpdate = true
  }
}
export const roadView = new RoadView()

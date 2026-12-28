import * as T from 'three/webgpu'
import type { Drive } from '../game/drive'

export type RearView = ReturnType<typeof rearView>
export function rearView(renderer: T.WebGPURenderer, game: Drive, player: T.Object3D) {
  const glass = document.getElementById('rear-view')!
  const rear = new T.PerspectiveCamera(48, 2.5, 0.1, 75)
  rear.layers.enable(1)
  const target = new T.RenderTarget(360, 144, { type: T.HalfFloatType })
  // Draw the rear camera texture in the HUD frame without a GPU-to-CPU copy.
  const geometry = new T.PlaneGeometry()
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i))
  const screen = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map: target.texture,
      depthTest: false,
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  )
  screen.renderOrder = 10000
  let last = -1
  return (scene: T.Scene, front: T.PerspectiveCamera) => {
    const active = game.chase > 0
    glass.hidden = !active
    screen.visible = false
    if (!active) {
      last = -1
      return
    }
    if (!front.parent) scene.add(front)
    if (screen.parent !== front) front.add(screen)
    // Sample before the driving pass, at a reduced resolution and refresh rate.
    if (last > game.elapsed || game.elapsed - last >= 0.05) {
      last = game.elapsed
      const w = game.world,
        yaw = w?.yaw ?? 0,
        pitch = w?.pitch ?? 0
      rear.position.set(w?.x ?? game.x, (w?.height ?? 0) + 1.85, w?.z ?? 0)
      rear.rotation.set(-0.19 - pitch, yaw + Math.PI, 0, 'YXZ')
      const visible = player.visible,
        showFront = front.visible
      const previous = renderer.getRenderTarget()
      try {
        player.visible = false
        front.visible = false
        renderer.setRenderTarget(target)
        renderer.render(scene, rear)
      } finally {
        renderer.setRenderTarget(previous)
        player.visible = visible
        front.visible = showFront
      }
    }
    const rect = glass.getBoundingClientRect()
    const distance = 0.22
    const h = (2 * distance * Math.tan((front.fov * Math.PI) / 360)) / renderer.domElement.clientHeight
    screen.position.set(
      (rect.left + rect.width / 2 - renderer.domElement.clientWidth / 2) * h,
      (renderer.domElement.clientHeight / 2 - rect.top - rect.height / 2) * h,
      -distance,
    )
    screen.scale.set(rect.width * h, rect.height * h, 1)
    screen.visible = true
  }
}

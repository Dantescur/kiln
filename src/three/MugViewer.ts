import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type InteractionMode = 'orbit' | 'print'

export interface MugViewerCallbacks {
  onOffsetChange?: (x: number, y: number) => void
  onReady?: () => void
}

const MODEL_URL = `${import.meta.env.BASE_URL}models/plain-mug/scene.gltf`
const PRINT_CANVAS_WIDTH = 1024
const PRINT_CANVAS_HEIGHT = 768

const MUG_HEIGHT = 1.6
const PRINT_THETA_SPAN = 1.88
const PRINT_Y_MIN = -0.46
const PRINT_Y_MAX = 0.46
const PRINT_COLUMNS = 72
const PRINT_ROWS = 44

export class MugViewer {
  private readonly container: HTMLElement
  private readonly callbacks: MugViewerCallbacks

  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly pmrem: THREE.PMREMGenerator

  private readonly printCanvas: HTMLCanvasElement
  private readonly printContext: CanvasRenderingContext2D
  private readonly printTexture: THREE.CanvasTexture
  private readonly printMaterial: THREE.MeshPhysicalMaterial
  private printMesh: THREE.Mesh | null = null

  private readonly ceramicMaterial: THREE.MeshPhysicalMaterial
  private mugMesh: THREE.Mesh | null = null

  private image: HTMLImageElement | null = null
  private scale = 1
  private readonly offset = new THREE.Vector2(0, 0)
  private mode: InteractionMode = 'orbit'

  private readonly resizeObserver: ResizeObserver
  private frame = 0
  private disposed = false

  private dragging = false
  private lastPointer = new THREE.Vector2()

  constructor(container: HTMLElement, callbacks: MugViewerCallbacks = {}) {
    this.container = container
    this.callbacks = callbacks

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.domElement.classList.add('mug-canvas')
    this.container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
    this.camera.position.set(0, 0.5, 4.3)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.set(0, 0.02, 0)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.enablePan = false
    this.controls.minDistance = 2.6
    this.controls.maxDistance = 7
    this.controls.minPolarAngle = 0.35
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04

    this.pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture

    this.ceramicMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf4f1ea,
      roughness: 0.34,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.1,
      side: THREE.DoubleSide,
    })

    this.printCanvas = document.createElement('canvas')
    this.printCanvas.width = PRINT_CANVAS_WIDTH
    this.printCanvas.height = PRINT_CANVAS_HEIGHT
    this.printContext = this.printCanvas.getContext('2d')!

    this.printTexture = new THREE.CanvasTexture(this.printCanvas)
    this.printTexture.colorSpace = THREE.SRGBColorSpace
    this.printTexture.anisotropy = this.renderer.capabilities.getMaxAnisotropy()

    this.printMaterial = new THREE.MeshPhysicalMaterial({
      map: this.printTexture,
      transparent: true,
      roughness: 0.34,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })

    this.buildLights()
    this.buildGround()

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown)
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove)
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp)
    this.renderer.domElement.addEventListener('pointercancel', this.onPointerUp)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.container)
    this.resize()
    this.animate()

    void this.loadMug()
  }

  private async loadMug() {
    const loader = new GLTFLoader()
    try {
      const gltf = await loader.loadAsync(MODEL_URL)
      if (this.disposed) return

      const root = gltf.scene

      const bounds = new THREE.Box3().setFromObject(root)
      const size = bounds.getSize(new THREE.Vector3())
      const scale = MUG_HEIGHT / (size.y || 1)
      root.scale.setScalar(scale)
      root.updateMatrixWorld(true)

      bounds.setFromObject(root)
      const center = bounds.getCenter(new THREE.Vector3())
      root.position.set(-center.x, -center.y, -center.z)
      root.updateMatrixWorld(true)

      root.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return
        object.material = this.ceramicMaterial
        object.castShadow = true
        object.receiveShadow = true
        if (!this.mugMesh) this.mugMesh = object
      })

      this.scene.add(root)
      this.scene.updateMatrixWorld(true)

      this.buildPrintDecal()
      this.drawPrint()
    } catch (error) {
      console.error('Failed to load mug model', error)
    } finally {
      this.callbacks.onReady?.()
    }
  }

  private buildPrintDecal() {
    if (!this.mugMesh) return

    const bounds = new THREE.Box3().setFromObject(this.mugMesh)
    const size = bounds.getSize(new THREE.Vector3())
    const radius = Math.max(size.x, 0.0001) / 2

    const positions: number[] = []
    const normals: number[] = []
    const uvs: number[] = []
    const indices: number[] = []

    const raycaster = new THREE.Raycaster()
    const origin = new THREE.Vector3()
    const direction = new THREE.Vector3()
    const inward = new THREE.Vector3()
    const normalMatrix = new THREE.Matrix3()
    const epsilon = 0.0025
    const halfSpan = PRINT_THETA_SPAN / 2

    for (let row = 0; row <= PRINT_ROWS; row++) {
      const v = row / PRINT_ROWS
      const y = PRINT_Y_MIN + (PRINT_Y_MAX - PRINT_Y_MIN) * v

      for (let col = 0; col <= PRINT_COLUMNS; col++) {
        const u = col / PRINT_COLUMNS
        const theta = -halfSpan + PRINT_THETA_SPAN * u

        direction.set(Math.sin(theta), 0, Math.cos(theta)).normalize()
        origin.copy(direction).multiplyScalar(radius * 3)
        origin.y = y
        inward.copy(direction).negate()
        raycaster.set(origin, inward)

        const hit = raycaster.intersectObject(this.mugMesh, false)[0]

        if (hit?.face) {
          normalMatrix.getNormalMatrix(hit.object.matrixWorld)
          const normal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize()
          positions.push(
            hit.point.x + normal.x * epsilon,
            hit.point.y + normal.y * epsilon,
            hit.point.z + normal.z * epsilon,
          )
          normals.push(normal.x, normal.y, normal.z)
        } else {
          positions.push(direction.x * radius, y, direction.z * radius)
          normals.push(direction.x, 0, direction.z)
        }

        uvs.push(u, v)
      }
    }

    for (let row = 0; row < PRINT_ROWS; row++) {
      for (let col = 0; col < PRINT_COLUMNS; col++) {
        const a = row * (PRINT_COLUMNS + 1) + col
        const b = a + 1
        const c = a + PRINT_COLUMNS + 1
        const d = c + 1
        indices.push(a, b, c, b, d, c)
      }
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()

    const mesh = new THREE.Mesh(geometry, this.printMaterial)
    mesh.renderOrder = 2
    mesh.visible = false
    this.printMesh = mesh
    this.scene.add(mesh)
  }

  private buildLights() {
    const key = new THREE.DirectionalLight(0xfff4e6, 2.4)
    key.position.set(3, 5, 4)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.near = 0.5
    key.shadow.camera.far = 16
    key.shadow.camera.left = -3
    key.shadow.camera.right = 3
    key.shadow.camera.top = 3
    key.shadow.camera.bottom = -3
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    this.scene.add(key)

    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7)
    fill.position.set(-4, 2, -1)
    this.scene.add(fill)

    const rim = new THREE.DirectionalLight(0xffffff, 1.1)
    rim.position.set(-1, 3, -5)
    this.scene.add(rim)

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b4a8, 0.5))
  }

  private buildGround() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.805
    ground.receiveShadow = true
    this.scene.add(ground)
  }

  private resize() {
    const width = this.container.clientWidth || 1
    const height = this.container.clientHeight || 1
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private animate = () => {
    if (this.disposed) return
    this.frame = requestAnimationFrame(this.animate)
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }

  setImage(source: string) {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      this.image = image
      this.scale = 1
      this.offset.set(0, 0)
      this.drawPrint()
    }
    image.src = source
  }

  removeImage() {
    this.image = null
    this.drawPrint()
  }

  setScale(scale: number) {
    this.scale = scale
    this.drawPrint()
  }

  setOffset(x: number, y: number) {
    this.offset.set(x, y)
    this.drawPrint()
  }

  setMode(mode: InteractionMode) {
    this.mode = mode
    this.controls.enableRotate = mode === 'orbit'
    this.renderer.domElement.style.cursor = mode === 'print' && this.image ? 'grab' : 'auto'
  }

  setMugColor(color: string) {
    this.ceramicMaterial.color.set(color)
  }

  private drawPrint() {
    const ctx = this.printContext
    ctx.clearRect(0, 0, this.printCanvas.width, this.printCanvas.height)

    if (!this.image) {
      if (this.printMesh) this.printMesh.visible = false
      this.printTexture.needsUpdate = true
      return
    }

    const cw = this.printCanvas.width
    const ch = this.printCanvas.height
    const iw = this.image.naturalWidth
    const ih = this.image.naturalHeight
    const contain = Math.min(cw / iw, ch / ih)
    const size = contain * this.scale
    const width = iw * size
    const height = ih * size
    const x = (cw - width) / 2 + this.offset.x * cw
    const y = (ch - height) / 2 + this.offset.y * ch

    ctx.drawImage(this.image, x, y, width, height)
    this.printTexture.needsUpdate = true
    if (this.printMesh) this.printMesh.visible = true
  }

  private onPointerDown = (event: PointerEvent) => {
    if (this.mode !== 'print' || event.button !== 0 || !this.image) return
    this.dragging = true
    this.lastPointer.set(event.clientX, event.clientY)
    this.renderer.domElement.setPointerCapture(event.pointerId)
    this.renderer.domElement.style.cursor = 'grabbing'
  }

  private onPointerMove = (event: PointerEvent) => {
    if (!this.dragging) return
    const rect = this.renderer.domElement.getBoundingClientRect()
    const dx = (event.clientX - this.lastPointer.x) / rect.width
    const dy = (event.clientY - this.lastPointer.y) / rect.height
    this.lastPointer.set(event.clientX, event.clientY)

    this.offset.x = THREE.MathUtils.clamp(this.offset.x + dx, -1, 1)
    this.offset.y = THREE.MathUtils.clamp(this.offset.y + dy, -1, 1)
    this.drawPrint()
    this.callbacks.onOffsetChange?.(this.offset.x, this.offset.y)
  }

  private onPointerUp = (event: PointerEvent) => {
    if (!this.dragging) return
    this.dragging = false
    if (this.renderer.domElement.hasPointerCapture(event.pointerId)) {
      this.renderer.domElement.releasePointerCapture(event.pointerId)
    }
    this.renderer.domElement.style.cursor = this.mode === 'print' && this.image ? 'grab' : 'auto'
  }

  exportPng(): string {
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/png')
  }

  resetView() {
    this.camera.position.set(0, 0.5, 4.3)
    this.controls.target.set(0, 0.02, 0)
    this.controls.update()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.resizeObserver.disconnect()
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown)
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove)
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp)
    this.renderer.domElement.removeEventListener('pointercancel', this.onPointerUp)
    this.controls.dispose()
    this.printTexture.dispose()
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        const material = object.material
        if (Array.isArray(material)) material.forEach((m) => m.dispose())
        else material.dispose()
      }
    })
    this.pmrem.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

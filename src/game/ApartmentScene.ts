import Phaser from 'phaser'
import { EVIDENCE, type EvidenceId, type EvidenceItem } from '../data/evidence'

const WORLD_WIDTH = 1800
const WORLD_HEIGHT = 1000
const WALL_COLOR = 0x182124

export type ApartmentArea = 'ENTRY HALLWAY' | 'LIVING ROOM' | 'STUDY'

export class ApartmentScene extends Phaser.Scene {
  private player?: Phaser.Physics.Arcade.Image
  private walls?: Phaser.Physics.Arcade.StaticGroup
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys
  private movementKeys?: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>
  private currentArea?: ApartmentArea
  private nearbyEvidenceId?: EvidenceId
  private inspectionOpen = false
  private interactionKeyLocked = false
  private readonly moveSpeed = 190

  constructor() {
    super('ApartmentScene')
  }

  create() {
    this.physics.world.setBounds(24, 24, WORLD_WIDTH - 48, WORLD_HEIGHT - 48)
    this.walls = this.physics.add.staticGroup()
    this.drawApartment()
    this.createCollisionGeometry()
    this.drawEvidence()
    this.createPlayer()
    this.setupCamera()

    this.cursors = this.input.keyboard?.createCursorKeys()
    this.movementKeys = this.input.keyboard?.addKeys('W,A,S,D') as
      | Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>
      | undefined
    this.input.keyboard?.on('keydown-E', this.inspectNearbyEvidence, this)
    this.input.keyboard?.on('keyup-E', this.releaseInteractionKey, this)
    this.game.events.on('evidence-inspection-close', this.closeInspection, this)
    this.game.events.on('evidence-inspection-open', this.openInspection, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupEventListeners, this)
  }

  update() {
    if (!this.player || !this.cursors || !this.movementKeys) return

    if (this.inspectionOpen) {
      this.player.setVelocity(0, 0)
      return
    }

    const horizontal = Number(this.cursors.right.isDown || this.movementKeys.D.isDown)
      - Number(this.cursors.left.isDown || this.movementKeys.A.isDown)
    const vertical = Number(this.cursors.down.isDown || this.movementKeys.S.isDown)
      - Number(this.cursors.up.isDown || this.movementKeys.W.isDown)
    const direction = new Phaser.Math.Vector2(horizontal, vertical).normalize()

    this.player.setVelocity(direction.x * this.moveSpeed, direction.y * this.moveSpeed)
    this.updateArea(this.player.x)
    this.updateNearbyEvidence()

  }

  private drawApartment() {
    const graphics = this.add.graphics()
    graphics.fillStyle(0x101719, 1).fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)

    this.drawFloor(graphics, 32, 32, 488, 936, 0x39362f, 0x77705e)
    this.drawFloor(graphics, 544, 32, 712, 936, 0x454039, 0x81765f)
    this.drawFloor(graphics, 1304, 32, 464, 936, 0x3d3932, 0x776d59)

    graphics.fillStyle(WALL_COLOR, 1)
    graphics.fillRect(0, 0, WORLD_WIDTH, 24)
    graphics.fillRect(0, WORLD_HEIGHT - 24, WORLD_WIDTH, 24)
    graphics.fillRect(0, 0, 24, WORLD_HEIGHT)
    graphics.fillRect(WORLD_WIDTH - 24, 0, 24, WORLD_HEIGHT)

    this.drawPartition(graphics, 520)
    this.drawPartition(graphics, 1280)
    this.drawRoomLabel('ENTRY HALLWAY', 270, 70)
    this.drawRoomLabel('LIVING ROOM', 900, 70)
    this.drawRoomLabel('STUDY', 1530, 70)

    this.drawWindow(graphics, 760, 32, 250, 18)
    this.drawWindow(graphics, 1420, 32, 190, 18)
    this.drawFurniture()
  }

  private drawFloor(
    graphics: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    width: number,
    height: number,
    floorColor: number,
    plankColor: number,
  ) {
    graphics.fillStyle(floorColor, 1).fillRect(x, y, width, height)
    graphics.fillStyle(0x7890a0, 0.045).fillRect(x, y, width, height)

    graphics.lineStyle(1, plankColor, 0.22)
    for (let row = y + 34; row < y + height; row += 42) {
      graphics.lineBetween(x, row, x + width, row)
      const offset = Math.floor((row - y) / 42) % 2 === 0 ? 70 : 150
      for (let column = x + offset; column < x + width; column += 180) {
        graphics.lineBetween(column, row - 41, column, row)
      }
    }
  }

  private drawPartition(graphics: Phaser.GameObjects.Graphics, x: number) {
    const doorwayTop = 405
    const doorwayBottom = 595
    graphics.fillStyle(WALL_COLOR, 1)
    graphics.fillRect(x - 12, 24, 24, doorwayTop - 24)
    graphics.fillRect(x - 12, doorwayBottom, 24, WORLD_HEIGHT - 24 - doorwayBottom)
    graphics.lineStyle(2, 0x6f7770, 0.35)
    graphics.lineBetween(x - 12, 24, x - 12, doorwayTop)
    graphics.lineBetween(x + 12, 24, x + 12, doorwayTop)
    graphics.lineBetween(x - 12, doorwayBottom, x - 12, WORLD_HEIGHT - 24)
    graphics.lineBetween(x + 12, doorwayBottom, x + 12, WORLD_HEIGHT - 24)

    graphics.fillStyle(0x8e7950, 0.38)
    graphics.fillRect(x - 13, doorwayTop, 3, 10)
    graphics.fillRect(x + 10, doorwayTop, 3, 10)
    graphics.fillRect(x - 13, doorwayBottom - 10, 3, 10)
    graphics.fillRect(x + 10, doorwayBottom - 10, 3, 10)
  }

  private drawRoomLabel(label: string, x: number, y: number) {
    this.add.text(x, y, label, {
      color: '#b7b29f',
      fontFamily: 'Avenir Next, Segoe UI, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      letterSpacing: 3,
    }).setOrigin(0.5).setAlpha(0.55).setDepth(2)
  }

  private drawWindow(graphics: Phaser.GameObjects.Graphics, x: number, y: number, width: number, height: number) {
    graphics.fillStyle(0x11191c, 1).fillRect(x, y, width, height)
    graphics.fillStyle(0x4c626a, 0.52).fillRect(x + 5, y + 5, width - 10, height - 10)
    graphics.fillStyle(0x8ca4aa, 0.22).fillRect(x + width / 2 - 2, y + 2, 4, height - 4)
    graphics.fillStyle(0x8ca4aa, 0.2).fillRect(x + 2, y + height / 2 - 1, width - 4, 2)
    graphics.fillStyle(0x8ca4aa, 0.2).fillRect(x - 5, y + height, width + 10, 7)
  }

  private drawFurniture() {
    this.drawRug(690, 390, 390, 300, 0x77715f)
    this.drawFurnitureItem(650, 200, 300, 105, 0x303b3c, 0x76807a, 'sofa')
    this.drawFurnitureItem(790, 500, 190, 80, 0x302a23, 0x887d66, 'table')
    this.drawFurnitureItem(590, 760, 210, 62, 0x292d2a, 0x77715f, 'shelf')
    this.drawFurnitureItem(1055, 720, 140, 110, 0x35312b, 0x817862, 'chair')
    this.drawFurnitureItem(105, 190, 200, 55, 0x292b27, 0x877b5c, 'console')
    this.drawFurnitureItem(1390, 235, 265, 100, 0x302a23, 0x887b5b, 'desk')
    this.drawFurnitureItem(1390, 760, 115, 245, 0x292d2a, 0x77715f, 'shelf')
    this.drawFurnitureItem(1510, 405, 90, 90, 0x3b342b, 0x8e7950, 'chair')
    this.drawLamp(1518, 245)
    this.drawLamp(205, 200)
  }

  private drawEvidence() {
    for (const item of EVIDENCE) this.drawEvidenceProp(item)
  }

  private drawEvidenceProp(item: EvidenceItem) {
    const { x, y } = item.position
    this.add.circle(x, y, 34, 0xc3a563, 0.045).setBlendMode(Phaser.BlendModes.ADD).setDepth(5)
    this.add.circle(x, y, 23, 0x0c1112, 0.42).setStrokeStyle(1, 0xbba16b, 0.45).setDepth(6)

    switch (item.visual) {
      case 'report':
      case 'notice':
      case 'key-record':
      case 'message':
      case 'cctv':
        this.drawEvidenceDocument(item)
        break
      case 'phone':
        this.add.rectangle(x + 2, y + 3, 23, 36, 0x080c0e).setAngle(-12).setDepth(8)
        this.add.rectangle(x, y, 21, 34, 0x303a3d).setStrokeStyle(2, 0x9a8b65, 0.85).setAngle(-12).setDepth(9)
        this.add.rectangle(x, y - 2, 14, 23, 0x8c9c98, 0.72).setAngle(-12).setDepth(10)
        this.add.line(x - 5, y - 8, 0, 0, 9, 0, 0x41585a, 0.8).setLineWidth(1).setDepth(11)
        break
      case 'tape':
        this.add.rectangle(x + 2, y + 3, 43, 29, 0x080c0e).setAngle(4).setDepth(8)
        this.add.rectangle(x, y, 42, 28, 0x25292a).setStrokeStyle(2, 0xb49b64, 0.9).setAngle(4).setDepth(9)
        this.add.rectangle(x, y - 6, 32, 7, 0x95865f).setAngle(4).setDepth(10)
        this.add.circle(x - 10, y + 4, 5, 0xb9b19c).setStrokeStyle(1, 0x333333).setDepth(10)
        this.add.circle(x + 10, y + 4, 5, 0xb9b19c).setStrokeStyle(1, 0x333333).setDepth(10)
        this.add.rectangle(x, y + 4, 10, 4, 0x111719).setDepth(10)
        break
      case 'recorder':
        this.add.rectangle(x + 2, y + 3, 39, 23, 0x080c0e).setAngle(-5).setDepth(8)
        this.add.rectangle(x, y, 38, 22, 0x343b3c).setStrokeStyle(2, 0xa58f5e, 0.9).setAngle(-5).setDepth(9)
        this.add.rectangle(x, y - 4, 17, 5, 0x101719).setStrokeStyle(1, 0x7d8174).setDepth(10)
        this.add.circle(x - 11, y + 5, 2, 0xbba16b).setDepth(10)
        this.add.circle(x - 3, y + 5, 2, 0x8b6051).setDepth(10)
        break
    }

    this.add.text(x, y + 31, item.id, {
      color: '#dbc58d',
      fontFamily: 'Avenir Next, Segoe UI, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      backgroundColor: '#111719',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5).setDepth(12)
  }

  private drawEvidenceDocument(item: EvidenceItem) {
    const { x, y } = item.position
    const width = item.visual === 'cctv' ? 39 : item.visual === 'key-record' ? 33 : 29
    const height = item.visual === 'cctv' ? 29 : item.visual === 'notice' ? 35 : 25
    this.add.rectangle(x + 2, y + 3, width, height, 0x090d0e).setAngle(item.visual === 'report' ? -7 : 3).setDepth(8)
    this.add.rectangle(x, y, width, height, item.visual === 'notice' ? 0xb4a77f : 0xbab5a4)
      .setStrokeStyle(1, 0xddd0ac, 0.8)
      .setAngle(item.visual === 'report' ? -7 : 3)
      .setDepth(9)

    if (item.visual === 'cctv') {
      this.add.rectangle(x, y - 3, width - 8, 13, 0x263336).setDepth(10)
      this.add.circle(x - 7, y - 3, 3, 0x9aa49b, 0.7).setDepth(11)
      this.add.circle(x + 1, y - 3, 3, 0x9aa49b, 0.65).setDepth(11)
      this.add.circle(x + 9, y - 3, 3, 0x9aa49b, 0.6).setDepth(11)
    } else {
      const lineCount = item.visual === 'notice' ? 4 : 3
      for (let index = 0; index < lineCount; index += 1) {
        const lineWidth = width - 10 - (index % 2) * 5
        this.add.rectangle(x, y - height / 2 + 8 + index * 5, lineWidth, 1, 0x3c4746, 0.72).setDepth(10)
      }
      if (item.visual === 'key-record') {
        this.add.circle(x + width / 2 + 2, y + 5, 4, 0x9b8658, 0.9).setStrokeStyle(1, 0x64583c).setDepth(11)
      }
    }
  }

  private updateNearbyEvidence() {
    if (!this.player) return
    let nearest: EvidenceItem | undefined
    let nearestDistance = 76

    for (const item of EVIDENCE) {
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.position.x, item.position.y)
      if (distance < nearestDistance) {
        nearest = item
        nearestDistance = distance
      }
    }

    const nextId = nearest?.id
    if (nextId === this.nearbyEvidenceId) return
    this.nearbyEvidenceId = nextId
    this.game.events.emit('evidence-nearby', nextId ?? null)
  }

  private closeInspection() {
    this.inspectionOpen = false
  }

  private inspectNearbyEvidence() {
    if (!this.player || !this.nearbyEvidenceId || this.inspectionOpen || this.interactionKeyLocked) return
    this.inspectionOpen = true
    this.interactionKeyLocked = true
    this.player.setVelocity(0, 0)
    this.game.events.emit('evidence-inspect', this.nearbyEvidenceId)
  }

  private releaseInteractionKey() {
    this.interactionKeyLocked = false
  }

  private openInspection() {
    this.inspectionOpen = true
    this.player?.setVelocity(0, 0)
  }

  private cleanupEventListeners() {
    this.input.keyboard?.off('keydown-E', this.inspectNearbyEvidence, this)
    this.input.keyboard?.off('keyup-E', this.releaseInteractionKey, this)
    this.game.events.off('evidence-inspection-close', this.closeInspection, this)
    this.game.events.off('evidence-inspection-open', this.openInspection, this)
  }

  private drawRug(x: number, y: number, width: number, height: number, color: number) {
    this.add.rectangle(x + width / 2 + 5, y + height / 2 + 8, width, height, 0x111719, 0.35).setDepth(1)
    this.add.rectangle(x + width / 2, y + height / 2, width, height, color, 0.38)
      .setStrokeStyle(2, 0xa39a7d, 0.35)
      .setDepth(1)
    this.add.rectangle(x + width / 2, y + height / 2, width - 18, height - 18, color, 0)
      .setStrokeStyle(1, 0xb5a98b, 0.2)
      .setDepth(1)
  }

  private drawFurnitureItem(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    trim: number,
    kind: 'sofa' | 'table' | 'shelf' | 'chair' | 'console' | 'desk',
  ) {
    this.add.rectangle(x + width / 2 + 8, y + height / 2 + 12, width, height, 0x080c0d, 0.48).setDepth(3)
    this.add.rectangle(x + width / 2, y + height / 2, width, height, color)
      .setStrokeStyle(2, trim, 0.68)
      .setDepth(4)

    if (kind === 'sofa' || kind === 'chair') {
      this.add.rectangle(x + width / 2, y + height / 2, width * 0.78, height * 0.58, color, 0.8)
        .setStrokeStyle(1, trim, 0.38)
        .setDepth(5)
      if (kind === 'sofa') {
        this.add.line(x + width / 2, y + 15, 0, 0, 0, height - 30, trim, 0.42).setLineWidth(2).setDepth(5)
        this.add.line(x + width / 2 - 42, y + 15, 0, 0, 0, height - 30, trim, 0.28).setLineWidth(1).setDepth(5)
        this.add.line(x + width / 2 + 42, y + 15, 0, 0, 0, height - 30, trim, 0.28).setLineWidth(1).setDepth(5)
      }
    } else if (kind === 'shelf') {
      for (let row = y + 42; row < y + height; row += 48) {
        this.add.line(x + 8, row, 0, 0, width - 16, 0, trim, 0.48).setLineWidth(2).setDepth(5)
      }
    } else {
      this.add.rectangle(x + width / 2, y + 10, width - 22, 5, trim, 0.65).setDepth(5)
    }

    this.addStaticCollision(x, y, width, height)
  }

  private drawLamp(x: number, y: number) {
    const glow = this.add.circle(x, y + 30, 125, 0xd5a95f, 0.075).setBlendMode(Phaser.BlendModes.ADD).setDepth(2)
    glow.setScale(1.25, 0.8)
    this.add.circle(x, y, 22, 0xd7b978, 0.12).setDepth(3)
    this.add.rectangle(x, y, 13, 7, 0xd8bd79).setDepth(6)
    this.add.circle(x, y, 3, 0xffdfa0).setDepth(7)
  }

  private createCollisionGeometry() {
    this.addStaticCollision(0, 0, WORLD_WIDTH, 24)
    this.addStaticCollision(0, WORLD_HEIGHT - 24, WORLD_WIDTH, 24)
    this.addStaticCollision(0, 0, 24, WORLD_HEIGHT)
    this.addStaticCollision(WORLD_WIDTH - 24, 0, 24, WORLD_HEIGHT)
    this.addStaticCollision(508, 24, 24, 381)
    this.addStaticCollision(508, 595, 24, 381)
    this.addStaticCollision(1268, 24, 24, 381)
    this.addStaticCollision(1268, 595, 24, 381)
  }

  private addStaticCollision(x: number, y: number, width: number, height: number) {
    if (!this.walls) return
    const body = this.add.rectangle(x + width / 2, y + height / 2, width, height, 0x000000, 0)
    this.physics.add.existing(body, true)
    this.walls.add(body)
  }

  private createPlayer() {
    if (!this.textures.exists('detective')) {
      const artwork = this.make.graphics({ x: 0, y: 0 })
      artwork.fillStyle(0x090d0f, 0.48).fillEllipse(24, 43, 42, 14)
      artwork.fillStyle(0x39464a, 1).fillRoundedRect(12, 19, 24, 24, 7)
      artwork.fillStyle(0x657277, 1).fillEllipse(24, 17, 15, 16)
      artwork.fillStyle(0x131a1c, 1).fillRect(11, 12, 26, 6)
      artwork.fillStyle(0xc3ac72, 0.9).fillRect(22, 23, 4, 11)
      artwork.generateTexture('detective', 48, 48)
      artwork.destroy()
    }

    this.player = this.physics.add.image(280, 500, 'detective').setDepth(10)
    this.player.setCircle(11, 13, 16)
    this.player.setCollideWorldBounds(true)
    this.player.setMaxVelocity(this.moveSpeed, this.moveSpeed)
    if (this.walls) this.physics.add.collider(this.player, this.walls)
  }

  private setupCamera() {
    const camera = this.cameras.main
    camera.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    camera.setLerp(reducedMotion ? 1 : 0.1, reducedMotion ? 1 : 0.1)
    if (this.player) camera.startFollow(this.player, true)
  }

  private updateArea(playerX: number) {
    const nextArea: ApartmentArea = playerX < 520
      ? 'ENTRY HALLWAY'
      : playerX < 1280
        ? 'LIVING ROOM'
        : 'STUDY'
    if (nextArea === this.currentArea) return
    this.currentArea = nextArea
    this.game.events.emit('apartment-area-change', nextArea)
  }
}
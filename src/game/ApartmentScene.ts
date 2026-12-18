import Phaser from 'phaser'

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
  private readonly moveSpeed = 190

  constructor() {
    super('ApartmentScene')
  }

  create() {
    this.physics.world.setBounds(24, 24, WORLD_WIDTH - 48, WORLD_HEIGHT - 48)
    this.walls = this.physics.add.staticGroup()
    this.drawApartment()
    this.createCollisionGeometry()
    this.createPlayer()
    this.setupCamera()

    this.cursors = this.input.keyboard?.createCursorKeys()
    this.movementKeys = this.input.keyboard?.addKeys('W,A,S,D') as
      | Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>
      | undefined
  }

  update() {
    if (!this.player || !this.cursors || !this.movementKeys) return

    const horizontal = Number(this.cursors.right.isDown || this.movementKeys.D.isDown)
      - Number(this.cursors.left.isDown || this.movementKeys.A.isDown)
    const vertical = Number(this.cursors.down.isDown || this.movementKeys.S.isDown)
      - Number(this.cursors.up.isDown || this.movementKeys.W.isDown)
    const direction = new Phaser.Math.Vector2(horizontal, vertical).normalize()

    this.player.setVelocity(direction.x * this.moveSpeed, direction.y * this.moveSpeed)
    this.updateArea(this.player.x)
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
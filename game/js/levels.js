// MIDNIGHT VAULT — room layouts.
// Top-down stealth: the thief crosses each room, grabs the Aurora Diamond
// and slips out the exit while guards and cameras sweep their cones.
// Canvas is 1280x720; the top 64px is the HUD strip, the floor runs y 64..720.

const VAULT_ROOMS = [
  {
    name: 'ROOM 1 — THE MARBLE GALLERY',
    sub: 'Three guards, two cameras. Learn the cones, then take the diamond.',
    par: 75,
    start: { x: 110, y: 640 },
    exit: { x: 1196, y: 96, w: 56, h: 56, label: 'SERVICE DOOR' },
    diamond: { x: 1062, y: 208 },
    loot: [
      { x: 520, y: 620, kind: 'gold', value: 150, label: 'Gold bar' },
      { x: 150, y: 150, kind: 'painting', value: 250, label: 'Moonlit Portrait' },
      { x: 300, y: 420, kind: 'gold', value: 150, label: 'Gold bar' },
    ],
    walls: [
      { x: 420, y: 180, w: 24, h: 240 },   // tall marble pillar wall, left
      { x: 560, y: 380, w: 340, h: 24 },   // long display plinth, middle
      { x: 940, y: 140, w: 24, h: 190 },   // pillar wall guarding the diamond
      { x: 640, y: 180, w: 120, h: 60 },   // glass display case
    ],
    props: [
      { x: 180, y: 300, w: 90, h: 46, kind: 'sofa' },
      { x: 760, y: 560, w: 110, h: 50, kind: 'sofa' },
      { x: 1062, y: 208, kind: 'pedestal' },
      { x: 520, y: 620, kind: 'pedestal' },
      { x: 150, y: 150, kind: 'painting' },
      { x: 300, y: 420, kind: 'pedestal' },
      { x: 320, y: 120, kind: 'painting' },
      { x: 1100, y: 470, w: 60, h: 60, kind: 'plant' },
      { x: 1120, y: 560, w: 60, h: 60, kind: 'plant' },
      { x: 760, y: 300, w: 150, h: 80, kind: 'carpet' },
      { x: 480, y: 480, w: 200, h: 90, kind: 'carpet' },
    ],
    guards: [
      { name: 'Marco', color: '#ff5d5d', path: [[280, 520], [720, 520], [720, 640], [280, 640]], speed: 58 },
      { name: 'Iris', color: '#ff9d5d', path: [[980, 480], [980, 180], [1140, 180], [1140, 480]], speed: 64 },
      { name: 'Noor', color: '#5dc8ff', path: [[700, 120], [1020, 120]], speed: 66 },
    ],
    cameras: [
      { x: 640, y: 72, base: 90, arc: 55, range: 300, speed: 42 },
      { x: 110, y: 72, base: 90, arc: 50, range: 300, speed: 42 },
    ],
  },
  {
    name: 'ROOM 2 — THE GILDED VAULT',
    sub: 'Three guards, two cameras, and a vault block in the middle.',
    par: 95,
    start: { x: 110, y: 640 },
    exit: { x: 1196, y: 96, w: 56, h: 56, label: 'SERVICE DOOR' },
    diamond: { x: 640, y: 180 },
    loot: [
      { x: 200, y: 160, kind: 'gold', value: 150, label: 'Gold bar' },
      { x: 1080, y: 640, kind: 'gold', value: 150, label: 'Gold bar' },
      { x: 640, y: 660, kind: 'painting', value: 250, label: 'Gilded Madonna' },
    ],
    walls: [
      { x: 300, y: 160, w: 24, h: 200 },   // west pillar
      { x: 956, y: 360, w: 24, h: 200 },   // east pillar
      { x: 380, y: 520, w: 400, h: 24 },   // south plinth
      { x: 560, y: 280, w: 160, h: 160 },  // the vault block itself
    ],
    props: [
      { x: 640, y: 180, kind: 'pedestal' },
      { x: 200, y: 160, kind: 'pedestal' },
      { x: 1080, y: 640, kind: 'pedestal' },
      { x: 640, y: 660, kind: 'painting' },
      { x: 180, y: 420, kind: 'painting' },
      { x: 480, y: 360, w: 320, h: 90, kind: 'carpet' },
      { x: 120, y: 300, w: 60, h: 60, kind: 'plant' },
      { x: 1100, y: 280, w: 60, h: 60, kind: 'plant' },
      { x: 1120, y: 500, w: 60, h: 60, kind: 'plant' },
    ],
    guards: [
      { name: 'Marco', color: '#ff5d5d', path: [[120, 200], [120, 600], [260, 600], [260, 200]], speed: 62 },
      { name: 'Iris', color: '#ff9d5d', path: [[860, 160], [1140, 160], [1140, 580], [860, 580]], speed: 66 },
      { name: 'Dante', color: '#c05dff', path: [[520, 620], [760, 620]], speed: 72 },
    ],
    cameras: [
      { x: 400, y: 72, base: 90, arc: 50, range: 300, speed: 46 },
      { x: 880, y: 72, base: 90, arc: 50, range: 300, speed: 46 },
    ],
  },
  {
    name: 'ROOM 3 — THE CROWN CHAMBER',
    sub: 'Four guards, three cameras. The Crown Diamond waits in the middle.',
    par: 120,
    start: { x: 640, y: 660 },
    exit: { x: 70, y: 96, w: 56, h: 56, label: 'SERVICE DOOR' },
    diamond: { x: 640, y: 360 },
    loot: [
      { x: 340, y: 120, kind: 'gold', value: 150, label: 'Gold bar' },
      { x: 940, y: 120, kind: 'gold', value: 150, label: 'Gold bar' },
      { x: 340, y: 640, kind: 'painting', value: 250, label: 'Crown Portrait' },
      { x: 940, y: 640, kind: 'gold', value: 150, label: 'Gold bar' },
    ],
    walls: [
      { x: 200, y: 200, w: 24, h: 320 },   // west pillar
      { x: 1056, y: 200, w: 24, h: 320 },  // east pillar
      { x: 420, y: 160, w: 440, h: 24 },   // north plinth
      { x: 420, y: 560, w: 440, h: 24 },   // south plinth
      { x: 580, y: 320, w: 120, h: 80 },   // crown dais
    ],
    props: [
      { x: 640, y: 360, kind: 'pedestal' },
      { x: 340, y: 120, kind: 'pedestal' },
      { x: 940, y: 120, kind: 'pedestal' },
      { x: 340, y: 640, kind: 'painting' },
      { x: 940, y: 640, kind: 'pedestal' },
      { x: 180, y: 300, kind: 'painting' },
      { x: 480, y: 400, w: 320, h: 110, kind: 'carpet' },
      { x: 120, y: 640, w: 60, h: 60, kind: 'plant' },
      { x: 1100, y: 120, w: 60, h: 60, kind: 'plant' },
      { x: 1120, y: 300, w: 60, h: 60, kind: 'plant' },
    ],
    guards: [
      { name: 'Marco', color: '#ff5d5d', path: [[300, 120], [300, 620], [300, 120]], speed: 70 },
      { name: 'Iris', color: '#ff9d5d', path: [[980, 620], [980, 120], [980, 620]], speed: 70 },
      { name: 'Dante', color: '#c05dff', path: [[360, 640], [920, 640], [920, 640]], speed: 76 },
      { name: 'Noor', color: '#5dc8ff', path: [[920, 120], [360, 120], [360, 120]], speed: 76 },
    ],
    cameras: [
      { x: 640, y: 72, base: 90, arc: 60, range: 320, speed: 50 },
      { x: 8, y: 360, base: 0, arc: 50, range: 300, speed: 44 },
      { x: 1272, y: 360, base: 180, arc: 50, range: 300, speed: 44 },
    ],
  },
];

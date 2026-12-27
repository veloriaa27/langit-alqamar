/* 3 handcrafted levels for Langit Al-Qamar */
(() => {
  window.QAMAR_LEVELS = [
    /* =====================================================================
       LEVEL 1: Halaman Senja (Gentle introduction + first gravity flip arch)
       ===================================================================== */
    {
      id: 1,
      name: "Halaman Senja",
      subtitle: "Belajar melompat lembut dan membalik gravitasi di lengkung pirus",
      width: 2480,
      worldTop: 30,
      worldBottom: 700,
      skyPreset: "dusk",
      spawn: { x: 165, y: 454 },
      gate: { x: 2295, y: 425 },
      platforms: [
        // Starting courtyard
        { x: 70, y: 500, w: 330, h: 48, style: "courtyard" },
        // First low-gravity step
        { x: 485, y: 465, w: 195, h: 44, style: "ruin" },
        // Courtyard bridge with gentle shadow sentinel
        { x: 775, y: 430, w: 270, h: 46, style: "arch" },
        // Checkpoint terrace
        { x: 1140, y: 465, w: 215, h: 46, style: "courtyard" },
        // Approach pad before gravity arch
        { x: 1425, y: 465, w: 145, h: 42, style: "ruin" },
        // Overhead turquoise ceiling arch (flip gravity to walk upside down!)
        { x: 1475, y: 180, w: 425, h: 46, style: "ceiling" },
        // Lower safety ruin beneath ceiling arch
        { x: 1605, y: 525, w: 215, h: 42, style: "ruin" },
        // Landing courtyard overlapping end of ceiling arch
        { x: 1850, y: 465, w: 245, h: 46, style: "arch" },
        // Final Gate terrace
        { x: 2175, y: 425, w: 235, h: 52, style: "courtyard" }
      ],
      orbs: [
        { x: 350, y: 445 },
        { x: 445, y: 412 },
        { x: 582, y: 405 },
        { x: 910, y: 342 },
        { x: 1095, y: 392 },
        { x: 1610, y: 262 },
        { x: 1705, y: 262 },
        { x: 1800, y: 262 },
        { x: 1972, y: 408 },
        { x: 2132, y: 372 }
      ],
      shadows: [
        // Slow horizontal shadow patrolling the bridge
        { type: "horizontal", x: 910, y: 404, range: 92, speed: 1.35, radius: 18, phase: 0 },
        // Slow gentle vertical shadow guarding the approach to final terrace
        { type: "vertical", x: 2132, y: 430, range: 78, speed: 1.55, radius: 16, phase: 1.6 }
      ],
      checkpoints: [
        { x: 1248, y: 465 }
      ],
      lanterns: [
        { x: 125, y: 500, height: 112, mount: "ground" },
        { x: 382, y: 500, height: 96, mount: "ground" },
        { x: 1520, y: 226, height: 48, mount: "hanging" },
        { x: 1688, y: 226, height: 58, mount: "hanging" },
        { x: 1852, y: 226, height: 48, mount: "hanging" },
        { x: 2210, y: 425, height: 108, mount: "ground" },
        { x: 2380, y: 425, height: 108, mount: "ground" }
      ],
      gravityZones: [
        { x: 1485, y: 226, w: 72, h: 239, dir: -1 },
        { x: 1838, y: 226, w: 60, h: 239, dir: 1 }
      ],
      hints: [
        { x: 225, y: 370, keys: "A / D", label: "Gerak", triggerX: 430 },
        { x: 430, y: 332, keys: "Spasi / W", label: "Lompat Gravitasi Rendah", triggerX: 730 },
        { x: 1520, y: 342, keys: "Spasi ×2 / F", label: "Balik Gravitasi ↑", triggerX: 1830 }
      ]
    },

    /* =====================================================================
       LEVEL 2: Lengkung Pirus (Twin inverted arches + vertical eclipses)
       ===================================================================== */
    {
      id: 2,
      name: "Lengkung Pirus",
      subtitle: "Menapaki sisi atas dan bawah lengkung kuno di antara bayangan malam",
      width: 2860,
      worldTop: 30,
      worldBottom: 700,
      skyPreset: "amber",
      spawn: { x: 145, y: 444 },
      gate: { x: 2645, y: 390 },
      platforms: [
        // Start terrace
        { x: 60, y: 490, w: 255, h: 48, style: "courtyard" },
        // First overhead arch overlapping start edge for smooth flip-up
        { x: 255, y: 178, w: 435, h: 46, style: "ceiling" },
        // Lower bonus platform beneath ceiling arch 1
        { x: 410, y: 515, w: 215, h: 42, style: "ruin" },
        // Drop-down courtyard aligned with end of ceiling arch 1
        { x: 640, y: 465, w: 270, h: 46, style: "arch" },
        // Checkpoint sanctuary
        { x: 1020, y: 445, w: 230, h: 46, style: "courtyard" },
        // Twin inverted arch A
        { x: 1200, y: 168, w: 365, h: 46, style: "ceiling" },
        // Safety lower stepping stone under gap
        { x: 1345, y: 525, w: 145, h: 38, style: "ruin" },
        // Twin inverted arch B (inverted jump gap = 105px!)
        { x: 1670, y: 196, w: 350, h: 46, style: "ceiling" },
        // Wide landing courtyard under end of arch B
        { x: 1960, y: 480, w: 265, h: 46, style: "arch" },
        // Mid-rise stepping ruin
        { x: 2300, y: 430, w: 155, h: 44, style: "ruin" },
        // Final Gate terrace
        { x: 2525, y: 390, w: 245, h: 52, style: "courtyard" }
      ],
      orbs: [
        { x: 280, y: 345 },
        { x: 405, y: 260 },
        { x: 518, y: 458 },
        { x: 610, y: 260 },
        { x: 792, y: 406 },
        { x: 965, y: 382 },
        { x: 1380, y: 250 },
        { x: 1618, y: 274 },
        { x: 1845, y: 282 },
        { x: 2110, y: 418 },
        { x: 2378, y: 372 },
        { x: 2490, y: 332 }
      ],
      shadows: [
        // Slow horizontal patrol beneath ceiling arch 1 (hop downward to pass!)
        { type: "horizontal", x: 495, y: 256, range: 112, speed: 1.5, radius: 18, phase: 0.4 },
        // Vertical shadow between arch courtyard and checkpoint
        { type: "vertical", x: 965, y: 365, range: 95, speed: 1.75, radius: 17, phase: 0 },
        // Horizontal patrol beneath twin ceiling arch B
        { type: "horizontal", x: 1845, y: 274, range: 105, speed: 1.65, radius: 18, phase: 1.9 },
        // Vertical guardian before final gate
        { type: "vertical", x: 2490, y: 392, range: 88, speed: 1.9, radius: 17, phase: 0.9 }
      ],
      checkpoints: [
        { x: 1135, y: 445 }
      ],
      lanterns: [
        { x: 98, y: 490, height: 104, mount: "ground" },
        { x: 318, y: 224, height: 48, mount: "hanging" },
        { x: 642, y: 224, height: 48, mount: "hanging" },
        { x: 1245, y: 214, height: 46, mount: "hanging" },
        { x: 1715, y: 242, height: 46, mount: "hanging" },
        { x: 1982, y: 242, height: 46, mount: "hanging" },
        { x: 2015, y: 480, height: 96, mount: "ground" },
        { x: 2562, y: 390, height: 112, mount: "ground" },
        { x: 2732, y: 390, height: 112, mount: "ground" }
      ],
      gravityZones: [
        { x: 258, y: 224, w: 56, h: 266, dir: -1 },
        { x: 650, y: 224, w: 46, h: 241, dir: 1 },
        { x: 1204, y: 214, w: 48, h: 231, dir: -1 },
        { x: 1968, y: 242, w: 50, h: 238, dir: 1 }
      ],
      hints: [
        { x: 286, y: 320, keys: "F / Spasi ×2", label: "Naik ke Lengkung", triggerX: 640 }
      ]
    },

    /* =====================================================================
       LEVEL 3: Menara Al-Qamar (Grand dusk spire finale)
       ===================================================================== */
    {
      id: 3,
      name: "Menara Al-Qamar",
      subtitle: "Tarian cahaya dan bayangan menuju puncak gerbang bulan sabit",
      width: 3180,
      worldTop: 30,
      worldBottom: 710,
      skyPreset: "twilight",
      spawn: { x: 145, y: 454 },
      gate: { x: 2955, y: 310 },
      platforms: [
        // Opening balcony
        { x: 60, y: 500, w: 235, h: 48, style: "courtyard" },
        // Guarded gallery floor
        { x: 380, y: 465, w: 305, h: 46, style: "arch" },
        // First checkpoint
        { x: 775, y: 440, w: 185, h: 46, style: "courtyard" },
        // Flip-up inverted bridge 1
        { x: 920, y: 168, w: 365, h: 46, style: "ceiling" },
        // Mid lower island with orbit guardian overhead
        { x: 1265, y: 485, w: 255, h: 46, style: "arch" },
        // Second inverted arch leading to checkpoint 2
        { x: 1460, y: 178, w: 365, h: 46, style: "ceiling" },
        // Second checkpoint sanctuary
        { x: 1780, y: 460, w: 225, h: 46, style: "courtyard" },
        // Dramatic dual-level ruin run
        { x: 2095, y: 425, w: 205, h: 44, style: "ruin" },
        // Short overhead ceiling hop
        { x: 2230, y: 172, w: 270, h: 44, style: "ceiling" },
        // Ascending staircase to summit
        { x: 2450, y: 410, w: 170, h: 44, style: "ruin" },
        { x: 2690, y: 358, w: 125, h: 42, style: "ruin" },
        // Grand Al-Qamar Summit Gate
        { x: 2870, y: 310, w: 245, h: 56, style: "courtyard" }
      ],
      orbs: [
        { x: 338, y: 405 },
        { x: 472, y: 404 },
        { x: 590, y: 348 },
        { x: 868, y: 378 },
        { x: 1098, y: 250 },
        { x: 1235, y: 255 },
        { x: 1392, y: 424 },
        { x: 1652, y: 264 },
        { x: 1892, y: 400 },
        { x: 2198, y: 365 },
        { x: 2370, y: 250 },
        { x: 2535, y: 350 },
        { x: 2752, y: 298 },
        { x: 2840, y: 258 }
      ],
      shadows: [
        // Gallery horizontal sentinel
        { type: "horizontal", x: 532, y: 438, range: 112, speed: 1.75, radius: 18, phase: 0 },
        // Inverted bridge 1 sentinel
        { type: "horizontal", x: 1102, y: 246, range: 118, speed: 1.85, radius: 18, phase: 1.1 },
        // Orbiting eclipse shadow floating peacefully in central courtyard air
        { type: "orbit", x: 1392, y: 355, rangeX: 74, rangeY: 46, speed: 1.65, radius: 17, phase: 0 },
        // Inverted arch 2 vertical sweep
        { type: "horizontal", x: 1652, y: 256, range: 96, speed: 1.9, radius: 17, phase: 2.3 },
        // Vertical sentinel before final ascent
        { type: "vertical", x: 2048, y: 380, range: 96, speed: 1.95, radius: 17, phase: 0.7 },
        // Orbit sentinel guarding summit staircase
        { type: "orbit", x: 2652, y: 315, rangeX: 48, rangeY: 62, speed: 1.8, radius: 16, phase: 1.5 }
      ],
      checkpoints: [
        { x: 868, y: 440 },
        { x: 1892, y: 460 }
      ],
      lanterns: [
        { x: 96, y: 500, height: 108, mount: "ground" },
        { x: 410, y: 465, height: 92, mount: "ground" },
        { x: 655, y: 465, height: 92, mount: "ground" },
        { x: 960, y: 214, height: 48, mount: "hanging" },
        { x: 1245, y: 214, height: 48, mount: "hanging" },
        { x: 1540, y: 224, height: 46, mount: "hanging" },
        { x: 1770, y: 224, height: 46, mount: "hanging" },
        { x: 2370, y: 216, height: 46, mount: "hanging" },
        { x: 2905, y: 310, height: 118, mount: "ground" },
        { x: 3075, y: 310, height: 118, mount: "ground" }
      ],
      gravityZones: [
        { x: 922, y: 214, w: 46, h: 226, dir: -1 },
        { x: 1265, y: 214, w: 48, h: 271, dir: 1 },
        { x: 1495, y: 224, w: 46, h: 261, dir: -1 },
        { x: 1776, y: 224, w: 44, h: 236, dir: 1 },
        { x: 2262, y: 216, w: 46, h: 209, dir: -1 }
      ],
      hints: []
    }
  ];
})();

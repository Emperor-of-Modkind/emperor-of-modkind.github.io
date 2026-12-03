// Minimalist Kingdom multi-layer parallax background.
// Vertical scroll uses native CSS Scroll-Driven Animations with a passive rAF fallback.
// Horizontal tab switches smoothly pan each layer at a distinct depth rate.

const LAYER_SPEEDS_VH = [-2, -5, -9, -13, -17, -22, -29];
const TAB_COUNT = 4;

// Deterministic pseudo-random helper so organic tree variation is consistent across renders.
function seededNoise(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Generates a multi-tiered jagged conifer silhouette grounded deeply at baseY.
function buildPinePath(cx, topY, baseY, halfW, tiers = 4, seed = 1) {
  const canopyH = (baseY - topY) * 0.84;
  const lean = (seededNoise(seed * 1.7) - 0.5) * Math.min(8, halfW * 0.18);
  const tipX = cx + lean;
  const rightPts = [];
  const leftPts = [];

  for (let i = 0; i < tiers; i += 1) {
    const t = (i + 1) / tiers;
    const prevT = i / tiers;
    const jitterR = 0.88 + seededNoise(seed * 13.3 + i * 3.1) * 0.24;
    const jitterL = 0.88 + seededNoise(seed * 19.7 + i * 4.3) * 0.24;
    const droop = 0.03 + seededNoise(seed * 7.1 + i * 2.7) * 0.04;

    // Outer drooping bough tip
    const boughY = topY + canopyH * (prevT + (t - prevT) * (0.92 + droop));
    const spread = Math.pow(t, 0.82) * halfW;
    const outRX = cx + lean * (1 - t) + spread * jitterR;
    const outLX = cx + lean * (1 - t) - spread * jitterL;
    rightPts.push(`${outRX.toFixed(1)} ${boughY.toFixed(1)}`);
    leftPts.push(`${outLX.toFixed(1)} ${boughY.toFixed(1)}`);

    // Inner notch tucking back toward the trunk (except after the bottom tier)
    if (i < tiers - 1) {
      const notchY = topY + canopyH * (t - 0.05);
      const notchSpread = spread * (0.44 + seededNoise(seed * 5.3 + i * 6.1) * 0.14);
      const inRX = cx + lean * (1 - t) + notchSpread;
      const inLX = cx + lean * (1 - t) - notchSpread;
      rightPts.push(`${inRX.toFixed(1)} ${notchY.toFixed(1)}`);
      leftPts.push(`${inLX.toFixed(1)} ${notchY.toFixed(1)}`);
    }
  }

  // Broad trunk/skirt extending deeply into baseY so there is never a gap
  const trunkHalf = Math.max(4, halfW * 0.28);
  const rightBase = `${(cx + trunkHalf).toFixed(1)} ${baseY.toFixed(1)}`;
  const leftBase = `${(cx - trunkHalf).toFixed(1)} ${baseY.toFixed(1)}`;
  const skirtY = topY + canopyH * 0.96;

  return `<path d="M${tipX.toFixed(1)} ${topY.toFixed(1)} L${rightPts.join(" L")} L${(cx + trunkHalf * 1.2).toFixed(1)} ${skirtY.toFixed(1)} L${rightBase} L${leftBase} L${(cx - trunkHalf * 1.2).toFixed(1)} ${skirtY.toFixed(1)} L${leftPts.reverse().join(" L")} Z" />`;
}

function buildForestPaths(trees) {
  return trees
    .map(([cx, topY, baseY, halfW, tiers], idx) => buildPinePath(cx, topY, baseY, halfW, tiers, idx + 1 + cx * 0.01))
    .join("");
}

const LAYER4_TREES = [
  // Left dense foothill groves (non-uniform clusters & heights)
  [18, 636, 770, 26, 4],
  [52, 650, 770, 21, 3],
  [78, 616, 770, 30, 5],
  [114, 642, 770, 22, 4],
  [138, 628, 770, 25, 4],
  [194, 622, 770, 28, 5],
  [224, 644, 770, 20, 3],
  [254, 632, 770, 24, 4],
  [282, 656, 775, 19, 3],
  [336, 642, 780, 25, 4],
  [364, 660, 780, 20, 3],
  [392, 648, 785, 22, 4],
  [448, 668, 790, 21, 4],
  [474, 682, 795, 17, 3],
  [532, 692, 800, 18, 3],
  [558, 678, 800, 21, 4],
  [618, 706, 805, 16, 3],
  [688, 718, 810, 14, 3],
  // Subtle distant trees flanking the watchtower clearing
  [1188, 718, 810, 15, 3],
  [1212, 728, 810, 13, 3],
  // Right dense foothill groves
  [1418, 692, 800, 19, 3],
  [1446, 678, 800, 22, 4],
  [1478, 696, 800, 17, 3],
  [1536, 660, 795, 24, 4],
  [1568, 646, 795, 27, 5],
  [1602, 668, 790, 20, 3],
  [1654, 642, 785, 25, 4],
  [1688, 624, 785, 29, 5],
  [1724, 648, 780, 22, 4],
  [1776, 634, 780, 26, 4],
  [1812, 618, 780, 30, 5],
  [1848, 642, 780, 23, 4],
  [1882, 630, 780, 26, 4],
  [1938, 626, 780, 28, 5],
  [1974, 648, 785, 22, 4],
  [2018, 636, 785, 25, 4],
  [2064, 650, 790, 23, 4],
  [2108, 632, 790, 27, 5],
  [2156, 652, 795, 24, 4],
];

const LAYER5_TREES = [
  // Left foreground stands
  [14, 624, 845, 42, 5],
  [68, 650, 845, 34, 4],
  [104, 608, 845, 46, 5],
  [156, 644, 845, 35, 4],
  [212, 666, 850, 31, 4],
  [248, 648, 850, 36, 5],
  [292, 682, 855, 28, 4],
  [348, 704, 860, 26, 4],
  [384, 722, 860, 22, 3],
  [444, 738, 865, 20, 3],
  // Right foreground stands
  [1748, 734, 865, 22, 3],
  [1796, 712, 860, 26, 4],
  [1834, 690, 855, 30, 4],
  [1888, 668, 855, 34, 4],
  [1928, 642, 850, 38, 5],
  [1976, 662, 850, 32, 4],
  [2026, 622, 845, 44, 5],
  [2078, 646, 845, 36, 4],
  [2124, 606, 845, 48, 5],
  [2178, 636, 845, 40, 5],
];

const LAYER6_CLOSEUP_TREES = [
  // Dramatic close-up framing pines on the far left edge
  [-18, 420, 920, 88, 6],
  [144, 558, 920, 62, 5],
  [208, 634, 920, 50, 5],
  [272, 698, 920, 40, 4],
  [342, 756, 920, 32, 4],
  // Dramatic close-up framing pines on the right side
  [1225, 488, 920, 74, 6],
  [1864, 748, 920, 34, 4],
  [1930, 688, 920, 44, 4],
  [1996, 618, 920, 56, 5],
  [2064, 542, 920, 68, 5],
  [2138, 470, 920, 80, 6],
  [2214, 408, 920, 92, 6],
];

function tabIndexToPan(tabIndex) {
  const clamped = Math.max(0, Math.min(TAB_COUNT - 1, Number(tabIndex) || 0));
  // Maps 0..3 -> -1, -0.333, +0.333, +1
  return ((clamped / (TAB_COUNT - 1)) * 2 - 1).toFixed(4);
}

function buildKingdomMarkup() {
  return `
    <div class="kingdom-pan" data-layer="0">
      <div class="kingdom-layer" data-layer="0">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <defs>
            <radialGradient id="kingdom-celestial-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--kingdom-celestial-glow)" />
              <stop offset="100%" stop-color="transparent" />
            </radialGradient>
          </defs>
          <g class="kingdom-stars" fill="var(--kingdom-celestial)">
            <circle cx="160" cy="110" r="1.3" opacity="0.65" />
            <circle cx="320" cy="82" r="1.5" opacity="0.75" />
            <circle cx="480" cy="145" r="1.1" opacity="0.55" />
            <circle cx="640" cy="76" r="1.6" opacity="0.8" />
            <circle cx="810" cy="152" r="1.0" opacity="0.5" />
            <circle cx="965" cy="92" r="1.4" opacity="0.7" />
            <circle cx="1125" cy="134" r="1.5" opacity="0.75" />
            <circle cx="1290" cy="78" r="1.2" opacity="0.6" />
            <circle cx="1430" cy="146" r="1.2" opacity="0.55" />
            <circle cx="1580" cy="94" r="1.4" opacity="0.7" />
            <circle cx="1875" cy="102" r="1.5" opacity="0.75" />
            <circle cx="2040" cy="168" r="1.2" opacity="0.55" />
            <circle cx="255" cy="212" r="1.0" opacity="0.45" />
            <circle cx="740" cy="208" r="1.1" opacity="0.45" />
            <circle cx="1210" cy="215" r="1.0" opacity="0.42" />
            <circle cx="1510" cy="224" r="1.2" opacity="0.45" />
          </g>
          <circle cx="1710" cy="166" r="148" fill="url(#kingdom-celestial-halo)" />
          <circle cx="1710" cy="166" r="44" fill="var(--kingdom-celestial)" opacity="0.92" />
          <g fill="var(--kingdom-mist)">
            <path d="M180 366 Q300 344 430 362 Q520 348 615 368 L180 368 Z" opacity="0.52" />
            <path d="M1420 338 Q1540 316 1675 334 Q1775 318 1895 340 L1420 340 Z" opacity="0.46" />
          </g>
        </svg>
      </div>
    </div>

    <div class="kingdom-pan" data-layer="1">
      <div class="kingdom-layer" data-layer="1">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <defs>
            <linearGradient id="kingdom-mist-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="transparent" />
              <stop offset="100%" stop-color="var(--kingdom-mist)" />
            </linearGradient>
          </defs>
          <!-- Panoramic Distant Alpine Mountain Range -->
          <path
            fill="var(--kingdom-far-mtn)"
            d="M0 535 L110 470 L230 510 L350 438 L465 370 L555 312 L645 385 L745 470 L850 535 L965 572 L1085 588 L1200 570 L1325 528 L1455 462 L1580 398 L1695 346 L1800 412 L1915 476 L2040 428 L2200 505 L2200 900 L0 900 Z"
          />
          <!-- Sunlit / Moonlit Ridge Facets -->
          <path
            fill="var(--kingdom-far-mtn-ridge)"
            opacity="0.72"
            d="M555 312 L645 385 L745 470 L640 456 L582 384 Z"
          />
          <path
            fill="var(--kingdom-far-mtn-ridge)"
            opacity="0.65"
            d="M1695 346 L1800 412 L1915 476 L1788 456 L1722 398 Z"
          />
          <path
            fill="var(--kingdom-far-mtn-ridge)"
            opacity="0.52"
            d="M2040 428 L2200 505 L2115 512 L2052 465 Z"
          />
          <rect x="0" y="540" width="2200" height="165" fill="url(#kingdom-mist-fade)" />
        </svg>
        <div class="kingdom-skirt"></div>
      </div>
    </div>

    <div class="kingdom-pan" data-layer="2">
      <div class="kingdom-layer" data-layer="2">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <defs>
            <radialGradient id="kingdom-beacon-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--kingdom-beacon-glow)" />
              <stop offset="100%" stop-color="transparent" />
            </radialGradient>
            <linearGradient id="kingdom-beacon-beam" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stop-color="var(--kingdom-beacon-glow)" />
              <stop offset="100%" stop-color="transparent" />
            </linearGradient>
          </defs>
          <!-- Distant Mountain Citadel, Crown-Fork Spire & Imperial Aqueducts -->
          <g fill="var(--kingdom-citadel)">
            <!-- Mountain Slope + Central Valley + Imperial Aqueduct + Right Ridge -->
            <path
              d="M0 595 L145 555 L290 520 L415 472 L505 342 L605 342 L705 495 L815 570 L860 584 L1340 584 L1445 556 L1565 502 L1685 468 L1820 528 L1970 572 L2200 545 L2200 900 L0 900 Z"
            />
            <!-- Sculpted Imperial Citadel (deeply grounded to y=395 inside the mountain summit) -->
            <!-- Outer Buttress Pinnacles -->
            <path d="M506 395 L511 312 L516 395 Z" />
            <path d="M594 395 L599 312 L604 395 Z" />
            <!-- Flanking Twin Towers -->
            <path d="M521 395 L521 298 L529 280 L537 298 L537 395 Z" />
            <path d="M573 395 L573 298 L581 280 L589 298 L589 395 Z" />
            <!-- Stepped Citadel Base Keep -->
            <path d="M521 395 L521 334 L541 322 L541 395 Z" />
            <path d="M569 395 L569 322 L589 334 L589 395 Z" />
            <!-- Central Spire Shaft + Twin-Horned Imperial Crown Cradle -->
            <path
              d="M541 395 L541 268 L536 250 L541 224 L547 204 L549 224 L547 248 L555 256 L563 248 L561 224 L563 204 L569 224 L574 250 L569 268 L569 395 Z"
            />
          </g>
          <!-- Aqueduct Arch Cutouts (8 arches across the central valley) -->
          <g fill="var(--kingdom-far-mtn)" opacity="0.88">
            <path d="M884 666 L884 618 A20 20 0 0 1 924 618 L924 666 Z" />
            <path d="M940 670 L940 618 A20 20 0 0 1 980 618 L980 670 Z" />
            <path d="M996 672 L996 618 A20 20 0 0 1 1036 618 L1036 672 Z" />
            <path d="M1052 674 L1052 618 A20 20 0 0 1 1092 618 L1092 674 Z" />
            <path d="M1108 674 L1108 618 A20 20 0 0 1 1148 618 L1148 674 Z" />
            <path d="M1164 672 L1164 618 A20 20 0 0 1 1204 618 L1204 672 Z" />
            <path d="M1220 670 L1220 618 A20 20 0 0 1 1260 618 L1260 670 Z" />
            <path d="M1276 666 L1276 618 A20 20 0 0 1 1316 618 L1316 666 Z" />
          </g>
          <!-- Subtle Vertical Shimmer + Radial Halo + Faceted Emerald Crystal in Crown Cradle -->
          <rect x="553.5" y="138" width="3" height="96" fill="url(#kingdom-beacon-beam)" opacity="0.65" />
          <circle cx="555" cy="233" r="34" fill="url(#kingdom-beacon-halo)" />
          <path fill="var(--kingdom-beacon)" d="M555 219 L562 233 L555 247 L548 233 Z" />
          <path fill="var(--kingdom-celestial)" opacity="0.78" d="M555 224 L558.5 233 L555 242 L551.5 233 Z" />
          <!-- Subtle Tall Lancet Slits on the Citadel Shaft -->
          <g fill="var(--kingdom-beacon)" opacity="0.42">
            <rect x="553.5" y="274" width="3" height="16" rx="1.5" />
            <rect x="528" y="308" width="2.2" height="10" rx="1.1" />
            <rect x="580" y="308" width="2.2" height="10" rx="1.1" />
          </g>
        </svg>
        <div class="kingdom-skirt"></div>
      </div>
    </div>

    <div class="kingdom-pan" data-layer="3">
      <div class="kingdom-layer" data-layer="3">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <!-- Midground Rolling Hills, Left Fortified Outpost & Right Grand Imperial Castle Keep -->
          <g fill="var(--kingdom-castle)">
            <!-- Base Rolling Hills -->
            <path
              d="M0 640 Q180 598 380 634 Q600 676 835 708 Q1090 738 1345 684 Q1575 628 1795 616 Q2010 606 2200 652 L2200 900 L0 900 Z"
            />

            <!-- Left Fortified Outpost Keep (all bases grounded deep to y=700) -->
            <path d="M238 700 L238 552 L231 548 L252 514 L273 548 L266 552 L266 700 Z" />
            <path d="M264 700 L264 576 L276 576 L276 584 L288 584 L288 576 L300 576 L300 584 L312 584 L312 576 L324 576 L324 700 Z" />
            <path d="M322 700 L322 566 L316 562 L332 536 L348 562 L342 566 L342 700 Z" />
            <!-- Left Outpost Flagpole + Pennant -->
            <rect x="250.7" y="490" width="2.6" height="30" rx="1" />
            <path d="M253 492 L279 497.5 L273 501 L279 504.5 L253 506 Z" />

            <!-- Right Grand Imperial Castle Keep (all bases grounded deep to y=710) -->
            <!-- Domed Rotunda Wing + Grounded Finial -->
            <path d="M1480 710 L1480 592 Q1508 552 1536 592 L1536 710 Z" />
            <path d="M1505.5 574 L1508 548 L1510.5 574 Z" />
            <path d="M1534 710 L1534 606 L1560 606 L1560 710 Z" />

            <!-- Left Castle Spire + Flagpole & Pennant -->
            <path d="M1556 710 L1556 548 L1549 543 L1572 496 L1595 543 L1588 548 L1588 710 Z" />
            <rect x="1570.7" y="472" width="2.6" height="30" rx="1" />
            <path d="M1573 474 L1598 479 L1592 482.5 L1598 486 L1573 487.5 Z" />

            <!-- Crenellated Curtain Wall Left -->
            <path d="M1586 710 L1586 574 L1597 574 L1597 583 L1608 583 L1608 574 L1619 574 L1619 583 L1630 583 L1630 574 L1642 574 L1642 710 Z" />

            <!-- Central Imperial Keep Spire (Tallest) + Flagpole & Imperial Banner -->
            <path d="M1638 710 L1638 512 L1628 506 L1628 494 L1638 494 L1664 426 L1690 494 L1700 494 L1700 506 L1690 512 L1690 710 Z" />
            <rect x="1662.5" y="394" width="3" height="38" rx="1.2" />
            <path d="M1665 397 L1702 403 L1694 407.5 L1702 412 L1665 415 Z" />

            <!-- Crenellated Curtain Wall Right -->
            <path d="M1688 710 L1688 568 L1700 568 L1700 577 L1712 577 L1712 568 L1724 568 L1724 577 L1736 577 L1736 568 L1748 568 L1748 710 Z" />

            <!-- Right Castle Spire + Flagpole & Pennant -->
            <path d="M1745 710 L1745 544 L1739 539 L1760 492 L1781 539 L1775 544 L1775 710 Z" />
            <rect x="1758.7" y="468" width="2.6" height="30" rx="1" />
            <path d="M1761 470 L1785 475 L1779 478.5 L1785 482 L1761 483.5 Z" />

            <!-- Outer Bastion Tower -->
            <path d="M1773 710 L1773 590 L1802 590 L1802 710 Z" />
            <path d="M1799 710 L1799 572 L1793 568 L1812 536 L1831 568 L1825 572 L1825 710 Z" />
          </g>
          <!-- Subtle Castle Lancet Windows -->
          <g fill="var(--kingdom-castle-accent)" opacity="0.72">
            <rect x="1660" y="528" width="8" height="22" rx="4" />
            <rect x="1569" y="562" width="6" height="16" rx="3" />
            <rect x="1757" y="560" width="6" height="16" rx="3" />
            <rect x="249" y="566" width="6" height="15" rx="3" />
          </g>
        </svg>
        <div class="kingdom-skirt"></div>
      </div>
    </div>

    <div class="kingdom-pan" data-layer="4">
      <div class="kingdom-layer" data-layer="4">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <g fill="var(--kingdom-foothills)">
            <!-- Rolling Foothills -->
            <path
              d="M0 704 Q220 666 470 712 Q725 758 985 764 Q1210 768 1445 732 Q1710 690 1960 702 Q2095 708 2200 726 L2200 900 L0 900 Z"
            />
            <!-- Crenellated Valley Watchtower Keep (stepped buttress base, flat battlements, flagpole) -->
            <path
              d="M1068 810 L1068 742 L1074 736 L1074 662 L1082 662 L1082 670 L1089 670 L1089 662 L1097 662 L1097 670 L1104 670 L1104 662 L1112 662 L1112 736 L1118 742 L1118 810 Z"
            />
            <!-- Watchtower Flagpole & Small Pennant -->
            <rect x="1091.8" y="636" width="2.4" height="32" rx="1" />
            <path d="M1094 638 L1115 642.5 L1110 645.5 L1115 648.5 L1094 650 Z" />
            <!-- Small Valley Archway Ruin (grounded deep to y=810) -->
            <path d="M1006 810 L1006 732 Q1022 715 1038 732 L1038 810 L1029 810 L1029 738 Q1022 729 1015 738 L1015 810 Z" />

            <!-- Organic Multi-Tiered Foothill Pine Groves -->
            ${buildForestPaths(LAYER4_TREES)}
          </g>
        </svg>
        <div class="kingdom-skirt"></div>
      </div>
    </div>

    <div class="kingdom-pan" data-layer="5">
      <div class="kingdom-layer" data-layer="5">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <g fill="var(--kingdom-foreground)">
            <!-- Foreground Silhouette Ridge -->
            <path
              d="M0 752 Q210 730 440 778 Q730 838 1100 834 Q1470 830 1765 774 Q1995 732 2200 760 L2200 900 L0 900 Z"
            />
            <!-- Organic Multi-Tiered Foreground Pine Stands -->
            ${buildForestPaths(LAYER5_TREES)}
          </g>
        </svg>
        <div class="kingdom-skirt"></div>
      </div>
    </div>

    <div class="kingdom-pan" data-layer="6">
      <div class="kingdom-layer" data-layer="6">
        <svg class="kingdom-svg" viewBox="0 0 2200 900" preserveAspectRatio="xMidYMax slice" focusable="false">
          <g fill="var(--kingdom-closeup)">
            <!-- Close-up Foreground Framing Ridge & Low Undergrowth -->
            <path
              d="M0 808 Q185 802 365 848 Q640 894 1100 890 Q1560 886 1835 844 Q2015 800 2200 812 L2200 900 L0 900 Z"
            />
            <!-- Dramatic Close-up Framing Pines -->
            ${buildForestPaths(LAYER6_CLOSEUP_TREES)}
          </g>
        </svg>
        <div class="kingdom-skirt"></div>
      </div>
    </div>
  `;
}

let bgContainer = null;
let scheduleFallbackUpdate = null;

export function setParallaxTab(tabIndex, { instant = false } = {}) {
  if (!bgContainer) return;
  const pan = tabIndexToPan(tabIndex);

  if (instant) {
    bgContainer.classList.add("is-instant");
    bgContainer.style.setProperty("--kingdom-pan", pan);
    // Force layout flush so the instant state commits before re-enabling transitions.
    void bgContainer.offsetWidth;
    bgContainer.classList.remove("is-instant");
    return;
  }

  bgContainer.style.setProperty("--kingdom-pan", pan);
}

export function refreshParallaxScroll() {
  if (typeof scheduleFallbackUpdate === "function") {
    scheduleFallbackUpdate();
  }
}

export function initParallax(initialTabIndex = 0) {
  const existing = document.querySelector(".kingdom-bg");
  if (existing) {
    bgContainer = existing;
    setParallaxTab(initialTabIndex, { instant: true });
    return;
  }

  const container = document.createElement("div");
  container.className = "kingdom-bg is-instant";
  container.setAttribute("aria-hidden", "true");
  container.style.setProperty("--kingdom-pan", tabIndexToPan(initialTabIndex));
  container.innerHTML = buildKingdomMarkup();
  document.body.prepend(container);
  bgContainer = container;

  window.requestAnimationFrame(() => {
    container.classList.remove("is-instant");
  });

  const supportsNative =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

  if (supportsNative) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const layers = Array.from(container.querySelectorAll(".kingdom-layer"));
  let rafId = 0;

  function applyPositions() {
    rafId = 0;
    if (reducedMotionQuery.matches) {
      layers.forEach((layer) => {
        layer.style.transform = "";
      });
      return;
    }

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const vh = window.innerHeight / 100;

    layers.forEach((layer, index) => {
      const travelVh = LAYER_SPEEDS_VH[index] ?? 0;
      const offsetPx = travelVh * vh * progress;
      layer.style.transform = `translate3d(0, ${offsetPx.toFixed(2)}px, 0)`;
    });
  }

  function scheduleUpdate() {
    if (!rafId) {
      rafId = window.requestAnimationFrame(applyPositions);
    }
  }

  scheduleFallbackUpdate = scheduleUpdate;
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  reducedMotionQuery.addEventListener("change", applyPositions);
  applyPositions();
}

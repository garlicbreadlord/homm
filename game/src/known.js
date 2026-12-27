// Cars that people know. Their shapes come from tools/cars; everything else that sets them apart is here.
//   n name, top m/s, acc, eng the sound of the engine (audio.js), hues the colours they came in, icon
//   lamps: the right headlamp and tail lamp as x, y, z, width, height[, tilt = a round one], then further headlamps
//   spec: measures for vehicles.js. fo: from the nose to the front axle. seat: the eyes x, y, z, floor, hips, lean; wheel x, y, z, tilt
export const KNOWN = {
  e34m5: { n: 'BMW M5 (E34)', top: 63, acc: 14.6, eng: 'sport', hues: ['#16306a', '#17181a', '#8f1a16', '#c9c8c2', '#34204a'], icon: 'M2 15v-3l4-1 4-4h6l3 4h3v4M6 12h.1M13 7v4',
    lamps: [[.510, .632, -2.285, .13, .13, .24], [.61, .752, 2.285, .34, .16], [.335, .632, -2.30, .12, .12, .24]],
    spec: { L: 4.72, W: 1.751, H: 1.392, sill: .19, belt: .92, nose: .72, tail: .96, cowl: -.72, roofF: -.1, roofR: .95, deck: 1.45, wb: 2.761, fo: .83, R: .318, tw: .235, mass: 1670, doors: [-.93, .16, 1.07], color: '#16306a', inBuilt: { seat: [-.37, 1.15, .08, .22, .50, .04], wheel: [-.37, .82, -.41, -.38] } } },
  e30: { n: 'BMW 325i (E30)', top: 58, acc: 12.6, eng: 'sport', hues: ['#8f1a16', '#c9c8c2', '#1d2c50', '#17181a', '#6d7a70'], icon: 'M2 15v-3l4-1 4-4h6l2 4h4v4M6 12h.1',
    lamps: [[.545, .634, -2.12, .13, .13, .05], [.57, .748, 2.12, .34, .17], [.365, .634, -2.14, .12, .12, .05]],
    spec: { L: 4.33, W: 1.645, H: 1.38, sill: .19, belt: .90, nose: .71, tail: .95, cowl: -.68, roofF: -.12, roofR: .92, deck: 1.32, wb: 2.57, fo: .775, R: .303, tw: 0.195, mass: 1200, doors: [-.80, .46], color: '#8f1a16', inBuilt: { seat: [-.345, 1.10, .14, .21, .50, .04], wheel: [-.345, .81, -.35, -.38] } } },
  e30m3: { n: 'BMW M3 (E30)', top: 64, acc: 14.8, eng: 'sport', hues: ['#c9c8c2', '#8f1a16', '#17181a', '#8d9296', '#1f3a78'], icon: 'M2 15v-3l4-1 4-4h6l2 4h4v4M19 8h4M6 12h.1',
    lamps: [[.545, .634, -2.12, .13, .13, .05], [.57, .748, 2.12, .34, .17], [.365, .634, -2.14, .12, .12, .05]],
    spec: { L: 4.33, W: 1.68, H: 1.37, sill: .19, belt: .90, nose: .71, tail: .95, cowl: -.68, roofF: -.12, roofR: .92, deck: 1.32, wb: 2.57, fo: .775, R: .303, tw: 0.205, mass: 1200, doors: [-.80, .46], color: '#c9c8c2', inBuilt: { seat: [-.345, 1.10, .14, .21, .50, .04], wheel: [-.345, .81, -.35, -.38] } } },
  mx5na: { n: 'Mazda Miata (NA)', top: 53, acc: 11.2, eng: 'sedan', hues: ['#8f1a16', '#c9c8c2', '#1d3f7a', '#16402c', '#c4a212'], icon: 'M2 15v-3l5-1h13l2 1v3M8 11l3-4M6 13h.1',
    lamps: [[0.53, 0.712, -1.725, 0.12, 0.12, 0.05], [0.625, 0.612, 1.9, 0.27, 0.1]],
    spec: { L: 3.95, W: 1.675, H: 1.224, sill: .19, belt: .80, nose: .62, tail: .80, cowl: -.62, roofF: -.10, roofR: .55, deck: .75, wb: 2.265, fo: 0.79, R: 0.289, tw: 0.185, mass: 960, doors: [-.62, .30], color: '#8f1a16', inBuilt: { seat: [-.35, 1.02, .22, .20, .36, .06], wheel: [-.35, .73, -.24, -.38] } } },
  mx5nb: { n: 'Mazda Miata (NB)', top: 55, acc: 11.6, eng: 'sedan', hues: ['#1d3f7a', '#8f1a16', '#8d9296', '#17181a', '#16402c'], icon: 'M2 15v-3l5-1h13l2 1v3M8 11l3-4M6 13h.1',
    lamps: [[0.585, 0.562, -1.86, 0.1, 0.09], [0.62, 0.63, 1.9, 0.28, 0.12]],
    spec: { L: 3.945, W: 1.68, H: 1.225, sill: .19, belt: .80, nose: .62, tail: .80, cowl: -.62, roofF: -.10, roofR: .55, deck: .75, wb: 2.265, fo: 0.79, R: 0.288, tw: 0.195, mass: 1030, doors: [-.62, .30], color: '#1d3f7a', inBuilt: { seat: [-.35, 1.02, .22, .20, .36, .06], wheel: [-.35, .73, -.24, -.38] } } },
  mx5nc: { n: 'Mazda Miata (NC)', top: 57, acc: 12.4, eng: 'sedan', hues: ['#8d9296', '#7c1016', '#17181a', '#23456f', '#c9c8c2'], icon: 'M2 15v-3l5-1h13l2 1v3M8 11l3-4M6 13h.1',
    lamps: [[0.585, 0.58, -1.88, 0.09, 0.09], [0.645, 0.652, 1.9, 0.2, 0.1]],
    spec: { L: 3.99, W: 1.72, H: 1.245, sill: .19, belt: .80, nose: .62, tail: .80, cowl: -.62, roofF: -.10, roofR: .55, deck: .75, wb: 2.33, fo: 0.76, R: 0.308, tw: 0.205, mass: 1080, doors: [-.62, .30], color: '#8d9296', inBuilt: { seat: [-.35, 1.02, .22, .20, .36, .06], wheel: [-.35, .73, -.24, -.38] } } },
  mx5nd: { n: 'Mazda Miata (ND)', top: 59, acc: 13.0, eng: 'sedan', hues: ['#8c1218', '#c9c8c2', '#4a4d52', '#17181a', '#8e979c'], icon: 'M2 15v-3l5-1h13l2 1v3M8 11l3-4M6 13h.1',
    lamps: [[0.61, 0.545, -1.83, 0.17, 0.05], [0.615, 0.64, 1.88, 0.11, 0.11]],
    spec: { L: 3.915, W: 1.735, H: 1.225, sill: .19, belt: .80, nose: .62, tail: .80, cowl: -.62, roofF: -.10, roofR: .55, deck: .75, wb: 2.31, fo: 0.76, R: 0.308, tw: 0.205, mass: 1000, doors: [-.62, .30], color: '#8c1218', inBuilt: { seat: [-.35, 1.02, .22, .20, .36, .06], wheel: [-.35, .73, -.24, -.38] } } },
  waymo: { n: 'Waymo', top: 50, acc: 11, eng: 'ev', hues: ['#dcdcd8'], parked: 0, icon: 'M2 15v-3l4-2 4-4h7l4 4 1 5M10 6V4h5v2M8 10h12', // the driverless taxi; the town drives it
    lamps: [[.69, .742, -2.225, .30, .055], [.62, .905, 2.27, .50, .07]],
    spec: { L: 4.682, W: 1.895, H: 1.565, sill: .24, belt: 1.02, nose: .82, tail: 1.05, cowl: -.86, roofF: -.2, roofR: 1.35, deck: 1.85, wb: 2.99, fo: .801, R: .372, tw: .245, mass: 2208, doors: [-.86, .22, 1.16], color: '#dcdcd8', inBuilt: { seat: [-.40, 1.27, .08, .31, .62, .04], wheel: [-.40, .93, -.45, -.38] } } }
};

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
  waymo: { n: 'Waymo', top: 50, acc: 11, eng: 'ev', hues: ['#dcdcd8'], parked: 0, icon: 'M2 15v-3l4-2 4-4h7l4 4 1 5M10 6V4h5v2M8 10h12', // the driverless taxi; the town drives it
    lamps: [[.69, .742, -2.225, .30, .055], [.62, .905, 2.27, .50, .07]],
    spec: { L: 4.682, W: 1.895, H: 1.565, sill: .24, belt: 1.02, nose: .82, tail: 1.05, cowl: -.86, roofF: -.2, roofR: 1.35, deck: 1.85, wb: 2.99, fo: .801, R: .372, tw: .245, mass: 2208, doors: [-.86, .22, 1.16], color: '#dcdcd8', inBuilt: { seat: [-.40, 1.27, .08, .31, .62, .04], wheel: [-.40, .93, -.45, -.38] } } }
};

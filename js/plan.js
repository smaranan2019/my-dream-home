// Rooms in floor-plan metres: x runs left to right, z from the back wall to the front door.
// box: [x0, z0, x1, z1]   stand: [x, z, look-at x, look-at z]   lamps: [x, height, z, strength]
export const ROOMS = [
  { id: 'entry', name: 'Entry', box: [0, 13.7, 5.1, 16], stand: [1.0, 15.1, 8, 12.9], lamps: [[2.2, 2.3, 14.8, 5], [4.6, 2.3, 14.2, 4]], stills: ['entry'] },
  { id: 'kitchen', name: 'Open kitchen', box: [3, 9.2, 8, 13.3], stand: [8.3, 13.3, 4.2, 10.6], lamps: [[4.4, 2.35, 10.6, 5], [6.8, 2.35, 11.2, 6]], stills: ['kitchen'] },
  { id: 'living', name: 'Living room', box: [8.4, 11.5, 15, 16], stand: [8.5, 14.4, 12.6, 13.2], lamps: [[11.3, 2.0, 13.75, 7], [11.5, 2.3, 15.3, 4]], stills: ['living', 'music'] },
  { id: 'gym', name: 'Gym', box: [8.6, 8.3, 15, 11.4], stand: [8.6, 11.1, 13, 9.1], lamps: [[10.6, 2.4, 9.8, 5], [13.8, 2.4, 9.8, 4]], stills: ['gym', 'gymwindow'] },
  { id: 'library', name: 'Library and pets', box: [3, 5.06, 7.04, 9], stand: [4.1, 8.3, 6.2, 5.4], lamps: [[4.9, 2.3, 6.9, 6]], stills: ['alley'] },
  { id: 'office', name: 'My office', box: [0, 0, 3.84, 4.94], stand: [2.75, 3.75, 1.3, 1.0], lamps: [[1.9, 2.3, 2.6, 6]], stills: ['office'] },
  { id: 'closet', name: 'Walk-in wardrobe', box: [3.96, 2.86, 7.04, 4.94], stand: [6.75, 3.95, 4, 3.9], lamps: [[5.7, 2.3, 3.98, 4]], stills: ['closet'] },
  { id: 'bath', name: 'Master bathroom', box: [3.96, 0, 7.04, 2.74], stand: [5.75, 2.25, 4.4, 0.8], lamps: [[5.4, 2.4, 1.4, 5]], stills: ['bath'] },
  { id: 'master', name: 'Master bedroom', box: [7.16, 0, 15, 4.54], stand: [12.9, 2.9, 9.4, 3.2], lamps: [[10.6, 2.3, 3.6, 5], [9.0, 1.2, 4.1, 1.2], [12.2, 1.2, 4.1, 1.2]], stills: ['master', 'lounge', 'massage'] },
  { id: 'partner', name: "Partner's room", box: [7.16, 4.66, 15, 8.14], stand: [7.75, 7.75, 12.4, 5.9], lamps: [[9.95, 2.35, 6.6, 5], [13.8, 2.3, 7.0, 4]], stills: ['partner', 'partnerbed'] },
  { id: 'laundry', name: 'Laundry', box: [0, 5.06, 2.84, 7.55], stand: [2.1, 7.25, 1.3, 5.3], lamps: [[1.5, 2.4, 6.4, 5]], stills: ['laundry'] },
  { id: 'wet', name: 'Wet kitchen', box: [0, 7.65, 2.84, 10.84], stand: [2.35, 8.2, 0.9, 10.4], lamps: [[1.5, 2.4, 9.2, 5]], stills: ['wet'] },
  { id: 'guest', name: 'Guest bathroom', box: [0, 10.96, 2.84, 13.54], stand: [2.3, 13.15, 1.1, 11.2], lamps: [[1.9, 2.3, 12.4, 5]], stills: ['guest'] },
];
// swinging doors: closed centre, hinge point, opening angle
export const DOORS = [
  { at: [3.4, 5], hinge: [3.0, 5], turn: 1.5 },
  { at: [4.67, 5], hinge: [5.07, 5], turn: -1.5 },
  { at: [4.85, 2.8], hinge: [4.45, 2.8], turn: -1.5 },
  { at: [7.1, 3.95], hinge: [7.1, 4.35], turn: -1.5 },
  { at: [7.1, 7.65], hinge: [7.1, 8.05], turn: -1.5 },
  { at: [2.35, 13.6], hinge: [2.75, 13.6], turn: -1.5 },
];
// sliding panels: part names, and how far they travel from open to closed
export const SLIDERS = [
  { at: [1.42, 7.6], reach: 1.5, panels: [[['slider_laundry_b', 'slider_glass_b'], 0.78, 0], [['slider_laundry_c', 'slider_glass_c'], 1.68, 0]] },
  { at: [2.9, 8.55], reach: 1.4, panels: [[['slider_hall_a', 'slider_hall_glass'], 0, 0.7]] },
];
export const STILLS = { entry: 'Entry', kitchen: 'Open kitchen', living: 'Living room', music: 'Vinyl console', gym: 'Gym', gymwindow: 'Gym, facing the window', alley: 'Library, dog den and cat tree', office: 'My office', closet: 'Walk-in wardrobe', bath: 'Master bathroom', master: 'Master bedroom', lounge: 'Master bedroom, from the sofa', massage: 'Massage chair', partner: "Partner's cinema room", partnerbed: "Partner's room, bed and desk", laundry: 'Laundry', wet: 'Wet kitchen', guest: 'Guest bathroom' };

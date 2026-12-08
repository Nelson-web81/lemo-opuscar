// Kurbel – "Noch heute": one timeline for picture, overlay, voices, sound and score (120 BPM, one bar = 2 s)
export const DUR = 45.0;
export const SHOTS = [
  { id: 'pharmacy', a: 0, b: 5.0 },
  { id: 'map', a: 5.0, b: 9.0 },
  { id: 'jam', a: 9.0, b: 17.0 },
  { id: 'viaduct', a: 17.0, b: 23.0 },
  { id: 'door', a: 23.0, b: 26.0 },
  { id: 'hall', a: 26.0, b: 31.0 },
  { id: 'city', a: 31.0, b: 39.0 },
  { id: 'title', a: 39.0, b: 45.0 },
];
export const T = {
  give: 2.9, take: 3.3, walkOut: 3.9,
  chapter: 5.4, route0: 5.6, route1: 8.4,
  ride0: 9.0, rain: 13.0,
  train: 17.4, silence: 22.0, stop: 23.8, bell: 25.0,
  open: 26.2, hallLight: 26.4, handover: 28.0, delivered: 28.0,
  windows: 32.0, counter: 34.6,
  logo: 39.5, cta: 43.0,
};
// t = start; dur from voices/dur.json. dlg = dialogue box with name plate
export const VO = [
  { id: 'd1', t: .4, dlg: true, who: 'Apotheke am Kanal', voice: 'kerstin', sub: 'Das muss heute noch zu Frau Ahrens.' },
  { id: 'd2', t: 2.9, dlg: true, who: 'Kurbel', voice: 'eva_k', sub: 'Kein Problem.' },
  { id: 'n1', t: 5.9, voice: 'thorsten', sub: 'Berlin, Dienstagmittag.' },
  { id: 'n2', t: 10.2, voice: 'thorsten', sub: 'Wo Autos stehen, rollt Kurbel weiter.' },
  { id: 'n3', t: 17.6, voice: 'thorsten', sub: 'Ohne Stau. Ohne Parkplatzsuche. Ohne Abgase.' },
  { id: 'd3', t: 26.9, dlg: true, who: 'Frau Ahrens', voice: 'ramona', sub: 'Schon da? Vielen Dank!' },
  { id: 'n4', t: 31.8, voice: 'thorsten', sub: 'Noch am selben Tag. Mit dem Lastenrad.' },
  { id: 'n5', t: 35.4, voice: 'thorsten', sub: '94 Prozent pünktlich im Zeitfenster.' },
  { id: 'n6', t: 40.6, voice: 'thorsten', sub: 'Kurbel. Berlin liefert schneller mit dem Rad.', title: true },
];
export const shotAt = t => SHOTS.find(s => t >= s.a && t < s.b) || SHOTS[SHOTS.length - 1];

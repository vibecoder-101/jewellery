export const suites = [
  {
    title: 'Nakshi',
    detail: 'Green Drops',
    main: 'ac-nakshi',
    pair: 'nakshi-ear',
    photo: 36,
  },
  {
    title: 'Antique',
    detail: 'Temple Duo',
    main: 'ac-antique',
    pair: 'antique-ear',
    photo: 10,
  },
  {
    title: 'Matt Gold',
    detail: 'Pearl Fringe',
    main: 'ac-matt',
    pair: 'matt-ear',
    photo: 35,
  },
];

export function hasPairing(piece) {
  return !!piece?.model && suites.some((s) => s.main === piece.id);
}

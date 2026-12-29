const paths: Record<string, string> = {
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3M5 9l-3 3 3 3m4 4 3 3 3-3',

  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  settings: 'M3 7h6m4 0h8M3 17h10m4 0h4M9 4h4v6H9zM13 14h4v6h-4z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  plus: 'M5 12h14M12 5v14',
  pause: 'M7 5v14M17 5v14',
  play: 'M6 4v16l13-8z',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  close: 'M5 5l14 14M19 5 5 19',
  check: 'M4 12l5 5L20 6',
  fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 12h6m-3-3v6',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5m0-9v.5',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5',
  train: 'M5 16V6Q5 3 12 3t7 3v10q0 2-2 2H7q-2 0-2-2ZM5 11h14M8 14.5h1m6 0h1M8 18l-3 3m11-3 3 3',
  task: 'M5 5h14v16H5zM9 3h6v4H9zM9 13l2 2 4-4',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  edit: 'm4 16 12-12 4 4L8 20H4zM13 7l4 4',
  undo: 'M9 5l-6 6 6 6M4 11h11q6 0 6 8',
}
export const icon = (id: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`
export const btn = (id: string, label: string, style = '', title = '') =>
  `<button data-act="${id}" class="${style}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ''}>${label}</button>`
export const link = `<a href="../">${icon('back')} Back to library</a>`
export const logo = '<img src="./beacon.svg" alt="" width="44" height="44">'
export const clock = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')

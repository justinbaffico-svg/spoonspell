// Every level in play order. `need` is how many ladles open its door in the hub. `resume`: can be carried on from its flags (see Game.resume). Files load on demand.
export const LEVELS = [
  { id: 'hub', name: 'The Floating Refectory', sub: 'What is left of the school, orbiting lunch.', hub: true, need: 0, ladles: [] },
  { id: 'breakfast', resume: { 1: 0 }, name: 'Breakfast in Orbit', sub: 'The most important meal, now with its own gravity.', need: 0, ladles: ['Butter Side Down', 'The Dark Side of the Bun', 'Crumbs in High Places'] },
  { id: 'quad', name: 'The Folding Quad', sub: 'The courtyard has been put away. You were in it.', need: 1, ladles: ['Over the Fold', 'Look Up, Look Down', 'A Very Long Lunch Break'] },
  { id: 'stairs', name: 'Department of Stairs', sub: 'All stairs go up. All of them.', need: 2, ladles: ['Office Hours', 'The Cupboard Behind the Cupboard', 'Down the Up Staircase'] },
  { id: 'spin', resume: {}, name: 'The Spin Cycle', sub: 'Please hold on to the corridor.', need: 4, ladles: ['Rinse and Repel', 'Heavy Soiling', 'Top Rack Only'] },
  { id: 'soup', name: 'Soup Within Soup', sub: 'Three pots deep. Time is thicker down there.', need: 6, ladles: ['The Smallest Pot', 'Salt to Scale', 'Somebody Is Stirring'] },
  { id: 'pantry', resume: { 7: 6 }, name: 'The Upside-Down Pantry', sub: 'Best before: whichever way is up.', need: 8, ladles: ['Top Shelf', 'Jar Jar Jar', 'The Jelly Remembers'] },
  { id: 'drawer', resume: {}, name: 'The Cutlery Drawer', sub: 'Mind the knives. The knives mind you.', need: 10, ladles: ['Forked Path', 'Spoon Feeding', 'On a Roll'] },
  { id: 'gravy', name: 'The Gravy Boat', sub: 'It has set sail, and it has set.', need: 13, ladles: ['Zero Gravy', 'Lumps', 'The Last of the Washing Up'] },
  { id: 'gallery', name: 'The Prop Cupboard', hidden: true, need: 0, ladles: ['Test'] },
  { id: 'zoo', name: 'The Menagerie', hidden: true, need: 0, ladles: ['Please Do Not Feed'] },
  { id: 'playground', name: 'Playground', hidden: true, need: 0, ladles: ['Test'] },
  { id: 'arena1', name: 'Boss test: Toasterrible', hidden: true, need: 0, ladles: ['Test'] },
  { id: 'arena2', name: 'Boss test: Kraken', hidden: true, need: 0, ladles: ['Test'] },
  { id: 'arena3', name: 'Boss test: Big Gravy', hidden: true, need: 0, ladles: ['Test'] },
  { id: 'cast', name: 'The Cast', hidden: true, need: 0, ladles: ['Test'] },
];
export async function loadLevel(id) { const meta = LEVELS.find(l => l.id === id) || LEVELS[1]; return { ...meta, ...(await import(`./${meta.id}.js`)).default }; }

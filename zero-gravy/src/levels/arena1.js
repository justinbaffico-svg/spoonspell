// Hidden test arena: the Toasterrible on its planet. Opened with ?level=arena1.
export default {
  song: 'boss', look: { sky: ['#1b1440', '#4a2f7a', '#f0a05a'] },
  build(L) {
    const home = L.planet([0, 0, 0], 14, { color: '#e8b878', mat: 'crumb', range: 30 }); L.start(L.on(home, 80, 0), [0, 0, 1]);
    const boss = L.boss('toasterrible', L.on(home, 0, 0), { body: home, prize: 0 }); L.near(L.on(home, 40, 0), 7, () => boss.actor.wake());
  },
};

/* Only in the phone app: joins the game to the phone. Loaded before the game's own scripts. */
(() => {
  const N = window.Capacitor; if (!N?.isNativePlatform?.()) return;
  const reg = k => N.registerPlugin(k), Prefs = reg('Preferences'), App = reg('App'), Splash = reg('SplashScreen');

  /* The game keeps its save in the browser part and, on claude.ai, in the player's account. Here the second place is the phone's own
     app storage, which the system does not clear when space runs low. The game takes the newer of the two when it opens. */
  const doc = path => {
    const key = path.replaceAll('/', '.'), snap = d => ({ exists: !!d, metadata: { fromCache: false }, data: () => d });
    return {
      get: async () => { const { value } = await Prefs.get({ key }); try { return snap(value ? JSON.parse(value) : null); } catch (e) { return snap(null); } },
      set: d => Prefs.set({ key, value: JSON.stringify(d) })
    };
  };
  window.claude = { use: async k => k === 'db' ? { doc } : k === 'user' ? { id: async () => 'me' } : null };

  /* Android's Back button: close what is open, else go back one page, else leave the game running in the background */
  const seen = e => e && !e.closest('[hidden]');
  App.addListener('backButton', () => {
    const q = s => [...document.querySelectorAll(s)].filter(seen).pop(), sheet = seen(document.querySelector('#sheet'));
    const to = sheet ? q('#sheet [data-act="close"]') : q('#live') ? null
      : q('#view [data-act="nclist"], #view [data-act="own"].alt, #view [data-act="fresh2"], #view [data-act="quit0"]') || (q('#nav [aria-current="page"]:not([data-act="tab:home"])') && q('#nav [data-act="tab:home"]'));
    if (to) to.click(); else App.minimizeApp();
  });

  addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => Splash.hide().catch(() => { }))));
})();

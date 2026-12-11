/* Ce que l'appli des stores ajoute au jeu (Capacitor, Android et iPhone). Rien de tout ça ne tourne sur le site.
   - Vibrations : le retour haptique du téléphone (l'iPhone n'a pas navigator.vibrate).
   - Bouton retour d'Android : ferme la fenêtre ouverte, revient à la boutique, puis met l'appli en arrière-plan.
   - Barre d'état aux couleurs du jeu, écran de lancement retiré quand le jeu est prêt.
   - Rappel quotidien (notification locale, sans serveur) : « ton cadeau du jour t'attend », réglable dans Réglages. */
import { SM } from '../../core/sm.js';
import { U } from '../../core/utils.js';
import { ui } from '../../ui/ui.js';
import { M } from '../modes.js';
import { isNative } from '../../app/platform.js';
import { hapticFor, REMINDER, reminderOn } from './native-rules.js';

async function setupHaptics() {
  const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
  U.vibrate = (p) => {
    if (!SM.save || !SM.save.settings.vibrate) return;
    Haptics.impact({ style: ImpactStyle[hapticFor(p)] }).catch(() => {});
  };
}

async function setupBackButton() {
  const { App } = await import('@capacitor/app');
  App.addListener('backButton', () => {
    if (U.$('#modal.open')) return ui.closeModal();
    // une ouverture de booster se termine par ses propres boutons : le retour ne l'interrompt pas
    if (U.$('#opening.open') || U.$('#walkout.open')) return;
    if (ui.current() !== 'shop') return ui.go('shop');
    App.minimizeApp();
  });
}

async function setupChrome() {
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#0b1411' }).catch(() => {}); // Android only
  SplashScreen.hide().catch(() => {});
}

/* Daily reminder: one repeating local notification, cancelled when switched off. */
async function applyReminder(ask) {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: REMINDER.id }] }).catch(() => {});
  if (!reminderOn(SM.save)) return true;
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted' && ask) perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return false;
  await LocalNotifications.schedule({
    notifications: [
      {
        id: REMINDER.id,
        title: REMINDER.title,
        body: REMINDER.body,
        schedule: { on: { hour: REMINDER.hour, minute: 0 }, allowWhileIdle: true },
      },
    ],
  });
  return true;
}

/* Adds the reminder switch to Réglages (app only). */
function settingsReminder() {
  const open = M.settings;
  M.settings = (...a) => {
    open(...a);
    const sheet = U.$('#modal .sheet');
    const anchor = sheet && U.$('#diagCopy', sheet);
    if (!anchor) return;
    const box = document.createElement('div');
    box.innerHTML = `<label class="toggle"><span><b>Rappel quotidien</b><small>Une notification à ${REMINDER.hour} h quand ton cadeau du jour t'attend</small></span><input type="checkbox" id="setReminder" ${reminderOn(SM.save) ? 'checked' : ''}/><i></i></label>`;
    anchor.before(box);
    U.$('#setReminder', box).onchange = async (e) => {
      SM.save.settings.reminder = e.target.checked;
      SM.persist();
      const ok = await applyReminder(true).catch(() => false);
      if (!ok) {
        e.target.checked = SM.save.settings.reminder = false;
        SM.persist();
        ui.toast('Notifications refusées : autorise-les dans les réglages du téléphone.');
      }
    };
  };
}

if (isNative()) {
  document.documentElement.classList.add('native');
  setupHaptics().catch(() => {});
  setupBackButton().catch(() => {});
  settingsReminder();
  // after the game has started (the save is loaded)
  window.addEventListener('load', () => {
    setupChrome().catch(() => {});
    // permission asked once (Android 13+ and iPhone need it); afterwards only the switch in Réglages asks again
    const first = !SM.save.settings.reminderAsked;
    SM.save.settings.reminderAsked = true;
    SM.persist();
    applyReminder(first).catch(() => {});
  });
}

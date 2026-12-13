import { playSound } from '../utils/sound';
export function useDevocionalActions(update, addToast) {
  const markDevocionalRead = (readKey) => {
    update({ devocionalReadKey: readKey });
    playSound('success');
    addToast('✓ Frase completada');
  };

  // isFav: si la frase ya está en favoritas (según el estado que ve la pantalla).
  const toggleFav = (id, isFav) => {
    update((prev) => {
      const favs = prev.devocionalFavs || [];
      return { devocionalFavs: isFav ? favs.filter((f) => f !== id) : [id, ...favs.filter((f) => f !== id)] };
    });
    if (!isFav) playSound('tap');
    addToast(isFav ? 'Quitada de favoritas' : '♡ Guardada en favoritas');
  };

  return { markDevocionalRead, toggleFav };
}

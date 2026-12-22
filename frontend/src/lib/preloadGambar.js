import patternGinkgoHijau from '../assets/pattern-ginkgo-hijau.jpg';
import bgTabUntukmu from '../assets/bg-tab-untukmu.jpg';
import bgTabKas from '../assets/bg-tab-kas.jpg';
import bgTabBuruan from '../assets/bg-tab-buruan.jpg';
import bgTabSampah from '../assets/bg-tab-sampah.jpg';
import bgTabMaster from '../assets/bg-tab-master.jpg';
import bgTabTabungan from '../assets/bg-tab-tabungan.jpg';

const ALL_TAB_IMAGES = [
  bgTabUntukmu,
  bgTabKas,
  bgTabBuruan,
  bgTabSampah,
  bgTabMaster,
  bgTabTabungan,
  patternGinkgoHijau,
];

let preloaded = false;

export function preloadAllTabImages() {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;

  for (const src of ALL_TAB_IMAGES) {
    const img = new window.Image();
    img.decoding = 'sync';
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }
}

preloadAllTabImages();

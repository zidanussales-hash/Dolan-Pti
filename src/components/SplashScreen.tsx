import { useEffect, useState, type FC } from "react";
import coverPortrait from "../assets/splash-portrait.webp";
import coverLandscape from "../assets/splash-landscape.webp";
import "./SplashScreen.css";

interface SplashScreenProps {
  /** Lama loading dalam milidetik */
  duration?: number;
  /** Dipanggil saat progress mencapai 100% */
  onFinish?: () => void;
}

const SplashScreen: FC<SplashScreenProps> = ({ duration = 3000, onFinish }) => {
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    const step = 100 / (duration / 50);
    const timer = window.setInterval(() => {
      setProgress((p) => {
        const next = Math.min(p + step, 100);
        if (next >= 100) window.clearInterval(timer);
        return next;
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, [duration]);

  useEffect(() => {
    if (progress >= 100 && onFinish) {
      const t = window.setTimeout(onFinish, 300);
      return () => window.clearTimeout(t);
    }
  }, [progress, onFinish]);

  return (
    <div className="splash">
      <div className="splash-frame">
        {/* layar tegak (HP) pakai cover portrait, layar lebar (laptop) pakai cover landscape */}
        <picture>
          <source media="(orientation: portrait)" srcSet={coverPortrait} />
          <img className="splash-img" src={coverLandscape} alt="Dolan PTI" draggable={false} />
        </picture>

        {/* progress bar animasi, menimpa bar bawaan gambar */}
        <div
          className="splash-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div className="splash-bar-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
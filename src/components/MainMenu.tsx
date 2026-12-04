import { useEffect, useState, type FC, type ReactNode } from "react";
import menuLandscape from "../assets/menu-landscape.webp";
import menuPortrait from "../assets/menu-portrait.jpeg"; 
import { TIME_OPTIONS, UI_SCALES, type Settings } from "../settings";
import { sfx } from "../sound";
import "./MainMenu.css";

interface MainMenuProps {
  settings: Settings;
  onChangeSettings: (s: Settings) => void;
  /** Tombol Play: masuk ke dashboard */
  onPlay: () => void;
  /** Tombol Tim: lompat ke papan peringkat di dashboard */
  onOpenLeaderboard: () => void;
  /** true = dialog Pengaturan langsung terbuka (dari tombol roda gigi di Beranda) */
  openSettings?: boolean;
}

type Modal = "settings" | "team" | null;

const Dialog: FC<{ title: string; onClose: () => void; children: ReactNode }> = ({ title, onClose, children }) => (
  <div className="mm-overlay" onClick={onClose}>
    <div className="mm-dialog" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <div className="mm-dialog-h">
        <h2>{title}</h2>
        <button className="mm-x" onClick={onClose} aria-label="Tutup">✕</button>
      </div>
      {children}
    </div>
  </div>
);

const MainMenu: FC<MainMenuProps> = ({ settings, onChangeSettings, onPlay, onOpenLeaderboard, openSettings = false }) => {
  const [modal, setModal] = useState<Modal>(openSettings ? "settings" : null);
  const [leaving, setLeaving] = useState(false);
  const [fullscreen, setFullscreen] = useState<boolean>(!!document.fullscreenElement);
  const canFullscreen = !!document.fullscreenEnabled;

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    sfx.click();
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    } catch {
      /* browser tidak mengizinkan layar penuh */
    }
  };

  const play = () => {
    if (leaving) return;
    sfx.play();
    setLeaving(true);
    window.setTimeout(onPlay, 350);
  };

  const open = (m: Modal) => {
    sfx.click();
    setModal(m);
  };
  const close = () => {
    sfx.click();
    setModal(null);
  };

  // Esc menutup dialog, Enter memulai permainan
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modal) {
        setModal(null);
      } else if (e.key === "Enter" && !modal && !(e.target instanceof HTMLButtonElement)) {
        play();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal, leaving]);

  return (
    <div className={`mm ${leaving ? "leaving" : ""}`}>
      {/* latar blur: mengisi sisa ruang kalau layar lebih tinggi dari gambar */}
      <picture className="mm-bg-pic">
        <source media="(orientation: portrait)" srcSet={menuPortrait} />
        <img className="mm-bg" src={menuLandscape} alt="" aria-hidden draggable={false} />
      </picture>

      <div className="mm-frame">
        {/* layar tegak (HP) pakai gambar portrait, layar lebar (laptop/smartboard) pakai landscape */}
        <picture>
          <source media="(orientation: portrait)" srcSet={menuPortrait} />
          <img className="mm-img" src={menuLandscape} alt="Dolan PTI - Menu Utama" draggable={false} />
        </picture>

        {/* area tombol transparan, tepat di atas tombol pada gambar */}
        <button className="mm-hit mm-settings" onClick={() => open("settings")} aria-label="Pengaturan" title="Pengaturan" />
        <button className="mm-hit mm-play" onClick={play} aria-label="Mulai bermain" title="Mulai (Enter)" />
        <button className="mm-hit mm-team" onClick={() => open("team")} aria-label="Tentang dan rekor kuis" title="Tentang & Rekor Kuis" />
      </div>

      {modal === "settings" && (
        <Dialog title="⚙️ Pengaturan" onClose={close}>
          <label className="mm-field">
            <span>Nama pemain</span>
            <input
              type="text"
              maxLength={16}
              value={settings.name}
              placeholder="Sobat Dolan"
              onChange={(e) => onChangeSettings({ ...settings, name: e.target.value })}
              onBlur={() => {
                if (!settings.name.trim()) onChangeSettings({ ...settings, name: "Sobat Dolan" });
              }}
            />
          </label>

          <div className="mm-field">
            <span>Efek suara</span>
            <button
              className={`mm-switch ${settings.sound ? "on" : ""}`}
              role="switch"
              aria-checked={settings.sound}
              onClick={() => {
                const sound = !settings.sound;
                onChangeSettings({ ...settings, sound });
                if (sound) window.setTimeout(sfx.click, 0);
              }}
            >
              <i />
              <b>{settings.sound ? "Aktif" : "Mati"}</b>
            </button>
          </div>

          <div className="mm-field">
            <span>Waktu menjawab per soal</span>
            <div className="mm-seg">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t}
                  className={settings.timePerQuestion === t ? "on" : ""}
                  onClick={() => {
                    sfx.click();
                    onChangeSettings({ ...settings, timePerQuestion: t });
                  }}
                >
                  {t}s
                </button>
              ))}
            </div>
          </div>

          <div className="mm-field">
            <span>Ukuran tampilan <small>(pilih Besar / Jumbo untuk smartboard)</small></span>
            <div className="mm-seg" style={{ ["--n" as string]: 3 }}>
              {UI_SCALES.map((u) => (
                <button
                  key={u.id}
                  className={settings.uiScale === u.id ? "on" : ""}
                  onClick={() => {
                    sfx.click();
                    onChangeSettings({ ...settings, uiScale: u.id });
                  }}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          {canFullscreen && (
            <div className="mm-field">
              <span>Layar penuh</span>
              <button className={`mm-btn ghost mm-fs ${fullscreen ? "on" : ""}`} onClick={toggleFullscreen}>
                {fullscreen ? "⤡ Keluar layar penuh" : "⛶ Masuk layar penuh"}
              </button>
            </div>
          )}

          <p className="mm-note">Pengaturan tersimpan otomatis di perangkat ini.</p>
          <button className="mm-btn" onClick={close}>Selesai</button>
        </Dialog>
      )}

      {modal === "team" && (
        <Dialog title="👥 Tentang Dolan" onClose={close}>
          <p className="mm-about">
            <b>DOLAN</b> = <i>Digital Olah Logika Ajar Nusantara</i>. Platform belajar PTI yang dikemas seperti permainan:
            jawab kuis, kumpulkan Poin Kuis, dan buka lencana untuk setiap permainan yang diselesaikan.
          </p>
          <ul className="mm-list">
            <li>🎮 6 permainan: tebak gambar, huruf, bentuk, warna, cocokkan bentuk, dan benda</li>
            <li>🧠 Poin bertambah dari jawaban benar di setiap kuis</li>
            <li>🏅 Selesaikan jenis kuis untuk membuka lencana koleksi</li>
          </ul>
          <div className="mm-row">
            <button
              className="mm-btn"
              onClick={() => {
                sfx.play();
                onOpenLeaderboard();
              }}
            >
              🏆 Lihat Rekor Kuis
            </button>
            <button className="mm-btn ghost" onClick={close}>Tutup</button>
          </div>
        </Dialog>
      )}
    </div>
  );
};

export default MainMenu;

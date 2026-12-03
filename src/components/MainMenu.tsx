import { useEffect, useState, type FC, type ReactNode } from "react";
import menuLandscape from "../assets/menu-landscape.webp";
import { TIME_OPTIONS, type Settings } from "../settings";
import { sfx } from "../sound";
import "./MainMenu.css";

interface MainMenuProps {
  settings: Settings;
  onChangeSettings: (s: Settings) => void;
  /** Tombol Play: masuk ke dashboard */
  onPlay: () => void;
  /** Tombol Tim: lompat ke papan peringkat di dashboard */
  onOpenLeaderboard: () => void;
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

const MainMenu: FC<MainMenuProps> = ({ settings, onChangeSettings, onPlay, onOpenLeaderboard }) => {
  const [modal, setModal] = useState<Modal>(null);
  const [leaving, setLeaving] = useState(false);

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
      {/* latar blur supaya layar tegak (HP) tidak ada area kosong */}
      <img className="mm-bg" src={menuLandscape} alt="" aria-hidden draggable={false} />

      <div className="mm-frame">
        <img className="mm-img" src={menuLandscape} alt="Dolan PTI - Menu Utama" draggable={false} />

        {/* area tombol transparan, tepat di atas tombol pada gambar */}
        <button className="mm-hit mm-settings" onClick={() => open("settings")} aria-label="Pengaturan" title="Pengaturan" />
        <button className="mm-hit mm-play" onClick={play} aria-label="Mulai bermain" title="Mulai (Enter)" />
        <button className="mm-hit mm-team" onClick={() => open("team")} aria-label="Tim dan peringkat" title="Tim & Peringkat" />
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

          <p className="mm-note">Pengaturan tersimpan otomatis di perangkat ini.</p>
          <button className="mm-btn" onClick={close}>Selesai</button>
        </Dialog>
      )}

      {modal === "team" && (
        <Dialog title="👥 Tentang Dolan" onClose={close}>
          <p className="mm-about">
            <b>DOLAN</b> = <i>Digital Olah Logika Ajar Nusantara</i>. Platform belajar PTI yang dikemas seperti permainan:
            jawab kuis, kumpulkan XP, raih lencana, dan naik peringkat bersama teman-temanmu.
          </p>
          <ul className="mm-list">
            <li>🧩 6 topik: Logika, Algoritma, Pemrograman, Desain Web, Basis Data, Jaringan</li>
            <li>⏱ Makin cepat menjawab, makin besar poin</li>
            <li>🏆 Bersaing di papan peringkat</li>
          </ul>
          <div className="mm-row">
            <button
              className="mm-btn"
              onClick={() => {
                sfx.play();
                onOpenLeaderboard();
              }}
            >
              🏆 Lihat Peringkat
            </button>
            <button className="mm-btn ghost" onClick={close}>Tutup</button>
          </div>
        </Dialog>
      )}
    </div>
  );
};

export default MainMenu;
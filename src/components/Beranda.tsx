import type { FC } from "react";
import berandaLandscape from "../assets/beranda-landscape.webp";
import { sfx } from "../sound";
import "./Beranda.css";

interface BerandaProps {
  /** Tombol Mulai / Kuis: buka halaman kuis */
  onPlay: () => void;
  /** Tombol Peringkat */
  onOpenLeaderboard: () => void;
  /** Tombol Profil (juga kotak pemain di kiri atas) */
  onOpenProfile: () => void;
  /** Tombol roda gigi: buka Pengaturan */
  onOpenSettings: () => void;
}

const Beranda: FC<BerandaProps> = ({ onPlay, onOpenLeaderboard, onOpenProfile, onOpenSettings }) => {
  // bungkus aksi supaya setiap tombol berbunyi
  const act = (fn: () => void) => () => {
    sfx.click();
    fn();
  };

  return (
    <div className="br">
      {/* latar blur: mengisi sisa ruang kalau layar tidak 16:9 */}
      <img className="br-bg" src={berandaLandscape} alt="" aria-hidden draggable={false} />

      <div className="br-frame">
        <img className="br-img" src={berandaLandscape} alt="Dolan PTI - Beranda" draggable={false} />

        {/* area tombol transparan, tepat di atas tombol pada gambar */}
        <button className="br-hit br-player" onClick={act(onOpenProfile)} aria-label="Profil pemain" title="Profil" />
        <button className="br-hit br-gear" onClick={act(onOpenSettings)} aria-label="Pengaturan" title="Pengaturan" />
        <button className="br-hit br-play" onClick={() => { sfx.play(); onPlay(); }} aria-label="Mulai" title="Mulai" />
        <button className="br-hit br-kuis" onClick={act(onPlay)} aria-label="Kuis" title="Kuis" />
        <button className="br-hit br-rank" onClick={act(onOpenLeaderboard)} aria-label="Peringkat" title="Peringkat" />
        <button className="br-hit br-profil" onClick={act(onOpenProfile)} aria-label="Profil" title="Profil" />
      </div>
    </div>
  );
};

export default Beranda;
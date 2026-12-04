import { useState } from 'react';
import RebutSawah from './RebutSawah';
import MobileKapten from './MobileKapten';
import MobileDiskusi from './MobileDiskusi';
import './RebutSawahMobile.css';

type Tab = 'web' | 'kapten' | 'anggota';

const TABS: { id: Tab; label: string }[] = [
  { id: 'web', label: 'Web · Smartboard' },
  { id: 'kapten', label: 'Mobile · Kapten' },
  { id: 'anggota', label: 'Mobile · Diskusi' },
];

/* Halaman pembungkus: ganti-ganti tiga layar untuk demo */
export default function RebutSawahDemo() {
  const [tab, setTab] = useState<Tab>('web');

  return (
    <div className="rsd">
      <nav className="rsd__tabs" aria-label="Pilih layar">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`rsd__tab ${tab === t.id ? 'rsd__tab--on' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'web' && <RebutSawah />}

      {tab !== 'web' && (
        <div className="rsd__stage">
          <div className="rsd__phone">
            {tab === 'kapten' ? (
              <MobileKapten onOpenQuestion={() => setTab('anggota')} />
            ) : (
              <MobileDiskusi />
            )}
          </div>

          <aside className="rsd__notes">
            <div className="rsd__note">
              <b>Aturan</b>
              <p>
                4 tim bergiliran. Kapten memilih petak kosong yang bersebelahan dengan wilayah tim.
                Nilai petak = tingkat soal: 100 (C2), 200 (C3), 300 (C4), lumbung tengah 500 (C5).
                Benar = petak direbut. Pemenang = poin wilayah terbanyak setelah 12 ronde.
              </p>
            </div>
            <div className="rsd__note rsd__note--green">
              <b>Nilai belajar</b>
              <p>
                Anggota berdiskusi dan memberi suara sebelum kapten mengirim jawaban, jadi semua
                siswa ikut menalar, tidak hanya yang tercepat.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
import { useState, type FormEvent, type FC } from "react";
import { loginTeacher, DolanApiError } from "../services/dolanApi";
import owlMascot from "../assets/owl.png";
import "./LoginPage.css";

interface LoginPageProps { onLogin: () => void }

const LoginPage: FC<LoginPageProps> = ({ onLogin }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Masukkan alamat email dengan format yang benar.");
      return;
    }

    setLoading(true);
    try {
      await loginTeacher(normalizedEmail, password);
      onLogin();
    } catch (cause) {
      setError(cause instanceof DolanApiError ? cause.message : "Login gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-orb login-orb-one" />
      <div className="login-orb login-orb-two" />
      <section className="login-card" aria-label="Masuk Dolan PTI">
        <aside className="login-brand-panel">
          <div className="login-brand-logo" aria-label="Dolan PTI"><span>DOLAN</span><strong>PTI</strong></div>
          <p className="login-tagline">Belajar Lebih <b>Seru</b>,<br />Berpikir Lebih <b>Cerdas!</b></p>
          <img className="login-mascot" src={owlMascot} alt="Maskot burung hantu Dolan PTI" draggable={false} />
          <div className="login-brand-swoosh" />
        </aside>
        <div className="login-form-panel">
          <div className="login-wordmark" aria-label="Dolan PTI"><span>DOLAN</span><strong>PTI</strong></div>
          <h1>Selamat Datang Kembali</h1>
          <p className="login-subtitle">Masuk sebagai guru untuk melanjutkan pembelajaran.</p>
          <form className="login-form" onSubmit={submit} noValidate>
            <label className="login-field">
              <span className="login-field-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.5 6.5h17v11h-17z"/><path d="m4 7 8 6 8-6"/></svg></span>
              <span className="sr-only">Email</span>
              <input type="email" autoComplete="username" placeholder="guru@dolan.test" value={email} onChange={(event) => setEmail(event.target.value)} disabled={loading} />
            </label>
            <label className="login-field">
              <span className="login-field-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg></span>
              <span className="sr-only">Kata sandi</span>
              <input type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan kata sandi" value={password} onChange={(event) => setPassword(event.target.value)} disabled={loading} />
              <button className="password-toggle" type="button" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={showPassword} onClick={() => setShowPassword((shown) => !shown)}>
                {showPassword ? <svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg> : <svg viewBox="0 0 24 24"><path d="M3 3 21 21M10.6 5.2A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.2 0 2.3-.2 3.3-.6"/></svg>}
              </button>
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? <><span className="login-spinner" />Memeriksa...</> : <>Masuk <span aria-hidden="true">→</span></>}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};

export default LoginPage;

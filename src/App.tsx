import { useState, type FC } from "react";
import SplashScreen from "./components/SplashScreen";

const App: FC = () => {
  const [loading, setLoading] = useState<boolean>(true);

  if (loading) {
    return <SplashScreen duration={3000} onFinish={() => setLoading(false)} />;
  }

  return (
    <div style={{ padding: 24, fontFamily: "sans-serif" }}>
      <h1>Selamat datang di Dolan PTI 🎓</h1>
    </div>
  );
};

export default App;

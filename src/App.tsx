import { useState, type FC } from "react";
import SplashScreen from "./components/SplashScreen";
import Dashboard from "./components/Dashboard";

const App: FC = () => {
  const [loading, setLoading] = useState<boolean>(true);

  if (loading) {
    return <SplashScreen duration={3000} onFinish={() => setLoading(false)} />;
  }

  return <Dashboard />;
};

export default App;
import { useEffect, useState, type FC } from "react";
import SplashScreen from "./components/SplashScreen";
import MainMenu from "./components/MainMenu";
import Dashboard from "./components/Dashboard";
import {
  SettingsContext,
  loadSettings,
  saveSettings,
  type Settings,
} from "./settings";
import { setSoundEnabled } from "./sound";

type Screen = "splash" | "menu" | "dashboard";

const App: FC = () => {
  const [screen, setScreen] = useState<Screen>("splash");
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    setSoundEnabled(settings.sound);
  }, [settings.sound]);

  useEffect(() => {
    document.documentElement.dataset.ui = settings.uiScale;
  }, [settings.uiScale]);

  const changeSettings = (newSettings: Settings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const openDashboard = () => {
    setScreen("dashboard");
  };

  return (
    <SettingsContext.Provider value={settings}>
      {screen === "splash" && (
        <SplashScreen
          duration={3000}
          onFinish={() => setScreen("menu")}
        />
      )}

      {screen === "menu" && (
        <MainMenu
          settings={settings}
          onChangeSettings={changeSettings}
          onPlay={openDashboard}
          onOpenLeaderboard={openDashboard}
        />
      )}

      {screen === "dashboard" && <Dashboard />}
    </SettingsContext.Provider>
  );
};

export default App;
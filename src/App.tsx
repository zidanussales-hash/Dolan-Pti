import { useEffect, useState, type FC } from "react";
import SplashScreen from "./components/SplashScreen";
import MainMenu from "./components/MainMenu";
import Dashboard from "./components/Dashboard";
import { SettingsContext, loadSettings, saveSettings, type Settings } from "./settings";
import { setSoundEnabled } from "./sound";

type Screen = "splash" | "menu" | "dashboard";
type StartTab = "beranda" | "peringkat";

const App: FC = () => {
  const [screen, setScreen] = useState<Screen>("splash");
  const [startTab, setStartTab] = useState<StartTab>("beranda");
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    setSoundEnabled(settings.sound);
  }, [settings.sound]);

  // ukuran tampilan (auto / besar / jumbo) dibaca oleh CSS lewat atribut data-ui
  useEffect(() => {
    document.documentElement.dataset.ui = settings.uiScale;
  }, [settings.uiScale]);

  const changeSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  const openDashboard = (tab: StartTab) => {
    setStartTab(tab);
    setScreen("dashboard");
  };

  return (
    <SettingsContext.Provider value={settings}>
      {screen === "splash" && <SplashScreen duration={3000} onFinish={() => setScreen("menu")} />}

      {screen === "menu" && (
        <MainMenu
          settings={settings}
          onChangeSettings={changeSettings}
          onPlay={() => openDashboard("beranda")}
          onOpenLeaderboard={() => openDashboard("peringkat")}
        />
      )}

      {screen === "dashboard" && <Dashboard initialTab={startTab} onBackToMenu={() => setScreen("menu")} />}
    </SettingsContext.Provider>
  );
};

export default App;
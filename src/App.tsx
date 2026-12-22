import { useEffect, useState, type FC } from "react";
import SplashScreen from "./components/SplashScreen";
import MainMenu from "./components/MainMenu";
import Dashboard from "./components/Dashboard";
import LoginPage from "./components/LoginPage";
import {
  SettingsContext,
  loadSettings,
  saveSettings,
  type Settings,
} from "./settings";
import { setSoundEnabled } from "./sound";

type Screen = "login" | "splash" | "menu" | "dashboard";
type DashboardTab = "beranda" | "kuis" | "peringkat" | "profil";

const App: FC = () => {
  const [screen, setScreen] = useState<Screen>("login");
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("beranda");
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
    setDashboardTab("beranda");
    setScreen("dashboard");
  };

  const openQuizRecords = () => {
    setDashboardTab("peringkat");
    setScreen("dashboard");
  };

  return (
    <SettingsContext.Provider value={settings}>
      {screen === "login" && <LoginPage onLogin={() => setScreen("splash")} />}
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
          onOpenLeaderboard={openQuizRecords}
        />
      )}

      {screen === "dashboard" && <Dashboard initialTab={dashboardTab} onUpdateName={(name) => changeSettings({ ...settings, name })} />}
    </SettingsContext.Provider>
  );
};

export default App;

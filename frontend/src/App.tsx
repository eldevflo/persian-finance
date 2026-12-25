import "./i18n";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import "./index.css";

function App() {
  const { t } = useTranslation();

  useEffect(() => {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "fa";
  }, []);

  return (
    <div dir="rtl" lang="fa" className="min-h-screen bg-background text-foreground">
      <main className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-center">{t("app.title")}</h1>
        <p className="text-center mt-2 text-muted">{t("app.subtitle")}</p>
      </main>
    </div>
  );
}

export default App;

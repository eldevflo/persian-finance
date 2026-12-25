import "./i18n";
import { AuthProvider } from "./auth/AuthProvider";
import Router from "./app/Router";

function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}

export default App;

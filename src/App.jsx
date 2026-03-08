import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Chat from "./pages/Chat";
import { restoreMatrixSession } from "./services/matrixClient";

function App() {
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const restoredClient = await restoreMatrixSession();
        if (restoredClient) {
          setClient(restoredClient);
        }
      } catch (err) {
        console.error("Failed to restore session", err);
      }
      setLoading(false);
    };

    restoreSession();
  }, []);

  if (loading) {
    return <div className="loading-app">Loading...</div>;
  }

  return (
    <>
      {client ? (
        <Chat client={client} setClient={setClient} />
      ) : (
        <Login setClient={setClient} />
      )}
    </>
  );
}

export default App;
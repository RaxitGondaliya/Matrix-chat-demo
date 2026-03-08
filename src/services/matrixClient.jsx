import * as sdk from "matrix-js-sdk";

const MATRIX_HOMESERVER = "https://matrix.org";

export const loginMatrix = async (username, password) => {
  const tempClient = sdk.createClient({
    baseUrl: MATRIX_HOMESERVER
  });

  const response = await tempClient.login("m.login.password", {
    user: username,
    password: password
  });

  localStorage.setItem("matrix_access_token", response.access_token);
  localStorage.setItem("matrix_user_id", response.user_id);
  localStorage.setItem("matrix_device_id", response.device_id);

  return await initMatrixClient(response.access_token, response.user_id, response.device_id);
};

export const restoreMatrixSession = async () => {
  const accessToken = localStorage.getItem("matrix_access_token");
  const userId = localStorage.getItem("matrix_user_id");
  const deviceId = localStorage.getItem("matrix_device_id");

  if (accessToken && userId) {
    return await initMatrixClient(accessToken, userId, deviceId);
  }
  return null;
};

export const logoutMatrix = (client) => {
  if (client) {
    client.logout();
    client.stopClient();
  }
  localStorage.removeItem("matrix_access_token");
  localStorage.removeItem("matrix_user_id");
  localStorage.removeItem("matrix_device_id");
};

const initMatrixClient = async (accessToken, userId, deviceId) => {
  const client = sdk.createClient({
    baseUrl: MATRIX_HOMESERVER,
    accessToken,
    userId,
    deviceId
  });

  client.startClient({ initialSyncLimit: 50 });

  await new Promise(resolve => {
    client.once("sync", (state) => {
      if (state === "PREPARED" || state === "SYNCING") {
        resolve();
      }
    });
  });

  return client;
};
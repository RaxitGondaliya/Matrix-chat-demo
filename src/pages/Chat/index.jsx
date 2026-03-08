import { useState, useEffect } from "react";
import Sidebar from "../../components/Sidebar";
import ChatBoard from "../../components/ChatBoard";
import { logoutMatrix } from "../../services/matrixClient";
import "./chat.scss";

export default function Chat({ client, setClient }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null);

  /* LOAD ROOMS */
  useEffect(() => {
    const loadRooms = () => {
      const allRooms = client.getRooms() || [];
      // Sort by recent activity
      allRooms.sort((a, b) => {
        const lastA = a.timeline.length ? a.timeline[a.timeline.length - 1].getTs() : 0;
        const lastB = b.timeline.length ? b.timeline[b.timeline.length - 1].getTs() : 0;
        return lastB - lastA;
      });
      setRooms([...allRooms]);
    };

    loadRooms();
    client.on("Room", loadRooms);
    client.on("Room.timeline", loadRooms); // Update sorting when new msg arrives

    return () => {
      client.removeListener("Room", loadRooms);
      client.removeListener("Room.timeline", loadRooms);
    };
  }, [client]);

  /* AUTO JOIN INVITE */
  useEffect(() => {
    const handleInvite = async (event, member) => {
      if (
        member.membership === "invite" &&
        member.userId === client.getUserId()
      ) {
        try {
          await client.joinRoom(member.roomId);
          const allRooms = client.getRooms() || [];
          setRooms([...allRooms]);
        } catch (err) {
          console.error("Failed to auto-join invite", err);
        }
      }
    };

    client.on("RoomMember.membership", handleInvite);

    return () => {
      client.removeListener("RoomMember.membership", handleInvite);
    };
  }, [client]);

  const handleLogout = () => {
    logoutMatrix(client);
    setClient(null);
  };

  return (
    <div className="chat-container">
      <Sidebar
        client={client}
        rooms={rooms}
        activeRoomId={activeRoomId}
        onSelectRoom={setActiveRoomId}
        onLogout={handleLogout}
      />

      {activeRoomId ? (
        <ChatBoard client={client} roomId={activeRoomId} />
      ) : (
        <div className="chat-main empty-state">
          <div className="empty-message">
            <div className="empty-icon">💬</div>
            <h2>Matrix Web</h2>
            <p>Send and receive messages without keeping your phone online.</p>
            <p>Use Matrix Web on up to 4 linked devices and 1 phone at the same time.</p>
          </div>
        </div>
      )}
    </div>
  );
}
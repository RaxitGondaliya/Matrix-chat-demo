import { useState } from "react";

export default function Sidebar({ client, rooms, activeRoomId, onSelectRoom, onLogout }) {
    const [newUserId, setNewUserId] = useState("");
    const [loading, setLoading] = useState(false);

    const startChat = async () => {
        if (!newUserId || loading) return;
        setLoading(true);

        try {
            const existing = rooms.find(room => {
                const members = room.getJoinedMembers();
                return members.some(m => m.userId === newUserId);
            });

            if (existing) {
                onSelectRoom(existing.roomId);
            } else {
                const room = await client.createRoom({
                    invite: [newUserId],
                    is_direct: true
                });
                onSelectRoom(room.room_id);
            }
            setNewUserId("");
        } catch (err) {
            console.error(err);
            alert("Failed to create chat. Make sure the Matrix ID is correct.");
        }
        setLoading(false);
    };

    return (
        <div className="chat-sidebar">
            <div className="chat-sidebar-header">
                <div className="profile-section">
                    <div className="avatar">{client.getUserId().charAt(1).toUpperCase()}</div>
                    <span className="user-id" title={client.getUserId()}>
                        {client.getUserId().split(":")[0].replace("@", "")}
                    </span>
                </div>
                <button className="logout-btn" onClick={onLogout} title="Logout">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                        <path d="M16 17v-3H9v-4h7V7l5 5-5 5M14 2a2 2 0 012 2v2h-2V4H5v16h9v-2h2v2a2 2 0 01-2 2H5a2 2 0 01-2-2V4a2 2 0 012-2h9z" />
                    </svg>
                </button>
            </div>

            <div className="chat-search">
                <input
                    placeholder="Start new chat (@user:server.org)"
                    value={newUserId}
                    onChange={(e) => setNewUserId(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && startChat()}
                />
                <button onClick={startChat} disabled={loading || !newUserId}>
                    {loading ? "..." : "+"}
                </button>
            </div>

            <div className="chat-list">
                {rooms.length === 0 ? (
                    <div className="no-chats">No chats yet. Search a user to start.</div>
                ) : (
                    rooms
                        .filter(room => room.getJoinedMembers().length >= 2)
                        .map(room => {
                            const members = room.getJoinedMembers();
                            const other = members.find(m => m.userId !== client.getUserId());
                            const name = other ? other.userId.split(":")[0].replace("@", "") : room.name;

                            // get last message preview
                            const timeline = room.timeline;
                            let lastMsg = "No messages";
                            if (timeline && timeline.length > 0) {
                                const lastEvent = timeline[timeline.length - 1];
                                if (lastEvent.getType() === "m.room.message") {
                                    lastMsg = lastEvent.getContent().body;
                                }
                            }

                            return (
                                <div
                                    key={room.roomId}
                                    className={`chat-user-item ${activeRoomId === room.roomId ? "active" : ""}`}
                                    onClick={() => onSelectRoom(room.roomId)}
                                >
                                    <div className="avatar">
                                        {name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="chat-user-info">
                                        <div className="chat-user-name">{name}</div>
                                        <div className="chat-user-lastmsg">{lastMsg}</div>
                                    </div>
                                </div>
                            );
                        })
                )}
            </div>
        </div>
    );
}

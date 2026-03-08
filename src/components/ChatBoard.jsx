import { useState, useEffect, useRef } from "react";

export default function ChatBoard({ client, roomId }) {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const messagesEndRef = useRef(null);
    const [roomName, setRoomName] = useState("Chat");
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    // Auto-scroll to bottom
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (!roomId) return;

        const room = client.getRoom(roomId);
        if (!room) return;

        // Set room name
        const members = room.getJoinedMembers();
        const other = members.find(m => m.userId !== client.getUserId());
        setRoomName(other ? other.userId.split(":")[0].replace("@", "") : room.name);

        // Initial messages load
        const loadMessages = () => {
            const timeline = room.timeline;
            const msgs = timeline
                .filter(event => event.getType() === "m.room.message")
                .map(event => ({
                    id: event.getId(),
                    sender: event.getSender(),
                    body: event.getContent().body,
                    date: event.getDate() ? new Date(event.getDate()) : new Date(),
                    isMe: event.getSender() === client.getUserId()
                }));
            setMessages(msgs);
            setTimeout(scrollToBottom, 100);
        };

        loadMessages();

        // Listen for new messages in this room
        const handleTimelineEvent = (event, eventRoom, toStartOfTimeline) => {
            if (eventRoom.roomId === roomId && event.getType() === "m.room.message" && !toStartOfTimeline) {
                setMessages(prev => [
                    ...prev,
                    {
                        id: event.getId(),
                        sender: event.getSender(),
                        body: event.getContent().body,
                        date: event.getDate() ? new Date(event.getDate()) : new Date(),
                        isMe: event.getSender() === client.getUserId()
                    }
                ]);
                setTimeout(scrollToBottom, 100);
            }
        };

        client.on("Room.timeline", handleTimelineEvent);

        return () => {
            client.removeListener("Room.timeline", handleTimelineEvent);
        };
    }, [client, roomId]);

    const fetchMoreHistory = async () => {
        if (!roomId || isLoadingHistory) return;
        setIsLoadingHistory(true);
        try {
            const room = client.getRoom(roomId);
            await client.scrollback(room, 50);
            // Timeline is updated, our event listener will catch it, or we just reload messages
            const timeline = room.timeline;
            const msgs = timeline
                .filter(event => event.getType() === "m.room.message")
                .map(event => ({
                    id: event.getId(),
                    sender: event.getSender(),
                    body: event.getContent().body,
                    date: event.getDate() ? new Date(event.getDate()) : new Date(),
                    isMe: event.getSender() === client.getUserId()
                }));
            setMessages(msgs);
        } catch (err) {
            console.error("Failed to load history", err);
        }
        setIsLoadingHistory(false);
    };

    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!newMessage.trim() || !roomId) return;

        try {
            const room = client.getRoom(roomId);
            const membership = room.getMyMembership();

            if (membership !== "join") {
                await client.joinRoom(roomId);
            }

            await client.sendTextMessage(roomId, newMessage);
            setNewMessage("");
            scrollToBottom();
        } catch (err) {
            console.error("Failed to send message", err);
        }
    };

    const formatTime = (date) => {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (!roomId) {
        return (
            <div className="chat-main empty-state">
                <div className="empty-message">
                    <div className="empty-icon">💬</div>
                    <h2>Matrix Chat</h2>
                    <p>Select a user to start messaging</p>
                </div>
            </div>
        );
    }

    return (
        <div className="chat-main">
            <div className="chat-main-header">
                <div className="avatar">{roomName.charAt(0).toUpperCase()}</div>
                <div className="chat-main-info">
                    <div className="chat-main-name">{roomName}</div>
                    <div className="chat-main-status">Online</div>
                </div>
            </div>

            <div className="chat-messages">
                {messages.length >= 20 && (
                    <div className="load-more" onClick={fetchMoreHistory}>
                        {isLoadingHistory ? "Loading..." : "Load older messages"}
                    </div>
                )}

                {messages.map((m) => (
                    <div key={m.id} className={`message-wrapper ${m.isMe ? 'message-out' : 'message-in'}`}>
                        <div className="message">
                            <span className="message-body">{m.body}</span>
                            <span className="message-time">{formatTime(m.date)}</span>
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form className="chat-input-area" onSubmit={sendMessage}>
                <button type="button" className="icon-btn">
                    😊
                </button>
                <button type="button" className="icon-btn">
                    📎
                </button>
                <input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message"
                />
                <button type="submit" className="send-btn" disabled={!newMessage.trim()}>
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                        <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path>
                    </svg>
                </button>
            </form>
        </div>
    );
}

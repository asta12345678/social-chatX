import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import API from '../api.js';

const socket = io('http://localhost:5000');

export default function Chat() {
  const me = JSON.parse(localStorage.getItem('user'));
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [onlineIds, setOnlineIds] = useState([]);
  const [typingFrom, setTypingFrom] = useState(null);
  const bottomRef = useRef(null);
  const selectedRef = useRef(null);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    socket.emit('join', me.id);
    API.get('/messages/users').then((res) => setUsers(res.data));

    socket.on('onlineUsers', (ids) => setOnlineIds(ids));
    socket.on('newMessage', (msg) => {
      const other = selectedRef.current?._id;
      if (msg.sender === other || msg.receiver === other) {
        setMessages((prev) => [...prev, msg]);
      }
    });
    socket.on('typing', (senderId) => {
      setTypingFrom(senderId);
      setTimeout(() => setTypingFrom(null), 1500);
    });

    return () => {
      socket.off('onlineUsers');
      socket.off('newMessage');
      socket.off('typing');
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openChat = async (user) => {
    setSelected(user);
    const res = await API.get('/messages/' + user._id);
    setMessages(res.data);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    socket.emit('sendMessage', { sender: me.id, receiver: selected._id, text });
    setText('');
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    if (selected) socket.emit('typing', { sender: me.id, receiver: selected._id });
  };

  const logout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  return (
    <div className="chat-app">
      <div className="sidebar">
        <div className="sidebar-header">
          <b>{me.username}</b>
          <button onClick={logout}>Logout</button>
        </div>
        {users.map((u) => (
          <div
            key={u._id}
            className={'user-item' + (selected?._id === u._id ? ' active' : '')}
            onClick={() => openChat(u)}
          >
            <span>{u.username}</span>
            {onlineIds.includes(u._id) && <span className="online-dot"></span>}
          </div>
        ))}
      </div>

      <div className="chat-window">
        {selected ? (
          <>
            <div className="chat-header">
              {selected.username}
              {typingFrom === selected._id && <small> typing...</small>}
            </div>
            <div className="messages">
              {messages.map((m) => (
                <div key={m._id} className={'bubble ' + (m.sender === me.id ? 'mine' : 'theirs')}>
                  {m.text}
                </div>
              ))}
              <div ref={bottomRef}></div>
            </div>
            <form className="send-box" onSubmit={sendMessage}>
              <input value={text} onChange={handleTyping} placeholder="Type a message" />
              <button type="submit">Send</button>
            </form>
          </>
        ) : (
          <div className="empty">Select a user to start chatting</div>
        )}
      </div>
    </div>
  );
}
const tokenInput = document.querySelector('#token');
const ticketInput = document.querySelector('#ticketId');
const status = document.querySelector('#status');
const events = document.querySelector('#events');
let socket;

function log(label, value) {
  const line = `${new Date().toLocaleTimeString()}  ${label}\n${JSON.stringify(value, null, 2)}\n\n`;
  events.textContent = line + events.textContent;
}

function watchEvents(activeSocket) {
  for (const name of ['ticket:created', 'ticket:updated', 'comment:added', 'ticket:typing', 'agents:presence']) {
    activeSocket.on(name, (payload) => {
      if (payload.ticketId && payload.ticket) ticketInput.value = payload.ticketId;
      log(name, payload);
    });
  }
  activeSocket.on('connect', () => {
    status.textContent = 'connected';
    const ticketId = ticketInput.value.trim();
    activeSocket.emit('session:resume', { ticketIds: ticketId ? [ticketId] : [] }, (ack) => log('session:resume acknowledgement', ack));
  });
  activeSocket.on('disconnect', (reason) => { status.textContent = `disconnected (${reason})`; });
  activeSocket.on('connect_error', (error) => { status.textContent = 'connection rejected'; log('connect_error', error.message); });
}

document.querySelector('#connect').addEventListener('click', () => {
  if (!tokenInput.value.trim()) { status.textContent = 'paste an access token first'; return; }
  if (socket) socket.disconnect();
  socket = io({ auth: { token: tokenInput.value.trim() }, autoConnect: false, reconnection: true });
  watchEvents(socket);
  status.textContent = 'connecting';
  socket.connect();
});

document.querySelector('#join').addEventListener('click', () => {
  const ticketId = ticketInput.value.trim();
  if (!socket?.connected || !ticketId) { status.textContent = 'connect and enter a ticket ID first'; return; }
  socket.emit('ticket:join', { ticketId }, (ack) => log('ticket:join acknowledgement', ack));
});

document.querySelector('#disconnect').addEventListener('click', () => {
  socket?.disconnect();
  status.textContent = 'disconnected';
});

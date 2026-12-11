let io;

function setSocketServer(value) { io = value; }
function getSocketServer() { return io; }

function emitTicketEvent(eventName, data) {
  if (!io) return;
  const rooms = [`tenant:${data.tenantId}:staff`, `ticket:${data.ticketId}`];
  if (data.customerId) rooms.push(`user:${data.customerId}`);
  io.to(rooms).emit(eventName, data);
}

module.exports = { setSocketServer, getSocketServer, emitTicketEvent };

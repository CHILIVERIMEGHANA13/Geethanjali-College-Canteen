const http = require('http');
const fs = require('fs');
const path = require('path');
const { sendJson, readBody } = require('./utils/httpHelpers');
const { getOrders, saveOrders } = require('./utils/storage');
const PORT = process.env.PORT || 3000;
const menu = [
  { id: 1, name: 'Veg Biryani', price: 120 },
  { id: 2, name: 'Masala Dosa', price: 60 },
  { id: 3, name: 'Tea', price: 15 }
];
async function handleApi(req, res, url) {
  if (url.pathname === '/api/v1/menu' && req.method === 'GET') return sendJson(res, 200, { success: true, data: menu });
  if (url.pathname === '/api/v1/orders' && req.method === 'GET') {
    const orders = await getOrders();
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const limit = Math.max(1, Math.min(20, Number(url.searchParams.get('limit')) || 5));
    return sendJson(res, 200, { success: true, data: orders.slice((page - 1) * limit, page * limit), page, limit, total: orders.length });
  }
  if (url.pathname === '/api/v1/orders' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body.studentName || !body.items || !Array.isArray(body.items) || body.items.length === 0) return sendJson(res, 400, { success: false, error: { message: 'Student name and at least one item are required.' } });
    const items = body.items.map(item => ({ id: Number(item.id), quantity: Number(item.quantity) })).filter(item => menu.some(m => m.id === item.id) && Number.isInteger(item.quantity) && item.quantity > 0);
    if (!items.length) return sendJson(res, 400, { success: false, error: { message: 'Please select valid item quantities.' } });
    const subtotal = items.reduce((sum, item) => sum + menu.find(m => m.id === item.id).price * item.quantity, 0);
    const gst = Number((subtotal * 0.05).toFixed(2));
    const order = { id: Date.now().toString(), studentName: String(body.studentName).trim(), items: items.map(item => ({ ...menu.find(m => m.id === item.id), quantity: item.quantity })), subtotal, gst, total: Number((subtotal + gst).toFixed(2)), createdAt: new Date().toISOString() };
    const orders = await getOrders(); orders.unshift(order); await saveOrders(orders);
    res.setHeader('Location', `/api/v1/orders/${order.id}`);
    return sendJson(res, 201, { success: true, message: 'Order placed successfully!', data: order });
  }
  const match = url.pathname.match(/^\/api\/v1\/orders\/(\d+)$/);
  if (match) {
    const orders = await getOrders(); const index = orders.findIndex(order => order.id === match[1]);
    if (index < 0) return sendJson(res, 404, { success: false, error: { message: 'Order not found.' } });
    if (req.method === 'GET') return sendJson(res, 200, { success: true, data: orders[index] });
    if (req.method === 'DELETE') { orders.splice(index, 1); await saveOrders(orders); res.writeHead(204); return res.end(); }
    if (req.method === 'PUT' || req.method === 'PATCH') {
      const body = await readBody(req);
      if (body.studentName) orders[index].studentName = String(body.studentName).trim();
      await saveOrders(orders); return sendJson(res, 200, { success: true, data: orders[index] });
    }
  }
  return sendJson(res, 405, { success: false, error: { message: 'Method or endpoint not supported.' } });
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    const requested = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const filePath = path.join(__dirname, 'public', path.normalize(requested));
    if (!filePath.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end('Forbidden'); }
    fs.readFile(filePath, (error, content) => {
      if (error) { res.writeHead(404); return res.end('Page not found'); }
      const type = filePath.endsWith('.css') ? 'text/css' : filePath.endsWith('.js') ? 'text/javascript' : 'text/html';
      res.writeHead(200, { 'Content-Type': type }); res.end(content);
    });
  } catch (error) { sendJson(res, 500, { success: false, error: { message: error.message || 'Server error' } }); }
});
server.listen(PORT, () => console.log(`Geethanjali College Canteen running at http://localhost:${PORT}`));

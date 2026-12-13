const menuElement = document.getElementById('menu');
const summaryElement = document.getElementById('summary');
const quantities = { 1: 0, 2: 0, 3: 0 };
let menuItems = [];
async function loadMenu() {
  const response = await fetch('/api/v1/menu');
  const result = await response.json(); menuItems = result.data;
  menuElement.innerHTML = menuItems.map(item => `<article class="food"><h3>${item.name}</h3><div class="price">₹${item.price}</div><div class="qty"><button type="button" data-id="${item.id}" data-change="-1">−</button><span id="qty-${item.id}">0</span><button type="button" data-id="${item.id}" data-change="1">+</button></div></article>`).join('');
}
function updateSummary() {
  const selected = menuItems.filter(item => quantities[item.id] > 0);
  if (!selected.length) { summaryElement.textContent = 'Choose items from the menu to begin.'; return; }
  const subtotal = selected.reduce((sum, item) => sum + item.price * quantities[item.id], 0);
  summaryElement.innerHTML = selected.map(item => `<div>${item.name} × ${quantities[item.id]} = ₹${item.price * quantities[item.id]}</div>`).join('') + `<hr>Subtotal: ₹${subtotal}<br>GST (5%): ₹${(subtotal * .05).toFixed(2)}<br><strong>Total: ₹${(subtotal * 1.05).toFixed(2)}</strong>`;
}
menuElement.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]'); if (!button) return;
  const id = Number(button.dataset.id); quantities[id] = Math.max(0, quantities[id] + Number(button.dataset.change));
  document.getElementById(`qty-${id}`).textContent = quantities[id]; updateSummary();
});
document.getElementById('placeOrder').addEventListener('click', async () => {
  const studentName = document.getElementById('studentName').value.trim();
  const items = Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({ id: Number(id), quantity }));
  const message = document.getElementById('message');
  if (!studentName || !items.length) { message.textContent = 'Enter your name and select at least one food item.'; return; }
  try {
    const response = await fetch('/api/v1/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentName, items }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error.message);
    const order = result.data;
    message.innerHTML = `<div class="bill"><strong>Order confirmed!</strong><br>Student: ${order.studentName}<br>Order ID: ${order.id}<br>Subtotal: ₹${order.subtotal.toFixed(2)}<br>GST: ₹${order.gst.toFixed(2)}<br><strong>Total: ₹${order.total.toFixed(2)}</strong></div>`;
    Object.keys(quantities).forEach(id => { quantities[id] = 0; document.getElementById(`qty-${id}`).textContent = '0'; });
    document.getElementById('studentName').value = '';
    document.getElementById('placeOrder').disabled = true;
    document.getElementById('newOrder').hidden = false;
    updateSummary(); await loadOrders();
  } catch (error) { message.textContent = error.message; }
});
async function loadOrders() {
  const response = await fetch('/api/v1/orders?page=1&limit=5'); const result = await response.json();
  document.getElementById('orders').innerHTML = result.data.length ? result.data.map(order => `<div class="order-row"><strong>${order.studentName}</strong> — ₹${order.total.toFixed(2)} <small>(Order ${order.id})</small></div>`).join('') : 'No orders yet.';
}
loadMenu().then(loadOrders).catch(error => document.getElementById('message').textContent = error.message);


document.getElementById('newOrder').addEventListener('click', () => {
  Object.keys(quantities).forEach(id => {
    quantities[id] = 0;
    const quantityElement = document.getElementById(`qty-${id}`);
    if (quantityElement) quantityElement.textContent = '0';
  });
  document.getElementById('studentName').value = '';
  document.getElementById('message').textContent = '';
  document.getElementById('placeOrder').disabled = false;
  document.getElementById('newOrder').hidden = true;
  updateSummary();
  document.getElementById('studentName').focus();
});

const fs = require('fs');
const path = require('path');
const filePath = path.join(__dirname, '..', 'data', 'records.json');
async function getOrders() {
  try { return JSON.parse(await fs.promises.readFile(filePath, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
async function saveOrders(orders) {
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, JSON.stringify(orders, null, 2));
}
module.exports = { getOrders, saveOrders };

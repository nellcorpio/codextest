const inventory = [
  { sku: 'FR-101', name: 'Bananas (1 lb)', category: 'Produce', price: 0.89, stock: 52 },
  { sku: 'FR-102', name: 'Apples Gala (1 lb)', category: 'Produce', price: 1.49, stock: 43 },
  { sku: 'VG-210', name: 'Spinach Bundle', category: 'Produce', price: 2.29, stock: 18 },
  { sku: 'DA-315', name: 'Whole Milk 1 Gal', category: 'Dairy', price: 3.79, stock: 27 },
  { sku: 'DA-318', name: 'Cheddar Cheese 8oz', category: 'Dairy', price: 4.25, stock: 15 },
  { sku: 'PK-404', name: 'Pasta Penne 16oz', category: 'Pantry', price: 1.59, stock: 35 },
  { sku: 'PK-408', name: 'Tomato Sauce 24oz', category: 'Pantry', price: 2.19, stock: 22 },
  { sku: 'BK-510', name: 'Whole Wheat Bread', category: 'Bakery', price: 2.99, stock: 13 },
  { sku: 'ME-622', name: 'Chicken Breast (1 lb)', category: 'Meat', price: 6.75, stock: 26 },
  { sku: 'FR-138', name: 'Orange Juice 52oz', category: 'Beverages', price: 3.29, stock: 19 }
];

const cart = new Map();
const heldSales = [];

const refs = {
  clock: document.getElementById('clock'),
  searchInput: document.getElementById('searchInput'),
  categoryFilter: document.getElementById('categoryFilter'),
  productGrid: document.getElementById('productGrid'),
  cartItems: document.getElementById('cartItems'),
  discountInput: document.getElementById('discountInput'),
  taxInput: document.getElementById('taxInput'),
  subtotalValue: document.getElementById('subtotalValue'),
  discountValue: document.getElementById('discountValue'),
  taxValue: document.getElementById('taxValue'),
  totalValue: document.getElementById('totalValue'),
  amountPaid: document.getElementById('amountPaid'),
  changeValue: document.getElementById('changeValue'),
  paymentMethod: document.getElementById('paymentMethod'),
  checkoutBtn: document.getElementById('checkoutBtn'),
  newSaleBtn: document.getElementById('newSaleBtn'),
  saveDraftBtn: document.getElementById('saveDraftBtn'),
  restoreDraftBtn: document.getElementById('restoreDraftBtn'),
  holdSaleBtn: document.getElementById('holdSaleBtn'),
  receiptDialog: document.getElementById('receiptDialog'),
  receiptMeta: document.getElementById('receiptMeta'),
  receiptLines: document.getElementById('receiptLines'),
  receiptTotals: document.getElementById('receiptTotals'),
  printReceiptBtn: document.getElementById('printReceiptBtn'),
  closeReceiptBtn: document.getElementById('closeReceiptBtn')
};

function money(value) {
  return `$${value.toFixed(2)}`;
}

function syncClock() {
  refs.clock.textContent = new Date().toLocaleString();
}

function getInventoryItem(sku) {
  return inventory.find((item) => item.sku === sku);
}

function populateCategories() {
  const categories = [...new Set(inventory.map((p) => p.category))].sort();
  for (const cat of categories) {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    refs.categoryFilter.append(option);
  }
}

function renderProducts() {
  const search = refs.searchInput.value.trim().toLowerCase();
  const category = refs.categoryFilter.value;

  const filtered = inventory.filter((item) => {
    const matchesText = item.name.toLowerCase().includes(search) || item.sku.toLowerCase().includes(search);
    const matchesCategory = category === 'all' || item.category === category;
    return matchesText && matchesCategory;
  });

  refs.productGrid.innerHTML = '';
  for (const item of filtered) {
    const card = document.createElement('article');
    card.className = 'product-card';
    const isLow = item.stock <= 15;

    card.innerHTML = `
      <h3>${item.name}</h3>
      <small>${item.sku} • ${item.category}</small>
      <strong>${money(item.price)}</strong>
      <small class="stock ${isLow ? 'low' : ''}">Stock: ${item.stock}</small>
      <button ${item.stock <= 0 ? 'disabled' : ''}>Add Item</button>
    `;

    card.querySelector('button').addEventListener('click', () => addToCart(item.sku));
    refs.productGrid.append(card);
  }
}

function addToCart(sku) {
  const item = getInventoryItem(sku);
  const existingQty = cart.get(sku)?.qty || 0;
  if (existingQty >= item.stock) {
    alert('Not enough inventory for this item.');
    return;
  }

  cart.set(sku, {
    sku,
    name: item.name,
    price: item.price,
    qty: existingQty + 1
  });

  renderCart();
}

function changeQty(sku, delta) {
  const line = cart.get(sku);
  if (!line) {
    return;
  }
  const item = getInventoryItem(sku);
  const next = line.qty + delta;

  if (next <= 0) {
    cart.delete(sku);
  } else if (next <= item.stock) {
    line.qty = next;
    cart.set(sku, line);
  }

  renderCart();
}

function getTotals() {
  const discountPct = Number(refs.discountInput.value) || 0;
  const taxPct = Number(refs.taxInput.value) || 0;

  let subtotal = 0;
  cart.forEach((line) => {
    subtotal += line.price * line.qty;
  });

  const discount = subtotal * (discountPct / 100);
  const taxable = Math.max(subtotal - discount, 0);
  const tax = taxable * (taxPct / 100);
  const total = taxable + tax;
  const paid = Number(refs.amountPaid.value) || 0;
  const change = Math.max(paid - total, 0);

  return { subtotal, discount, tax, total, paid, change, discountPct, taxPct };
}

function renderCart() {
  refs.cartItems.innerHTML = '';

  if (cart.size === 0) {
    refs.cartItems.textContent = 'No items in cart.';
  }

  cart.forEach((line) => {
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <span>${line.name}</span>
      <div class="qty-controls">
        <button aria-label="decrease">-</button>
        <strong>${line.qty}</strong>
        <button aria-label="increase">+</button>
      </div>
      <span>${money(line.price * line.qty)}</span>
      <button aria-label="remove">x</button>
    `;

    const [minusBtn, plusBtn] = row.querySelectorAll('.qty-controls button');
    minusBtn.addEventListener('click', () => changeQty(line.sku, -1));
    plusBtn.addEventListener('click', () => changeQty(line.sku, 1));
    row.querySelector('[aria-label="remove"]').addEventListener('click', () => {
      cart.delete(line.sku);
      renderCart();
    });

    refs.cartItems.append(row);
  });

  const totals = getTotals();
  refs.subtotalValue.textContent = money(totals.subtotal);
  refs.discountValue.textContent = `-${money(totals.discount)}`;
  refs.taxValue.textContent = money(totals.tax);
  refs.totalValue.textContent = money(totals.total);
  refs.changeValue.textContent = money(totals.change);
}

function resetSale() {
  cart.clear();
  refs.discountInput.value = '0';
  refs.amountPaid.value = '0';
  renderCart();
}

function saveDraft() {
  const draft = {
    cart: [...cart.values()],
    discount: refs.discountInput.value,
    tax: refs.taxInput.value,
    amountPaid: refs.amountPaid.value,
    paymentMethod: refs.paymentMethod.value
  };
  localStorage.setItem('freshmart-draft', JSON.stringify(draft));
  alert('Draft saved.');
}

function restoreDraft() {
  const raw = localStorage.getItem('freshmart-draft');
  if (!raw) {
    alert('No draft found.');
    return;
  }

  const draft = JSON.parse(raw);
  cart.clear();
  for (const line of draft.cart || []) {
    cart.set(line.sku, line);
  }
  refs.discountInput.value = draft.discount ?? '0';
  refs.taxInput.value = draft.tax ?? '7.5';
  refs.amountPaid.value = draft.amountPaid ?? '0';
  refs.paymentMethod.value = draft.paymentMethod ?? 'Cash';
  renderCart();
}

function holdCurrentSale() {
  if (cart.size === 0) {
    alert('Cart is empty.');
    return;
  }

  heldSales.push({
    lines: [...cart.values()],
    discount: refs.discountInput.value,
    tax: refs.taxInput.value,
    paymentMethod: refs.paymentMethod.value
  });

  resetSale();
  alert(`Sale put on hold. Held tickets: ${heldSales.length}`);
}

function reduceInventoryFromCart() {
  cart.forEach((line) => {
    const item = getInventoryItem(line.sku);
    item.stock -= line.qty;
  });
}

function checkout() {
  if (cart.size === 0) {
    alert('Cannot checkout an empty cart.');
    return;
  }

  const totals = getTotals();
  if (totals.paid < totals.total) {
    alert('Amount paid is less than total due.');
    return;
  }

  reduceInventoryFromCart();
  renderProducts();
  showReceipt(totals);
  localStorage.removeItem('freshmart-draft');
  resetSale();
}

function showReceipt(totals) {
  const ticket = `TX-${Date.now().toString().slice(-6)}`;
  refs.receiptMeta.textContent = `${new Date().toLocaleString()} | ${ticket} | ${refs.paymentMethod.value}`;

  refs.receiptLines.innerHTML = '';
  cart.forEach((line) => {
    const lineDiv = document.createElement('div');
    lineDiv.textContent = `${line.qty} x ${line.name} .... ${money(line.qty * line.price)}`;
    refs.receiptLines.append(lineDiv);
  });

  refs.receiptTotals.innerHTML = `
    <div>Subtotal: ${money(totals.subtotal)}</div>
    <div>Discount (${totals.discountPct}%): -${money(totals.discount)}</div>
    <div>Tax (${totals.taxPct}%): ${money(totals.tax)}</div>
    <div><strong>Total: ${money(totals.total)}</strong></div>
    <div>Paid: ${money(totals.paid)}</div>
    <div>Change: ${money(totals.change)}</div>
  `;

  refs.receiptDialog.showModal();
}

refs.searchInput.addEventListener('input', renderProducts);
refs.categoryFilter.addEventListener('change', renderProducts);
refs.discountInput.addEventListener('input', renderCart);
refs.taxInput.addEventListener('input', renderCart);
refs.amountPaid.addEventListener('input', renderCart);
refs.checkoutBtn.addEventListener('click', checkout);
refs.newSaleBtn.addEventListener('click', resetSale);
refs.saveDraftBtn.addEventListener('click', saveDraft);
refs.restoreDraftBtn.addEventListener('click', restoreDraft);
refs.holdSaleBtn.addEventListener('click', holdCurrentSale);
refs.closeReceiptBtn.addEventListener('click', () => refs.receiptDialog.close());
refs.printReceiptBtn.addEventListener('click', () => window.print());

populateCategories();
renderProducts();
renderCart();
syncClock();
setInterval(syncClock, 1000);

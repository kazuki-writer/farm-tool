// ==============================
// 農家の経営ノート - アプリ本体
// ==============================

const STORAGE_KEY_INV = "farmtool_inventory";
const STORAGE_KEY_CROP = "farmtool_crops";

// ---------- サンプルデータ ----------
const SAMPLE_INVENTORY = [
  { id: "i1", name: "化成肥料8-8-8", category: "肥料", quantity: 8, unit: "袋", unitPrice: 2500, purchaseDate: "2026-03-10", minStock: 3, memo: "JAで購入" },
  { id: "i2", name: "有機石灰", category: "肥料", quantity: 2, unit: "袋", unitPrice: 900, purchaseDate: "2026-02-20", minStock: 3, memo: "" },
  { id: "i3", name: "殺虫剤アディオン乳剤", category: "農薬", quantity: 1, unit: "本", unitPrice: 3200, purchaseDate: "2026-04-01", minStock: 2, memo: "希釈して使用" },
  { id: "i4", name: "殺菌剤ダコニール", category: "農薬", quantity: 5, unit: "本", unitPrice: 2100, purchaseDate: "2026-04-05", minStock: 2, memo: "" },
  { id: "i5", name: "液体肥料ハイポネックス", category: "肥料", quantity: 4, unit: "L", unitPrice: 1500, purchaseDate: "2026-03-25", minStock: 2, memo: "葉面散布用" },
];

const SAMPLE_CROPS = [
  { id: "c1", name: "米", sales: 850000, fertilizerCost: 60000, pesticideCost: 30000, seedCost: 20000, materialCost: 15000, fuelCost: 40000, otherCost: 10000, workHours: 200, hourlyWage: 1000, workerCount: 2 },
  { id: "c2", name: "トマト", sales: 620000, fertilizerCost: 35000, pesticideCost: 25000, seedCost: 18000, materialCost: 40000, fuelCost: 12000, otherCost: 8000, workHours: 260, hourlyWage: 1000, workerCount: 2 },
  { id: "c3", name: "きゅうり", sales: 310000, fertilizerCost: 18000, pesticideCost: 12000, seedCost: 9000, materialCost: 15000, fuelCost: 6000, otherCost: 4000, workHours: 140, hourlyWage: 1000, workerCount: 1 },
  { id: "c4", name: "ナス", sales: 180000, fertilizerCost: 12000, pesticideCost: 8000, seedCost: 6000, materialCost: 9000, fuelCost: 4000, otherCost: 3000, workHours: 90, hourlyWage: 1000, workerCount: 1 },
];

// ---------- データ読み書き ----------
function loadInventory() {
  const raw = localStorage.getItem(STORAGE_KEY_INV);
  if (raw) return JSON.parse(raw);
  saveInventory(SAMPLE_INVENTORY);
  return SAMPLE_INVENTORY.slice();
}

function saveInventory(list) {
  localStorage.setItem(STORAGE_KEY_INV, JSON.stringify(list));
}

function loadCrops() {
  const raw = localStorage.getItem(STORAGE_KEY_CROP);
  if (raw) return JSON.parse(raw);
  saveCrops(SAMPLE_CROPS);
  return SAMPLE_CROPS.slice();
}

function saveCrops(list) {
  localStorage.setItem(STORAGE_KEY_CROP, JSON.stringify(list));
}

let inventory = loadInventory();
let crops = loadCrops();

// ---------- ユーティリティ ----------
function formatYen(num) {
  const rounded = Math.round(num || 0);
  return "¥" + rounded.toLocaleString("ja-JP");
}

function uid(prefix) {
  return prefix + "_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
}

function calcCrop(crop) {
  const expenseTotal =
    (Number(crop.fertilizerCost) || 0) +
    (Number(crop.pesticideCost) || 0) +
    (Number(crop.seedCost) || 0) +
    (Number(crop.materialCost) || 0) +
    (Number(crop.fuelCost) || 0) +
    (Number(crop.otherCost) || 0);

  const laborCost =
    (Number(crop.workHours) || 0) *
    (Number(crop.hourlyWage) || 0) *
    (Number(crop.workerCount) || 0);

  const sales = Number(crop.sales) || 0;
  const profit = sales - expenseTotal - laborCost;
  const profitRate = sales > 0 ? (profit / sales) * 100 : 0;

  return { expenseTotal, laborCost, sales, profit, profitRate };
}

// ---------- タブ切り替え ----------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-page").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "dashboard") renderDashboard();
  });
});

// ==============================
// ダッシュボード
// ==============================
function renderDashboard() {
  // 在庫アラート
  const lowStockBox = document.getElementById("lowStockAlert");
  const lowItems = inventory.filter((item) => Number(item.quantity) <= Number(item.minStock || 0));

  if (lowItems.length === 0) {
    lowStockBox.className = "low-stock-box empty";
    lowStockBox.innerHTML = "<strong>✅ 在庫が少ない品目はありません</strong>";
  } else {
    lowStockBox.className = "low-stock-box";
    lowStockBox.innerHTML = lowItems
      .map(
        (item) => `
      <div class="low-stock-item">
        <span>${escapeHtml(item.name)}（${escapeHtml(item.category)}）</span>
        <span class="badge">残り ${item.quantity}${escapeHtml(item.unit)}</span>
      </div>`
      )
      .join("");
  }

  // 作物ごとの収支カード
  const cardGrid = document.getElementById("cropSummaryCards");
  if (crops.length === 0) {
    cardGrid.innerHTML = '<p class="empty-msg">まだ作物が登録されていません。「作物収支」タブから追加してください。</p>';
    return;
  }

  cardGrid.innerHTML = crops
    .map((crop) => {
      const r = calcCrop(crop);
      const profitClass = r.profit >= 0 ? "profit-positive" : "profit-negative";
      return `
      <div class="crop-card">
        <h3>🌱 ${escapeHtml(crop.name)}</h3>
        <div class="row"><span>売上</span><span>${formatYen(r.sales)}</span></div>
        <div class="row"><span>経費合計</span><span>${formatYen(r.expenseTotal)}</span></div>
        <div class="row"><span>人件費</span><span>${formatYen(r.laborCost)}</span></div>
        <div class="row total ${profitClass}"><span>粗利</span><span>${formatYen(r.profit)}</span></div>
        <div class="row ${profitClass}"><span>粗利率</span><span>${r.profitRate.toFixed(1)}%</span></div>
      </div>`;
    })
    .join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str == null ? "" : String(str);
  return div.innerHTML;
}

// ==============================
// 在庫管理
// ==============================
const invForm = document.getElementById("invForm");
const invCancelEdit = document.getElementById("invCancelEdit");
const invFormTitle = document.getElementById("invFormTitle");

invForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const id = document.getElementById("invId").value;
  const data = {
    id: id || uid("i"),
    name: document.getElementById("invName").value.trim(),
    category: document.getElementById("invCategory").value,
    quantity: Number(document.getElementById("invQuantity").value) || 0,
    unit: document.getElementById("invUnit").value,
    unitPrice: Number(document.getElementById("invUnitPrice").value) || 0,
    purchaseDate: document.getElementById("invPurchaseDate").value,
    minStock: Number(document.getElementById("invMinStock").value) || 0,
    memo: document.getElementById("invMemo").value.trim(),
  };

  if (!data.name) return;

  if (id) {
    const idx = inventory.findIndex((it) => it.id === id);
    if (idx !== -1) inventory[idx] = data;
  } else {
    inventory.push(data);
  }

  saveInventory(inventory);
  resetInvForm();
  renderInventory();
});

invCancelEdit.addEventListener("click", resetInvForm);

function resetInvForm() {
  invForm.reset();
  document.getElementById("invId").value = "";
  invFormTitle.textContent = "新規登録";
  invCancelEdit.style.display = "none";
}

function startEditInv(id) {
  const item = inventory.find((it) => it.id === id);
  if (!item) return;

  document.getElementById("invId").value = item.id;
  document.getElementById("invName").value = item.name;
  document.getElementById("invCategory").value = item.category;
  document.getElementById("invQuantity").value = item.quantity;
  document.getElementById("invUnit").value = item.unit;
  document.getElementById("invUnitPrice").value = item.unitPrice;
  document.getElementById("invPurchaseDate").value = item.purchaseDate || "";
  document.getElementById("invMinStock").value = item.minStock;
  document.getElementById("invMemo").value = item.memo || "";

  invFormTitle.textContent = "編集中：" + item.name;
  invCancelEdit.style.display = "inline-block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteInv(id) {
  const item = inventory.find((it) => it.id === id);
  if (!item) return;
  if (!confirm(`「${item.name}」を削除しますか？`)) return;
  inventory = inventory.filter((it) => it.id !== id);
  saveInventory(inventory);
  renderInventory();
}

function changeQty(id, diff) {
  const item = inventory.find((it) => it.id === id);
  if (!item) return;
  const next = Math.round(((Number(item.quantity) || 0) + diff) * 10) / 10;
  item.quantity = Math.max(0, next);
  saveInventory(inventory);
  renderInventory();
}

document.getElementById("invSearch").addEventListener("input", renderInventory);
document.getElementById("invFilterCategory").addEventListener("change", renderInventory);

function renderInventory() {
  const listEl = document.getElementById("inventoryList");
  const keyword = document.getElementById("invSearch").value.trim().toLowerCase();
  const categoryFilter = document.getElementById("invFilterCategory").value;

  // 登録順（現在の一覧順）を維持したまま、検索・絞り込みのみ行う
  const filtered = inventory.filter((item) => {
    const matchName = item.name.toLowerCase().includes(keyword);
    const matchCategory = categoryFilter === "all" || item.category === categoryFilter;
    return matchName && matchCategory;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<p class="empty-msg">該当する在庫がありません。</p>';
    return;
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const isLow = Number(item.quantity) <= Number(item.minStock || 0);
      return `
      <div class="inv-item ${isLow ? "low" : ""}">
        ${isLow ? '<div class="low-stock-banner">⚠ 在庫残りわずか</div>' : ""}
        <div class="inv-item-top">
          <div>
            <span class="inv-item-name">${escapeHtml(item.name)}</span>
            <span class="inv-item-tag tag-${escapeHtml(item.category)}">${escapeHtml(item.category)}</span>
            ${isLow ? '<span class="inv-item-tag tag-low">在庫少</span>' : ""}
          </div>
        </div>
        <div class="inv-item-meta">
          単価 ${formatYen(item.unitPrice)} ／ 購入日 ${escapeHtml(item.purchaseDate || "未登録")}
          ${item.memo ? "／ " + escapeHtml(item.memo) : ""}
          <br>${isLow
            ? `<span class="low-stock-count">現在 ${item.quantity}${escapeHtml(item.unit)} / 警告ライン ${item.minStock}${escapeHtml(item.unit)}</span>`
            : `警告ライン：${item.minStock}${escapeHtml(item.unit)}`}
        </div>
        <div class="inv-item-qty">
          <button class="qty-btn" onclick="changeQty('${item.id}', -1)">－</button>
          <span class="qty-value">${item.quantity} ${escapeHtml(item.unit)}</span>
          <button class="qty-btn" onclick="changeQty('${item.id}', 1)">＋</button>
        </div>
        <div class="inv-item-actions">
          <button class="btn-small btn-secondary" onclick="startEditInv('${item.id}')">編集</button>
          <button class="btn-small btn-danger" onclick="deleteInv('${item.id}')">削除</button>
        </div>
      </div>`;
    })
    .join("");
}

// ==============================
// 作物収支
// ==============================
const cropAddForm = document.getElementById("cropAddForm");

cropAddForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const nameInput = document.getElementById("cropName");
  const name = nameInput.value.trim();
  if (!name) return;

  crops.push({
    id: uid("c"),
    name,
    sales: 0,
    fertilizerCost: 0,
    pesticideCost: 0,
    seedCost: 0,
    materialCost: 0,
    fuelCost: 0,
    otherCost: 0,
    workHours: 0,
    hourlyWage: 0,
    workerCount: 0,
  });

  saveCrops(crops);
  nameInput.value = "";
  renderCrops();
});

function deleteCrop(id) {
  const crop = crops.find((c) => c.id === id);
  if (!crop) return;
  if (!confirm(`「${crop.name}」を削除しますか？（入力した収支データも削除されます）`)) return;
  crops = crops.filter((c) => c.id !== id);
  saveCrops(crops);
  renderCrops();
}

function updateCropField(id, field, value) {
  const crop = crops.find((c) => c.id === id);
  if (!crop) return;
  crop[field] = Number(value) || 0;
  saveCrops(crops);
  renderCropResult(id);
}

function renderCropResult(id) {
  const crop = crops.find((c) => c.id === id);
  if (!crop) return;
  const r = calcCrop(crop);
  const el = document.getElementById("result-" + id);
  if (!el) return;
  const profitClass = r.profit >= 0 ? "profit-positive" : "profit-negative";
  el.innerHTML = `
    <div class="row"><span>経費合計</span><span>${formatYen(r.expenseTotal)}</span></div>
    <div class="row"><span>人件費（自動計算）</span><span>${formatYen(r.laborCost)}</span></div>
    <div class="row final ${profitClass}"><span>粗利</span><span>${formatYen(r.profit)}（${r.profitRate.toFixed(1)}%）</span></div>
  `;
}

const EXPENSE_FIELDS = [
  ["fertilizerCost", "肥料代"],
  ["pesticideCost", "農薬代"],
  ["seedCost", "種苗代"],
  ["materialCost", "資材代"],
  ["fuelCost", "燃料代"],
  ["otherCost", "その他経費"],
];

function renderCrops() {
  const listEl = document.getElementById("cropList");

  if (crops.length === 0) {
    listEl.innerHTML = '<p class="empty-msg">まだ作物が登録されていません。上のフォームから追加してください。</p>';
    return;
  }

  listEl.innerHTML = crops
    .map((crop) => {
      const expenseInputs = EXPENSE_FIELDS.map(
        ([field, label]) => `
        <label>${label}
          <input type="number" value="${crop[field] || 0}" inputmode="numeric"
            onchange="updateCropField('${crop.id}', '${field}', this.value)">
        </label>`
      ).join("");

      return `
      <div class="crop-detail">
        <div class="crop-detail-header">
          <h3>🌱 ${escapeHtml(crop.name)}</h3>
          <button class="btn-small btn-danger" onclick="deleteCrop('${crop.id}')">削除</button>
        </div>

        <div class="crop-subtitle">売上</div>
        <div class="form-grid">
          <label>売上金額（円）
            <input type="number" value="${crop.sales || 0}" inputmode="numeric"
              onchange="updateCropField('${crop.id}', 'sales', this.value)">
          </label>
        </div>

        <div class="crop-subtitle">経費</div>
        <div class="form-grid">
          ${expenseInputs}
        </div>

        <div class="crop-subtitle">人件費（自動計算：作業時間 × 時給 × 人数）</div>
        <div class="form-grid">
          <label>作業時間（h）
            <input type="number" value="${crop.workHours || 0}" inputmode="decimal"
              onchange="updateCropField('${crop.id}', 'workHours', this.value)">
          </label>
          <label>時給（円）
            <input type="number" value="${crop.hourlyWage || 0}" inputmode="numeric"
              onchange="updateCropField('${crop.id}', 'hourlyWage', this.value)">
          </label>
          <label>人数
            <input type="number" value="${crop.workerCount || 0}" inputmode="numeric"
              onchange="updateCropField('${crop.id}', 'workerCount', this.value)">
          </label>
        </div>

        <div class="crop-result" id="result-${crop.id}"></div>
      </div>`;
    })
    .join("");

  crops.forEach((crop) => renderCropResult(crop.id));
}

// ==============================
// 初期表示
// ==============================
renderDashboard();
renderInventory();
renderCrops();

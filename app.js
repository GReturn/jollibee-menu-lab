const byId = Object.fromEntries(menu.map(item => [item.id, item]));
const pick = ids => ids.map(id => byId[id]);
const featuredMenu = pick(["chicken-solo-mambaling", "spaghetti", "burger", "steak-solo-mambaling", "chicken-spaghetti-mambaling", "fries", "pie"]);
const popularMenu = pick(["chicken-2-solo", "fries-bucket-mambaling", "box-4", "spaghetti-yumburger-drink", "spaghetti-pan", "chicken-yumburger-super-meal"]);
const number = new Intl.NumberFormat("en-PH");
const pesos = value => `₱${number.format(value)}`;
const calories = value => `${number.format(value)} kcal`;
const priceLabel = item => `${item.startsAt ? "from " : ""}${pesos(item.price)}`;
const ratio = item => Number.isFinite(item.calories) ? item.calories / item.price : undefined;
const photo = (item, className = "") => `<img class="${className}" src="assets/${item.id}.jpg" alt="" loading="lazy">`;
const get = id => document.getElementById(id);

function createControls(container, choices, current, onChange) {
  for (const [key, label] of choices) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed", String(current === key));
    button.addEventListener("click", () => {
      container.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      onChange(key);
    });
    container.append(button);
  }
}

const menuSearch = get("menu-search");
const menuPrice = get("menu-price");
const menuGrid = get("menu-grid");
const tray = new Map();
const comparisonPicks = [];
const searchText = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function renderMenu() {
  const category = categoryPicker.value;
  const pool = category === "All" ? menu : category === "Featured" ? featuredMenu : categoryListings[category] || categoryItems(category);
  const terms = searchText(menuSearch.value).split(" ").filter(Boolean);
  const limit = menuPrice.value ? Number(menuPrice.value) : Infinity;
  const selected = pool.filter(item => {
    const text = searchText([item.name, categoryLabels[item.category] || item.category, item.description].join(" "));
    return item.price <= limit && terms.every(term => text.includes(term));
  });
  get("count").textContent = `${selected.length} ${selected.length === 1 ? "item" : "items"}`;
  menuGrid.innerHTML = selected.map(item => `
    <article class="food-card ${item.tag === "Flagship" ? "flagship" : ""}">
      <button type="button" class="food-details" data-item="${item.id}" aria-haspopup="dialog">
        ${photo(item)}
        <span class="food-title">${item.name}</span>
        <span class="food-stats"><strong>${priceLabel(item)}</strong><span>${item.calories === undefined ? "Calories unavailable" : `≈ ${calories(item.calories)}`}</span></span>
      </button>
      <div class="food-actions">
        <button type="button" data-add="${item.id}" aria-label="Add ${item.name} to tray">Add to tray</button>
        <button type="button" data-compare="${item.id}" aria-label="Compare ${item.name}" aria-pressed="false">Compare</button>
      </div>
    </article>`).join("") || '<p class="empty-results">No items match. Try a different search, category, or price.</p>';
  updateMenuActions();
}

const familyCategory = "Family Super Meals";
const isFamilyOrder = item => item.category === familyCategory || item.familyOrder;
const categoryItems = category => menu.filter(item => item.category === category);
const categoryListings = {
  Popular: popularMenu,
  Chicken: [
    ...categoryItems("Chicken"),
    ...menu.filter(item => item.alsoChickenjoy),
  ],
  Burgers: [
    ...categoryItems("Burgers"),
    ...pick(["spaghetti-cheesy-yumburger-drink", "spaghetti-yumburger-drink"]),
  ],
  Pasta: [
    ...pick(["pepper-cream-spaghetti", "pepper-cream-spaghetti-drink"]),
    ...categoryItems("Pasta"),
    ...pick(["spaghetti-pan", "palabok-pan", "bucket-6-palabok", "bucket-8-palabok", "bucket-8-spaghetti", "bucket-6-spaghetti"]),
  ],
  "Rice meals": [
    ...categoryItems("Rice meals"),
    ...pick(["steak-savers", "chicken-super-meal", "steak-6", "steak-8", "steak-6-spaghetti", "steak-8-spaghetti", "steak-6-palabok", "steak-8-palabok", "spaghetti-steak-drink", "spaghetti-steak-solo", "chicken-hot-super-meal"]),
  ],
  "Super Meals": pick(["chicken-super-meal", "chicken-hot-super-meal", "chicken-yumburger-super-meal"]),
  Desserts: [...categoryItems("Desserts"), byId["pies-6"]],
};
const categories = ["Featured", "Popular", familyCategory, "Chicken", "Chicken Nuggets", "Burgers", "Pasta", "Rice meals", "Super Meals", "Sandwiches & Savory Pies", "Sides", "Desserts", "Beverages"];
const categoryLabels = {
  Chicken: "Chickenjoy",
  Pasta: "Jolly Spaghetti & Palabok",
  "Rice meals": "Burger Steak & Chicken Fillet",
  Sides: "Fries & Sides",
  Desserts: "Desserts & Sweet Pies",
};
const filterIds = {
  Popular: "popular", [familyCategory]: "family-meals", Chicken: "chickenjoy", "Chicken Nuggets": "chicken-nuggets", Burgers: "burgers",
  Pasta: "spaghetti-palabok", "Rice meals": "burger-steak-chicken-fillet", "Super Meals": "super-meals",
  "Sandwiches & Savory Pies": "sandwiches-savory-pies", Sides: "fries-sides", Desserts: "desserts", Beverages: "beverages",
};
const categoryPicker = get("menu-category");
const linkedFilters = new Map();
for (const category of categories) {
  categoryPicker.add(new Option(categoryLabels[category] || category, category));
  const id = filterIds[category];
  if (id) linkedFilters.set(`#${id}`, category);
}
categoryPicker.add(new Option("All menu items", "All"), 0);
categoryPicker.value = "Featured";
categoryPicker.addEventListener("change", renderMenu);
for (const field of [menuSearch, menuPrice]) {
  field.addEventListener(field === menuSearch ? "input" : "change", () => {
    if (categoryPicker.value === "Featured" && (menuSearch.value.trim() || menuPrice.value)) categoryPicker.value = "All";
    renderMenu();
  });
}
get("family-link").addEventListener("click", () => {
  if (location.hash === "#family-meals") showLinkedCategory(familyCategory);
});

const metrics = {
  calories: { title: "Calories", note: "Estimated calories per Philippine serving · highest first", value: item => item.calories, format: calories },
  price: { title: "Price", note: "Listed price in Philippine pesos · lowest first", value: item => item.price, format: (_, item) => priceLabel(item), ascending: true },
  value: { title: "Calories per peso", note: "Estimated calories per peso at listed prices", value: ratio, format: value => value.toFixed(2) },
};

const benchmarkScope = get("benchmark-scope");
const benchmarkOrder = get("benchmark-order");
const menuForScope = scope => menu.filter(item => scope === "all" || Boolean(isFamilyOrder(item)) === (scope === "family"));
let benchmarkMetric = "calories";
let ratioOrder = "most";
function renderBenchmarks(key) {
  benchmarkMetric = key;
  const { ascending, value, format, note } = metrics[key];
  const isRatio = key === "value";
  const fewestFirst = isRatio && ratioOrder === "fewest";
  const direction = ascending || fewestFirst ? 1 : -1;
  const pool = menuForScope(benchmarkScope.value);
  const sorted = pool.filter(item => Number.isFinite(value(item))).sort((a, b) => direction * (value(a) - value(b)));
  const max = Math.max(...sorted.map(value));
  benchmarkOrder.hidden = !isRatio;
  get("metric-note").textContent = key === "price"
    ? note
    : `${isRatio ? `${note} · ${fewestFirst ? "fewest first" : "most first"}` : "Estimated calories per whole order"} · ${sorted.length} of ${pool.length} items have estimates`;
  get("bars").innerHTML = sorted.map(item => `
    <div class="bar-row">
      <span class="bar-label">${photo(item)}<span>${item.name}</span></span>
      <span class="bar-track" aria-hidden="true"><span style="width:${100 * value(item) / max}%"></span></span>
      <span class="bar-value mono">${format(value(item), item)}</span>
    </div>`).join("");
}

createControls(get("metrics"), Object.entries(metrics).map(([key, metric]) => [key, metric.title]), "calories", renderBenchmarks);
createControls(get("ratio-order"), [["most", "Most first"], ["fewest", "Fewest first"]], ratioOrder, order => {
  ratioOrder = order;
  renderBenchmarks(benchmarkMetric);
});
benchmarkScope.addEventListener("change", () => renderBenchmarks(benchmarkMetric));
renderBenchmarks("calories");

const first = get("first-model");
const second = get("second-model");
for (const select of [first, second]) {
  for (const category of categories) {
    const items = categoryItems(category);
    if (!items.length) continue;
    const group = document.createElement("optgroup");
    group.label = categoryLabels[category] || category;
    group.append(...items.map(item => new Option(item.name, item.id)));
    select.append(group);
  }
  select.addEventListener("change", () => {
    comparisonPicks.splice(0, comparisonPicks.length, ...new Set([first.value, second.value]));
    renderComparison();
    updateMenuActions();
  });
}
first.value = "chicken-solo-mambaling";
second.value = "spaghetti";

function renderComparison() {
  const items = [byId[first.value], byId[second.value]];
  const rows = ["price", "calories", "value"].map(key => {
    const { title, value, format, ascending } = metrics[key];
    const values = items.map(value);
    const best = (ascending ? Math.min : Math.max)(...values.filter(Number.isFinite));
    return `<tr><th scope="row">${title}</th>${values.map((metric, index) => `
      <td${metric === best && values[0] !== values[1] ? ' class="winner"' : ""}>${Number.isFinite(metric) ? format(metric, items[index]) : "Unavailable"}</td>`).join("")}</tr>`;
  }).join("");
  const [a, b] = items;
  const priceGap = Math.abs(a.price - b.price);
  const calGap = Math.abs(a.calories - b.calories);
  const priceDifference = priceGap ? `${(a.price < b.price ? a : b).name} costs ${pesos(priceGap)} less at listed prices.` : "Same listed price.";
  const calorieDifference = Number.isFinite(calGap)
    ? calGap ? `${(a.calories < b.calories ? a : b).name} is estimated at ${calories(calGap)} less.` : "Same estimated calories."
    : "Calorie difference unavailable.";
  get("comparison").innerHTML = `<table aria-label="Menu item comparison"><thead><tr><th scope="col">Menu item</th>
    ${items.map(item => `<th scope="col">${photo(item)}${item.name}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
    <p class="comparison-difference">${priceDifference} ${calorieDifference}</p>`;
}
const dialog = get("model-dialog");
let current;

function showModel(item) {
  current = item;
  get("dialog-content").innerHTML = `
    ${photo(item, "dialog-photo")}
    <p class="eyebrow">${(item.tag || item.category).toUpperCase()} MODEL CARD</p>
    <h2 id="dialog-title">${item.name}</h2>
    ${item.description ? `<p>${item.description}</p>` : ""}
    <dl class="dialog-specs">
      <div><dt>${item.startsAt ? "Starting price" : "Price"}</dt><dd>${pesos(item.price)}</dd></div>
      <div><dt>Est. calories</dt><dd>${item.calories === undefined ? "Unavailable" : calories(item.calories)}</dd></div>
      <div><dt>Calories per peso</dt><dd>${item.calories === undefined ? "Unavailable" : ratio(item).toFixed(2)}</dd></div>
    </dl>
    <p class="footnote">Philippine serving · ${item.serving}</p>
    <div class="inline-actions">
      <button class="button dialog-action" type="button" data-add="${item.id}">Add to tray</button>
      <button class="utility-button" type="button" id="compare-item">Compare this item</button>
    </div>`;
  dialog.showModal();
}

document.addEventListener("click", event => {
  const trigger = event.target.closest("[data-item], [data-add], [data-compare], [data-tray-change], [data-share], #compare-item");
  if (!trigger) return;
  const { item, add, compare, trayChange, share } = trigger.dataset;
  if (item) showModel(byId[item]);
  if (add) changeTray(add, 1);
  if (compare) pickForComparison(compare);
  if (trayChange) {
    changeTray(trigger.dataset.trayItem, Number(trayChange));
    const target = get("tray-items").querySelector(`[data-tray-item="${trigger.dataset.trayItem}"][data-tray-change="${trayChange}"]`);
    (target && !target.disabled ? target : get("tray-items").querySelector("button:not(:disabled)") || get("tray-budget")).focus();
  }
  if (share) shareView(share);
  if (trigger.id === "compare-item") {
    if (!comparisonPicks.includes(current.id)) pickForComparison(current.id);
    dialog.close();
    location.hash = "model-cards";
    first.focus({ preventScroll: true });
  }
});

const budget = get("budget");
const plot = get("plot");
const frontierScope = get("frontier-scope");
const familyShortNames = {
  "pies-6": "6 Peach Mango Pies",
  "steak-savers": "Burger Steak Savers",
  "bucket-6": "6-pc. Chickenjoy",
  "bucket-8": "8-pc. Chickenjoy",
  "bucket-6-spaghetti": "6-pc. + Spaghetti",
  "bucket-8-spaghetti": "8-pc. + Spaghetti",
};
const narrowPlot = matchMedia("(max-width: 680px)");

function renderPlot() {
  const family = frontierScope.value === "family";
  const pool = menuForScope(frontierScope.value);
  const priceOrder = pool.filter(item => Number.isFinite(item.calories))
    .sort((a, b) => a.price - b.price || b.calories - a.calories);
  get("frontier-note").textContent = `Shows the ${priceOrder.length} of ${pool.length} orders with calorie estimates. Starting prices may change with your choices. Select a point to open its model card.`;
  const frontier = [];
  let bestCalories = -Infinity;
  for (const item of priceOrder) {
    if (item.calories <= bestCalories) continue;
    frontier.push(item);
    bestCalories = item.calories;
  }
  const frontierCoordinates = new Set(frontier.map(item => `${item.price}:${item.calories}`));
  const priceLimit = Number(budget.max);
  const calorieStep = family ? 1000 : 250;
  const maxCalories = Math.ceil(Math.max(...priceOrder.map(item => item.calories)) / calorieStep) * calorieStep;
  const compact = narrowPlot.matches;
  const width = compact ? 328 : 880;
  const height = compact ? 300 : 360;
  const left = compact ? 47 : 62;
  const right = width - (compact ? 13 : 25);
  const top = 32;
  const bottom = height - 51;
  const x = price => left + (right - left) * price / priceLimit;
  const y = kcal => bottom - (bottom - top) * kcal / maxCalories;
  const priceTicks = Array.from({ length: 5 }, (_, index) => index * priceLimit / 4);
  const kcalTicks = Array.from({ length: 1 + maxCalories / calorieStep }, (_, index) => index * calorieStep);
  const points = frontier.map(item => [x(item.price), y(item.calories)]);
  const labeledLeaders = new Set();
  if (family || !compact) {
    let previousY = -Infinity;
    for (const item of [...frontier].reverse()) {
      const labelY = y(item.calories);
      if (labelY - previousY < 17) continue;
      labeledLeaders.add(item.id);
      previousY = labelY;
    }
  }
  const [firstPoint, ...laterPoints] = points;
  const start = firstPoint ? `M ${firstPoint[0]} ${firstPoint[1]}` : "";
  const step = firstPoint ? `${start}${laterPoints.map(([px, py]) => ` H ${px} V ${py}`).join("")} H ${right}` : "";
  plot.innerHTML = `<svg class="plot" viewBox="0 0 ${width} ${height}" role="group" aria-label="Scatter plot of estimated calories versus menu price">
    <text class="axis-title" x="${left}" y="19">Calories (kcal)</text>
    ${kcalTicks.map(kcal => `<line class="grid" x1="${left}" x2="${right}" y1="${y(kcal)}" y2="${y(kcal)}"/><text class="tick" x="${left - 7}" y="${y(kcal) + 4}" text-anchor="end">${number.format(kcal)}</text>`).join("")}
    <path class="axis" d="M ${left} ${top} V ${bottom} H ${right}" fill="none"/>
    ${priceTicks.map(price => `<text class="tick" x="${x(price)}" y="${bottom + 19}" text-anchor="${price === priceLimit ? "end" : "middle"}">${pesos(price)}</text>`).join("")}
    <text class="axis-title" x="${(left + right) / 2}" y="${height - 7}" text-anchor="middle">Menu price (PHP)</text>
    <line class="limit" id="budget-line" y1="${top}" y2="${bottom}"/>
    <path class="step" d="${step}"/>
    ${priceOrder.map(item => {
      const px = x(item.price);
      const py = y(item.calories);
      const leader = frontierCoordinates.has(`${item.price}:${item.calories}`);
      const labelToRight = family && item.price < 700;
      return `<g class="point" role="button" tabindex="0" data-item="${item.id}" aria-haspopup="dialog" aria-label="${item.name}, ${priceLabel(item)}, approximately ${calories(item.calories)}">
        <title>${item.name} · ${priceLabel(item)} · ≈ ${calories(item.calories)}</title>
        <circle cx="${px}" cy="${py}" r="12" fill="transparent"/>
        <circle class="marker${leader ? " on-frontier" : ""}" cx="${px}" cy="${py}" r="5.5"/>
        ${labeledLeaders.has(item.id) ? `<text class="point-name" x="${px + (labelToRight ? 7 : -7)}" y="${py - 10}" text-anchor="${labelToRight ? "start" : "end"}">${familyShortNames[item.id] || item.short || item.name}</text>` : ""}
      </g>`;
    }).join("")}
  </svg>`;
  return { x, frontier };
}

let chart = renderPlot();
function updateBudget() {
  const amount = Number(budget.value);
  const best = chart.frontier.findLast(item => item.price <= amount);
  get("budget-value").textContent = pesos(amount);
  get("budget-result").innerHTML = best
    ? `Most calories within budget · <strong>${best.name}</strong> · ${priceLabel(best)} · ≈ ${calories(best.calories)}`
    : "No items with calorie estimates fit this budget.";
  const line = get("budget-line");
  line.setAttribute("x1", chart.x(amount));
  line.setAttribute("x2", chart.x(amount));
}
budget.addEventListener("input", updateBudget);
function refreshChart() {
  chart = renderPlot();
  updateBudget();
}
narrowPlot.addEventListener("change", refreshChart);
frontierScope.addEventListener("change", () => {
  const family = frontierScope.value === "family";
  budget.max = family ? 1400 : 360;
  budget.value = family ? 800 : 150;
  refreshChart();
});
plot.addEventListener("keydown", event => {
  const point = event.target.closest("[data-item]");
  if (!point || !["Enter", " "].includes(event.key)) return;
  event.preventDefault();
  showModel(byId[point.dataset.item]);
});
updateBudget();

const trayBudget = get("tray-budget");
const groupSize = get("group-size");
const familyOrders = menu.filter(isFamilyOrder).sort((a, b) => a.price - b.price);
const pesoPerPerson = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 2, minimumFractionDigits: 2 });

function normalizedNumber(field, fallback) {
  const value = field.valueAsNumber;
  return Number.isFinite(value) ? Math.min(Number(field.max), Math.max(Number(field.min), Math.round(value))) : fallback;
}

function updateMenuActions() {
  get("compare-count").textContent = comparisonPicks.length;
  for (const button of menuGrid.querySelectorAll("[data-compare]")) {
    button.setAttribute("aria-pressed", String(comparisonPicks.includes(button.dataset.compare)));
  }
}

function pickForComparison(id) {
  const index = comparisonPicks.indexOf(id);
  if (index !== -1) comparisonPicks.splice(index, 1);
  else {
    if (comparisonPicks.length === 2) comparisonPicks.shift();
    comparisonPicks.push(id);
  }
  if (comparisonPicks.length) {
    const [selected, other = [second.value, first.value, "spaghetti", "chicken-solo-mambaling"].find(id => id !== selected)] = comparisonPicks;
    first.value = selected;
    second.value = other;
  }
  renderComparison();
  updateMenuActions();
  get("action-status").textContent = comparisonPicks.length === 2
    ? "Two items selected. Open Compare to see them side by side."
    : `${comparisonPicks.length} of 2 items selected for comparison.`;
}

function renderTray() {
  let total = 0;
  let kcal = 0;
  let unknown = 0;
  let itemCount = 0;
  let hasStartingPrice = false;
  get("tray-items").innerHTML = [...tray].map(([id, quantity]) => {
    const item = byId[id];
    total += item.price * quantity;
    itemCount += quantity;
    hasStartingPrice ||= Boolean(item.startsAt);
    if (Number.isFinite(item.calories)) kcal += item.calories * quantity;
    else unknown += quantity;
    return `<li>
      <div><strong>${item.name}</strong><span>${item.startsAt ? "from " : ""}${pesos(item.price * quantity)}</span></div>
      <div class="quantity">
        <button type="button" data-tray-item="${id}" data-tray-change="-1" aria-label="Remove one ${item.name}">−</button>
        <span>${quantity}</span>
        <button type="button" data-tray-item="${id}" data-tray-change="1" aria-label="Add one ${item.name}"${quantity === 99 ? " disabled" : ""}>+</button>
      </div>
    </li>`;
  }).join("");
  get("tray-empty").hidden = itemCount !== 0;
  get("tray-count").textContent = itemCount;
  const remaining = normalizedNumber(trayBudget, 500) - total;
  const estimated = itemCount && unknown === itemCount ? "Unavailable" : `≈ ${calories(kcal)}`;
  const calorieNote = unknown && unknown < itemCount ? ` (${unknown} without estimates)` : "";
  get("tray-totals").innerHTML = `
    <div><dt>Tray total</dt><dd>${hasStartingPrice ? "from " : ""}${pesos(total)}</dd></div>
    <div><dt>Estimated calories</dt><dd>${estimated}${calorieNote}</dd></div>
    <div><dt>${remaining < 0 ? "Over budget" : "Budget left"}</dt><dd${remaining < 0 ? ' class="over-budget"' : ""}>${pesos(Math.abs(remaining))}</dd></div>`;
}

function changeTray(id, delta) {
  const quantity = Math.min(99, (tray.get(id) || 0) + delta);
  if (quantity > 0) tray.set(id, quantity);
  else tray.delete(id);
  renderTray();
  get("action-status").textContent = `${byId[id].name}: ${Math.max(0, quantity)} in tray.`;
}

function renderFamilyPrices() {
  const people = normalizedNumber(groupSize, 4);
  get("family-prices").innerHTML = familyOrders.map(item => `<li>
    <div><strong>${item.name}</strong><span>${priceLabel(item)} total · ${item.serving}</span></div>
    <strong class="family-per-person">${item.startsAt ? "from " : ""}₱${pesoPerPerson.format(item.price / people)}<small>per person</small></strong>
  </li>`).join("");
}

for (const [field, fallback, render] of [[trayBudget, 500, renderTray], [groupSize, 4, renderFamilyPrices]]) {
  field.addEventListener("input", render);
  field.addEventListener("change", () => {
    field.value = normalizedNumber(field, fallback);
    render();
  });
}

function buildShareUrl(section) {
  const url = new URL(location.pathname, location.origin);
  url.hash = section;
  url.search = new URLSearchParams({
    category: categoryPicker.value,
    first: first.value,
    second: second.value,
    budget: normalizedNumber(trayBudget, 500),
    people: normalizedNumber(groupSize, 4),
    frontierScope: frontierScope.value,
    frontierBudget: budget.value,
  });
  for (const [key, value] of [
    ["q", menuSearch.value.trim()], ["max", menuPrice.value],
    ["tray", [...tray].map(([id, quantity]) => `${id}:${quantity}`).join(",")],
    ["picks", comparisonPicks.join(",")],
  ]) {
    if (value) url.searchParams.set(key, value);
  }
  return url.href;
}

const shareUrl = get("share-url");
const copyShareUrl = get("copy-share-url");

function shareView(section) {
  shareUrl.value = buildShareUrl(section);
  copyShareUrl.textContent = "Copy link";
  get("share-dialog").showModal();
  shareUrl.select();
}

copyShareUrl.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    copyShareUrl.textContent = "Link copied";
    get("action-status").textContent = "Link copied to clipboard.";
  } catch {
    shareUrl.focus();
    shareUrl.select();
  }
});

function restoreSharedView() {
  const params = new URLSearchParams(location.search);
  for (const [field, key] of [[categoryPicker, "category"], [menuPrice, "max"], [first, "first"], [second, "second"], [frontierScope, "frontierScope"]]) {
    const value = params.get(key);
    if ([...field.options].some(option => option.value === value)) field.value = value;
  }
  menuSearch.value = (params.get("q") || "").slice(0, 100);
  for (const [field, key, fallback] of [[trayBudget, "budget", 500], [groupSize, "people", 4]]) {
    if (!params.has(key)) continue;
    field.value = params.get(key);
    field.value = normalizedNumber(field, fallback);
  }
  for (const entry of (params.get("tray") || "").split(",")) {
    const [id, amount] = entry.split(":");
    const quantity = Number(amount);
    if (Object.hasOwn(byId, id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 99) tray.set(id, quantity);
  }
  const picks = (params.get("picks") || "").split(",").filter(id => Object.hasOwn(byId, id));
  comparisonPicks.push(...[...new Set(picks)].slice(0, 2));
  frontierScope.dispatchEvent(new Event("change"));
  if (params.has("frontierBudget")) {
    const value = Number(params.get("frontierBudget"));
    if (Number.isFinite(value)) budget.value = Math.max(0, Math.min(Number(budget.max), Math.round(value)));
  }
  updateBudget();
}

if (location.search) restoreSharedView();
renderMenu();
renderComparison();
renderTray();
renderFamilyPrices();

const navLinks = [...document.querySelectorAll(".header nav a")];
function showLinkedCategory(category) {
  categoryPicker.value = category;
  menuSearch.value = "";
  menuPrice.value = "";
  renderMenu();
  get("lineup").scrollIntoView();
}
function updateNavigation() {
  const hash = location.hash;
  const currentLink = navLinks.find(link => link.hash === hash) || navLinks[0];
  for (const link of navLinks) {
    if (link === currentLink) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (hash === "#sources") get("sources").open = true;
  const category = linkedFilters.get(hash);
  if (category) showLinkedCategory(category);
}
window.addEventListener("hashchange", updateNavigation);
updateNavigation();

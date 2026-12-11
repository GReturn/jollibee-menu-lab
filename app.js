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

function renderMenu(category) {
  const selected = category === "Featured" ? featuredMenu : categoryListings[category] || menu.filter(item => item.category === category);
  get("count").textContent = `${selected.length} ${selected.length === 1 ? "item" : "items"}`;
  get("menu-grid").innerHTML = selected.map(item => `
    <button type="button" class="food-card ${item.tag === "Flagship" ? "flagship" : ""}" data-item="${item.id}" aria-haspopup="dialog">
      <span class="card-tag mono">${(item.tag || item.category).toUpperCase()}</span>
      ${photo(item)}
      <span class="food-title">${item.name}</span>
      <span class="food-stats"><strong>${priceLabel(item)}</strong><span>${item.calories === undefined ? "Calories unavailable" : `≈ ${calories(item.calories)}`}</span></span>
    </button>`).join("");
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
const filters = get("filters");
createControls(filters, categories.map(category => [category, categoryLabels[category] || category]), "Featured", renderMenu);
const linkedFilters = new Map();
for (const [index, category] of categories.entries()) {
  const id = filterIds[category];
  if (!id) continue;
  const button = filters.children[index];
  button.id = id;
  linkedFilters.set(`#${id}`, button);
}
get("family-link").addEventListener("click", () => get("family-meals").click());
renderMenu("Featured");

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
  select.addEventListener("change", renderComparison);
}
first.value = "chicken-solo-mambaling";
second.value = "spaghetti";

function renderComparison() {
  const items = [byId[first.value], byId[second.value]];
  const rows = ["price", "calories", "value"].map(key => {
    const { title, value, format, ascending } = metrics[key];
    const values = items.map(value);
    const best = (ascending ? Math.min : Math.max)(...values);
    return `<tr><th scope="row">${title}</th>${values.map((metric, index) => `
      <td${metric === best && values[0] !== values[1] ? ' class="winner"' : ""}>${Number.isFinite(metric) ? format(metric, items[index]) : "Unavailable"}</td>`).join("")}</tr>`;
  }).join("");
  get("comparison").innerHTML = `<table aria-label="Menu model comparison"><thead><tr><th scope="col">Menu item</th>
    ${items.map(item => `<th scope="col">${photo(item)}${item.name}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`;
}
renderComparison();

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
    <button class="button dialog-action" type="button" id="compare-item">Compare this item</button>`;
  dialog.showModal();
}

document.addEventListener("click", event => {
  const trigger = event.target.closest("[data-item]");
  if (trigger) showModel(byId[trigger.dataset.item]);
  if (event.target.id !== "compare-item") return;
  if (current.id === second.value) second.value = first.value;
  first.value = current.id;
  renderComparison();
  dialog.close();
  location.hash = "model-cards";
  first.focus({ preventScroll: true });
});

const budget = get("budget");
const plot = get("plot");
const frontierScope = get("frontier-scope");
let frontierMode = "most";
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
  const lowCalories = frontierMode === "low";
  const direction = lowCalories ? 1 : -1;
  const pool = menuForScope(frontierScope.value);
  const priceOrder = pool.filter(item => Number.isFinite(item.calories))
    .sort((a, b) => a.price - b.price || direction * (a.calories - b.calories));
  get("frontier-title").textContent = lowCalories ? "Low price, low calories." : "The most calories within budget.";
  get("frontier-description").textContent = lowCalories
    ? "See which orders are hard to beat on both price and total calories."
    : "See which order delivers the most calories for your budget.";
  get("frontier-note").textContent = `Shows the ${priceOrder.length} of ${pool.length} orders with calorie estimates. Starting prices may change with your choices. Select a point to open its model card.`;
  const frontier = [];
  let bestCalories = lowCalories ? Infinity : -Infinity;
  for (const item of priceOrder) {
    if (direction * item.calories >= direction * bestCalories) continue;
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
    for (const item of lowCalories ? frontier : [...frontier].reverse()) {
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
    ? `${frontierMode === "low" ? "Lowest calories within budget" : "Most calories within budget"} · <strong>${best.name}</strong> · ${priceLabel(best)} · ≈ ${calories(best.calories)}`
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
createControls(get("frontier-mode"), [["most", "Most calories for budget"], ["low", "Low price, low calories"]], frontierMode, mode => {
  frontierMode = mode;
  refreshChart();
});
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

const navLinks = [...document.querySelectorAll(".header nav a")];
function updateNavigation() {
  const hash = location.hash;
  const currentLink = navLinks.find(link => link.hash === hash) || navLinks[0];
  for (const link of navLinks) {
    if (link === currentLink) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (hash === "#sources") get("sources").open = true;
  const filter = linkedFilters.get(hash);
  if (filter?.getAttribute("aria-pressed") === "false") filter.click();
}
window.addEventListener("hashchange", updateNavigation);
updateNavigation();

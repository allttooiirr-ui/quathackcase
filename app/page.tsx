"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChefHat,
  ChevronDown,
  Clock3,
  Coffee,
  Copy,
  Flame,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  X
} from "lucide-react";
import {
  catalogMenu,
  categoriesByCount,
  dataUpdated,
  delivery,
  descriptionWarningIds,
  filterMenu,
  formatPrice,
  restaurants,
  type MenuItem
} from "../lib/catalog";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  items?: MenuItem[];
};

const initialMessage: ChatMessage = {
  role: "assistant",
  text: "Привет! Помогу сориентироваться в меню. Напишите, что ищете, например: «что-нибудь до 4000», «неострое» или название блюда. По вопросам аллергии и полного состава подключайте оператора."
};

function categoryMark(category: string): string {
  const value = category.toLowerCase();
  if (value.includes("напит") || value.includes("чай") || value.includes("коф")) return "◒";
  if (value.includes("десерт") || value.includes("слад") || value.includes("пахлав")) return "✳";
  if (value.includes("пиц") || value.includes("паст")) return "◔";
  if (value.includes("суп")) return "◉";
  if (value.includes("завтрак")) return "☼";
  if (value.includes("салат") || value.includes("боул")) return "◌";
  if (value.includes("бургер") || value.includes("донер") || value.includes("дурум")) return "◈";
  return "✧";
}

function MenuCard({
  item,
  onAdd,
  quantity
}: {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
  quantity: number;
}) {
  const hasDiscount = Boolean(item.old_price_kzt && item.old_price_kzt > item.price_kzt);
  const hasUnverifiedDescription = descriptionWarningIds.has(item.id);
  const detail = item.composition || (hasUnverifiedDescription ? "" : item.description);
  return (
    <article className="menu-card">
      <div className="dish-art">
        <span className="dish-mark">{categoryMark(item.category)}</span>
        <span className="dish-category">{item.category}</span>
        {hasDiscount && <span className="discount-tag">Выгоднее</span>}
        <span className="art-orbit art-orbit-one" />
        <span className="art-orbit art-orbit-two" />
      </div>
      <div className="menu-card-body">
        <div className="menu-card-meta">
          <span className="restaurant-name">{item.restaurant}</span>
          {item.spiciness === "острое" ? (
            <span className="spice-tag spicy" title="Пометка каталога; отдельно кухней не подтверждена"><Flame size={12} /> Острое</span>
          ) : item.spiciness === "неострое" ? (
            <span className="spice-tag" title="Пометка каталога; отдельно кухней не подтверждена">Неострое</span>
          ) : null}
        </div>
        <h3>{item.name}</h3>
        <p className="dish-description">
          {detail || (hasUnverifiedDescription ? "Описание в источнике расходится с названием. Уточните информацию у оператора." : "Описание для этой позиции в каталоге не указано.")}
        </p>
        <div className="portion-row">
          <span>{item.portion || "Порция не указана"}</span>
          <a className="source-link" href={item.source_url} target="_blank" rel="noreferrer">Источник</a>
          {item.spiciness_note ? <span title={item.spiciness_note}>Пометка каталога ⓘ</span> : null}
        </div>
        <div className="card-bottom">
          <div className="price-stack">
            <strong>{formatPrice(item.price_kzt)}</strong>
            {hasDiscount && <del>{formatPrice(item.old_price_kzt as number)}</del>}
          </div>
          <button className={quantity > 0 ? "add-button added" : "add-button"} onClick={() => onAdd(item)} aria-label={"Добавить " + item.name}>
            {quantity > 0 ? <><Check size={16} /> {quantity}</> : <><Plus size={17} /> Добавить</>}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [spiciness, setSpiciness] = useState("");
  const [sort, setSort] = useState("default");
  const [showAll, setShowAll] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [deliveryMode, setDeliveryMode] = useState<"delivery" | "pickup">("delivery");
  const [deliveryArea, setDeliveryArea] = useState<"city" | "suburb">("city");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([initialMessage]);

  const filtered = useMemo(
    () => filterMenu({
      query,
      restaurant: selectedRestaurant,
      category: selectedCategory,
      spiciness,
      sort
    }),
    [query, selectedRestaurant, selectedCategory, spiciness, sort]
  );

  const cartLines = useMemo(
    () => Object.entries(cart)
      .map(([id, quantity]) => ({
        item: catalogMenu.find((entry) => entry.id === id),
        quantity
      }))
      .filter((line): line is { item: MenuItem; quantity: number } => Boolean(line.item)),
    [cart]
  );

  const subtotal = cartLines.reduce((sum, line) => sum + line.item.price_kzt * line.quantity, 0);
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const freeThreshold = deliveryArea === "suburb"
    ? delivery.free_from_suburb_kzt
    : delivery.free_from_city_kzt;
  const courierFee = deliveryMode === "pickup" ? 0 : subtotal >= freeThreshold ? 0 : delivery.courier_from_kzt;
  const total = subtotal + courierFee;
  const visibleItems = showAll ? filtered : filtered.slice(0, 9);

  function addToCart(item: MenuItem) {
    setCart((current) => ({ ...current, [item.id]: (current[item.id] || 0) + 1 }));
    setCopyStatus("");
  }

  function decreaseItem(id: string) {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[id] || 0) - 1;
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      return next;
    });
  }

  function resetFilters() {
    setQuery("");
    setSelectedRestaurant("");
    setSelectedCategory("");
    setSpiciness("");
    setSort("default");
    setShowAll(false);
  }

  async function askAssistant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = assistantInput.trim();
    if (!message || assistantBusy) return;
    setChat((current) => [...current, { role: "user", text: message }]);
    setAssistantInput("");
    setAssistantBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      if (!response.ok) throw new Error("Не удалось получить ответ");
      const payload = await response.json() as { answer: string; items?: MenuItem[] };
      setChat((current) => [...current, {
        role: "assistant",
        text: payload.answer,
        items: payload.items || []
      }]);
    } catch {
      setChat((current) => [...current, {
        role: "assistant",
        text: "Сейчас не получилось обработать запрос. Попробуйте ещё раз или воспользуйтесь поиском по каталогу."
      }]);
    } finally {
      setAssistantBusy(false);
    }
  }

  async function copyOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cartLines.length) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setCopyStatus("Укажите имя и телефон, чтобы подготовить заявку.");
      return;
    }
    if (deliveryMode === "delivery" && !customerAddress.trim()) {
      setCopyStatus("Укажите адрес доставки.");
      return;
    }
    const lines = cartLines.map((line) =>
      line.item.name + " × " + line.quantity + " — " + formatPrice(line.item.price_kzt * line.quantity)
    );
    const request = [
      "Заявка MK Family",
      "Имя: " + customerName,
      "Телефон: " + customerPhone,
      deliveryMode === "pickup" ? "Получение: самовывоз" : "Получение: доставка, " + (deliveryArea === "suburb" ? "пригород" : "город"),
      deliveryMode === "delivery" ? "Адрес: " + customerAddress : "",
      "",
      ...lines,
      "",
      "Подытог: " + formatPrice(subtotal),
      "Доставка: " + (courierFee ? "от " + formatPrice(courierFee) : "0 ₸"),
      "Предварительный итог: " + formatPrice(total),
      "Важно: итоговую цену подтверждает оператор."
    ].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(request);
      setCopyStatus("Заявка скопирована. Передайте её оператору для подтверждения.");
    } catch {
      setCopyStatus("Браузер не дал скопировать текст. Вы можете переписать состав заказа из корзины.");
    }
  }

  function selectRestaurant(name: string) {
    setSelectedRestaurant((current) => current === name ? "" : name);
    setShowAll(false);
    document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <main>
      <div className="announcement">
        <span className="announcement-dot" />
        Единое меню ресторанов MK Family
        <span className="announcement-divider">/</span>
        <span>Каталог обновлён {dataUpdated}</span>
      </div>

      <header className="site-header">
        <a className="brand" href="#" aria-label="MK Family — главная">
          <span className="brand-symbol">MK</span>
          <span className="brand-copy"><strong>FAMILY</strong><small>FOOD COLLECTION</small></span>
        </a>
        <nav className="desktop-nav">
          <a href="#restaurants">Рестораны</a>
          <a href="#menu">Меню</a>
          <a href="#delivery">Доставка</a>
        </nav>
        <div className="header-actions">
          <button className="assistant-header" onClick={() => setAssistantOpen(true)}>
            <Sparkles size={16} /> Помощник
          </button>
          <button className="cart-header" onClick={() => setCartOpen(true)}>
            <ShoppingBag size={17} /><span>Корзина</span>
            <b>{cartCount}</b>
          </button>
        </div>
      </header>

      <section className="hero shell">
        <div className="hero-copy">
          <div className="eyebrow"><span /> THE MK FAMILY EXPERIENCE</div>
          <h1>Вкусное<br /><em>начинается</em><br />с выбора.</h1>
          <p className="hero-intro">
            Восемь ресторанов. Одно пространство. Найдите любимое блюдо, соберите корзину и подготовьте заявку для оператора.
          </p>
          <div className="hero-buttons">
            <a className="primary-button" href="#menu">Открыть меню <ArrowUpRight size={17} /></a>
            <button className="text-button" onClick={() => setAssistantOpen(true)}>Подобрать блюдо <ArrowRight size={16} /></button>
          </div>
          <div className="hero-footnote"><span className="hero-line" /> МЕНЮ, КОТОРОЕ ОБЪЕДИНЯЕТ</div>
        </div>
        <div className="hero-art" aria-label="Визуальная композиция MK Family">
          <div className="hero-art-glow" />
          <div className="hero-orbit orbit-a" />
          <div className="hero-orbit orbit-b" />
          <div className="hero-center">
            <span className="center-kicker">A TABLE FOR EVERY TASTE</span>
            <span className="center-title">Good<br /><i>food.</i></span>
            <span className="center-bottom">MK FAMILY · EST. 2026</span>
          </div>
          <div className="floating-note note-top"><ChefHat size={16} /><span>Всё меню<br /><b>в одном месте</b></span></div>
          <div className="floating-note note-bottom"><Clock3 size={16} /><span>От 60 минут<br /><b>на приготовление и доставку</b></span></div>
          <span className="art-spark spark-one">✳</span>
          <span className="art-spark spark-two">✦</span>
          <span className="art-index">01 — 08 / 763</span>
        </div>
        <div className="hero-stats">
          <div><strong>{restaurants.length.toString().padStart(2, "0")}</strong><span>ресторанов</span></div>
          <div><strong>{catalogMenu.length}</strong><span>позиций в каталоге</span></div>
          <div><strong>01</strong><span>простое пространство выбора</span></div>
        </div>
      </section>

      <section className="restaurants-section shell" id="restaurants">
        <div className="section-heading">
          <div><span className="section-kicker">НАШИ ПРОСТРАНСТВА</span><h2>Выберите настроение.</h2></div>
          <p>Каждый ресторан — свой характер и свой вкус.<br />Выберите один или смотрите всё сразу.</p>
        </div>
        <div className="restaurant-grid">
          {restaurants.map((restaurant, index) => (
            <button
              className={"restaurant-tile " + (selectedRestaurant === restaurant.name ? "selected" : "")}
              key={restaurant.name}
              onClick={() => selectRestaurant(restaurant.name)}
            >
              <span className="restaurant-tile-number">0{index + 1}</span>
              <span className="restaurant-tile-symbol">{index % 2 === 0 ? "✳" : "◈"}</span>
              <strong>{restaurant.name}</strong>
              <small>{restaurant.cuisine}</small>
              {restaurant.branches.map((branch, branchIndex) => (
                <span className="restaurant-branch" key={restaurant.name + branchIndex}>
                  <span>{branch.address}</span><small>{branch.opens}–{branch.closes}</small>
                </span>
              ))}
              <span className="restaurant-tile-count">{restaurant.positions} позиций <ArrowUpRight size={14} /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="menu-section" id="menu">
        <div className="shell">
          <div className="section-heading menu-heading">
            <div><span className="section-kicker">ИЗБРАННОЕ ИЗ КАТАЛОГА</span><h2>Найдите своё.</h2></div>
            <p>Поиск по названиям, ресторанам и описаниям.<br />Цены указаны в тенге по данным каталога.</p>
          </div>

          <div className="menu-toolbar">
            <label className="search-field">
              <Search size={19} />
              <input value={query} onChange={(event) => { setQuery(event.target.value); setShowAll(false); }} placeholder="Что хочется сегодня?" />
              {query && <button onClick={() => setQuery("")} aria-label="Очистить поиск"><X size={16} /></button>}
            </label>
            <label className="sort-field">
              <span>Сортировка</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="default">По каталогу</option>
                <option value="price-asc">Сначала дешевле</option>
                <option value="price-desc">Сначала дороже</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>

          <div className="filter-row">
            <button className={!selectedCategory ? "filter-chip active" : "filter-chip"} onClick={() => setSelectedCategory("")}>Всё меню</button>
            {categoriesByCount.slice(0, 8).map((category) => (
              <button className={selectedCategory === category ? "filter-chip active" : "filter-chip"} key={category} onClick={() => { setSelectedCategory(selectedCategory === category ? "" : category); setShowAll(false); }}>{category}</button>
            ))}
            <label className="category-select">
              <select value={selectedCategory} onChange={(event) => { setSelectedCategory(event.target.value); setShowAll(false); }} aria-label="Все категории">
                <option value="">Все категории</option>
                {categoriesByCount.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <ChevronDown size={13} />
            </label>
            <label className="spice-select">
              <Flame size={14} />
              <select value={spiciness} onChange={(event) => setSpiciness(event.target.value)}>
                <option value="">Острота: любая</option>
                <option value="неострое">Неострое</option>
                <option value="острое">Острое</option>
              </select>
              <ChevronDown size={13} />
            </label>
          </div>

          <div className="results-line">
            <span><b>{filtered.length}</b> позиций найдено</span>
            {(selectedRestaurant || selectedCategory || query || spiciness) && <button onClick={resetFilters}>Сбросить фильтры <X size={13} /></button>}
            {selectedRestaurant && <span className="current-filter"><Store size={13} /> {selectedRestaurant}</span>}
          </div>

          {filtered.length ? (
            <>
              <div className="menu-grid">
                {visibleItems.map((item) => (
                  <MenuCard key={item.id} item={item} onAdd={addToCart} quantity={cart[item.id] || 0} />
                ))}
              </div>
              {filtered.length > 9 && (
                <div className="show-more-wrap">
                  <button className="outline-button" onClick={() => setShowAll(!showAll)}>
                    {showAll ? "Свернуть" : "Показать ещё " + (filtered.length - 9)} <ArrowDownRight size={16} />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <span>⌕</span><h3>Ничего не нашлось</h3><p>Попробуйте изменить запрос или сбросить фильтры.</p>
              <button className="outline-button" onClick={resetFilters}>Показать всё меню</button>
            </div>
          )}
        </div>
      </section>

      <section className="delivery-section shell" id="delivery">
        <div className="delivery-visual">
          <div className="delivery-visual-top"><span>MK FAMILY</span><span>02 / SERVICE</span></div>
          <div className="delivery-route"><span className="route-point" /><span className="route-dash" /><span className="route-point end" /></div>
          <div className="delivery-visual-bottom"><Truck size={22} /><span>FROM OUR KITCHEN<br /><b>TO YOUR DOOR</b></span></div>
          <span className="delivery-large">On<br /><i>the way.</i></span>
        </div>
        <div className="delivery-copy">
          <span className="section-kicker">ДОСТАВКА И САМОВЫВОЗ</span>
          <h2>Хороший выбор.<br /><em>Удобный финал.</em></h2>
          <p>Соберите заказ из доступного меню. Сумма доставки рассчитывается по условиям из базы кейса и зависит от зоны и суммы заказа.</p>
          <div className="delivery-facts">
            <div><Clock3 size={17} /><span><b>От {delivery.min_minutes} минут</b><small>Минимальное время на приготовление и доставку по условиям прототипа</small></span></div>
            <div><Truck size={17} /><span><b>От {formatPrice(delivery.courier_from_kzt)}</b><small>Доставка по городу бесплатна от {formatPrice(delivery.free_from_city_kzt)}</small></span></div>
            <div><MapPin size={17} /><span><b>Пригород — от {formatPrice(delivery.free_from_suburb_kzt)}</b><small>{delivery.suburb.join(" · ")}</small></span></div>
          </div>
          <button className="primary-button" onClick={() => setCartOpen(true)}>Собрать заказ <ArrowUpRight size={17} /></button>
        </div>
      </section>

      <section className="trust-strip">
        <div className="shell trust-inner">
          <div><span className="trust-icon"><Store size={18} /></span><span><b>Единый каталог</b><small>8 ресторанов в одном месте</small></span></div>
          <div><span className="trust-icon"><Search size={18} /></span><span><b>Умный поиск</b><small>Фильтры и помощник по меню</small></span></div>
          <div><span className="trust-icon"><ShoppingBag size={18} /></span><span><b>Понятная корзина</b><small>Расчёт по доступным правилам</small></span></div>
        </div>
      </section>

      <footer className="site-footer shell">
        <a className="brand footer-brand" href="#">
          <span className="brand-symbol">MK</span>
          <span className="brand-copy"><strong>FAMILY</strong><small>FOOD COLLECTION</small></span>
        </a>
        <p>Хороший вкус — в деталях.</p>
        <span>Каталог от {dataUpdated} · Цены требуют подтверждения оператором</span>
      </footer>

      {cartOpen && (
        <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
          <aside className="cart-drawer">
            <div className="drawer-heading">
              <div><span className="section-kicker">ВАШ ВЫБОР</span><h2>Корзина <i>({cartCount})</i></h2></div>
              <button className="close-button" onClick={() => setCartOpen(false)} aria-label="Закрыть корзину"><X /></button>
            </div>
            {cartLines.length ? (
              <>
                <div className="cart-items">
                  {cartLines.map(({ item, quantity }) => (
                    <div className="cart-line" key={item.id}>
                      <div className="cart-line-mark">{categoryMark(item.category)}</div>
                      <div className="cart-line-info"><strong>{item.name}</strong><small>{item.restaurant}</small><b>{formatPrice(item.price_kzt * quantity)}</b></div>
                      <div className="quantity-control">
                        <button onClick={() => decreaseItem(item.id)} aria-label="Уменьшить"><Minus size={13} /></button>
                        <span>{quantity}</span>
                        <button onClick={() => addToCart(item)} aria-label="Увеличить"><Plus size={13} /></button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="order-options">
                  <span className="form-label">Как получить заказ?</span>
                  <div className="mode-switch">
                    <button className={deliveryMode === "delivery" ? "mode-option active" : "mode-option"} onClick={() => { setDeliveryMode("delivery"); setCopyStatus(""); }}><Truck size={15} /> Доставка</button>
                    <button className={deliveryMode === "pickup" ? "mode-option active" : "mode-option"} onClick={() => { setDeliveryMode("pickup"); setCopyStatus(""); }}><Store size={15} /> Самовывоз</button>
                  </div>
                  {deliveryMode === "delivery" && (
                    <>
                      <label className="form-label" htmlFor="deliveryArea">Зона доставки</label>
                      <select id="deliveryArea" className="drawer-select" value={deliveryArea} onChange={(event) => setDeliveryArea(event.target.value as "city" | "suburb")}>
                        <option value="city">Город · бесплатно от {formatPrice(delivery.free_from_city_kzt)}</option>
                        <option value="suburb">Пригород · бесплатно от {formatPrice(delivery.free_from_suburb_kzt)}</option>
                      </select>
                    </>
                  )}
                  <form className="checkout-form" onSubmit={copyOrder}>
                    <label className="form-label" htmlFor="customerName">Имя</label>
                    <input id="customerName" value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Как к вам обращаться?" />
                    <label className="form-label" htmlFor="customerPhone">Телефон</label>
                    <input id="customerPhone" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="+7 ___ ___ __ __" />
                    {deliveryMode === "delivery" && (
                      <>
                        <label className="form-label" htmlFor="customerAddress">Адрес</label>
                        <input id="customerAddress" value={customerAddress} onChange={(event) => setCustomerAddress(event.target.value)} placeholder="Улица, дом, квартира" />
                      </>
                    )}
                    <div className="totals">
                      <div><span>Блюда</span><b>{formatPrice(subtotal)}</b></div>
                      <div><span>{deliveryMode === "pickup" ? "Самовывоз" : "Доставка (минимум)"}</span><b>{courierFee ? "от " + formatPrice(courierFee) : "0 ₸"}</b></div>
                      <div className="total-line"><span>Предварительный итог{courierFee ? " от" : ""}</span><strong>{formatPrice(total)}</strong></div>
                    </div>
                    <p className="operator-note">Предварительный расчёт по базе кейса. Доставка показана от минимальной суммы источника; наличие и окончательную цену подтверждает оператор. Заявка не отправляется из демоверсии.</p>
                    <button className="primary-button copy-order-button" type="submit"><Copy size={16} /> Скопировать заявку</button>
                    {copyStatus && <p className="copy-status">{copyStatus}</p>}
                  </form>
                </div>
              </>
            ) : (
              <div className="cart-empty"><ShoppingBag size={32} /><h3>Корзина пока пуста</h3><p>Добавьте блюда из каталога — здесь появится ваш заказ.</p><button className="primary-button" onClick={() => setCartOpen(false)}>Перейти к меню</button></div>
            )}
          </aside>
        </div>
      )}

      {assistantOpen && (
        <div className="assistant-panel">
          <div className="assistant-heading">
            <div className="assistant-avatar"><Sparkles size={18} /></div>
            <div><strong>Помощник MK Family</strong><small>Поиск по каталогу</small></div>
            <button className="close-button" onClick={() => setAssistantOpen(false)} aria-label="Закрыть помощника"><X size={19} /></button>
          </div>
          <div className="assistant-disclaimer">Ищет по каталогу. Отметки остроты не подтверждены кухней; состав и безопасность при аллергии уточняйте у оператора.</div>
          <div className="chat-messages">
            {chat.map((message, index) => (
              <div className={"chat-message " + message.role} key={index}>
                <p>{message.text}</p>
                {message.items?.length ? (
                  <div className="chat-results">
                    {message.items.map((item) => (
                      <div className="chat-result" key={item.id}>
                        <span><b>{item.name}</b><small>{item.restaurant}</small></span>
                        <strong>{formatPrice(item.price_kzt)}</strong>
                        <button onClick={() => addToCart(item)} aria-label={"Добавить " + item.name}><Plus size={15} /></button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {assistantBusy && <div className="chat-typing">Смотрю каталог<span> · · ·</span></div>}
          </div>
          <div className="quick-prompts">
            <button onClick={() => setAssistantInput("Покажи неострые блюда")}>Неострое</button>
            <button onClick={() => setAssistantInput("Что есть до 4000?")}>До 4 000 ₸</button>
            <button onClick={() => setAssistantInput("Какие есть комбо?")}>Комбо</button>
          </div>
          <form className="assistant-form" onSubmit={askAssistant}>
            <input value={assistantInput} onChange={(event) => setAssistantInput(event.target.value)} placeholder="Напишите, что ищете…" />
            <button type="submit" disabled={assistantBusy || !assistantInput.trim()} aria-label="Отправить"><ArrowUpRight size={19} /></button>
          </form>
        </div>
      )}
    </main>
  );
}

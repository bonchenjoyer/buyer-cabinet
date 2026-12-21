export const stages = [
  { id: "received", label: "Заявка получена" },
  { id: "matching", label: "Подбор товаров" },
  { id: "invoice", label: "Счёт готов" },
  { id: "shipping", label: "Подготовка отгрузки" }
];

const stateDetails = {
  received: {
    title: "Заявка принята",
    badge: "Получена",
    description: "Мы получили список товаров. Специалист проверит позиции и начнёт подбор предложений поставщиков.",
    actionTitle: "От вас пока ничего не требуется",
    action: "Следующий этап — подбор товаров и проверка наличия.",
    paymentLabel: "Не ожидается",
    paymentTone: "neutral",
    summaryNote: "Стоимость появится после подбора.",
    invoiceAvailable: false
  },
  matching: {
    title: "Подбираем товары",
    badge: "В работе",
    description: "Мы уточняем наличие у поставщиков. Девять позиций уже подобраны, по последней ещё ищем предложение.",
    actionTitle: "От вас пока ничего не требуется",
    action: "Продолжим подбор и сообщим, когда предложение будет готово.",
    paymentLabel: "Не оплачен",
    paymentTone: "amber",
    summaryNote: "Предварительный итог за подобранные товары.",
    invoiceAvailable: true
  },
  invoice: {
    title: "Счёт по подобранным товарам готов",
    badge: "Ожидаем оплату",
    description: "В счёт включены девять подобранных позиций. Оставшуюся позицию согласуем отдельно, когда найдём предложение.",
    actionTitle: "Проверьте счёт",
    action: "Скачайте PDF и проверьте состав предложения и реквизиты. Счёт учебный, оплачивать его не нужно.",
    paymentLabel: "Не оплачен",
    paymentTone: "amber",
    summaryNote: "Сумма счёта по девяти позициям. Оставшийся товар не включён.",
    invoiceAvailable: true
  },
  shipping: {
    title: "Готовим товары к отгрузке",
    badge: "Готовим отгрузку",
    description: "В демо-сценарии оплата за девять позиций получена. Подготавливаем их к отгрузке, оставшаяся позиция ещё на подборе.",
    actionTitle: "От вас ничего не требуется",
    action: "Следующий шаг — отгрузка оплаченных позиций.",
    paymentLabel: "Оплачен",
    paymentTone: "green",
    summaryNote: "Оплаченная сумма по девяти позициям. Оставшийся товар не включён.",
    invoiceAvailable: true
  }
};

export function getScenario(order, state) {
  const stage = stages.findIndex(item => item.id === state);
  if (stage === -1) throw new Error("Неизвестный статус заявки");

  const items = state === "received"
    ? order.items.map(item => ({
      ...item,
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: "pending"
    }))
    : order.items;

  const matched = items.filter(item => item.status === "matched");
  const total = matched.reduce((sum, item) => sum + item.unitPriceKopecks * item.quantity, 0);

  return {
    ...stateDetails[state],
    stage,
    items,
    total,
    matchedCount: matched.length,
    pendingCount: items.length - matched.length
  };
}

const rubles = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function money(kopecks) {
  return kopecks == null ? "—" : rubles.format(kopecks / 100);
}

export function filterItems(items, filter, search) {
  const query = search.trim().toLocaleLowerCase("ru-RU");
  return items.filter(item => {
    const matchesStatus = filter === "all" || item.status === filter;
    const matchesSearch = [item.clientName, item.supplierName, item.supplierSku]
      .some(value => value?.toLocaleLowerCase("ru-RU").includes(query));
    return matchesStatus && matchesSearch;
  });
}

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getScenario, filterItems, money } from "../src/model.js";

const order = JSON.parse(readFileSync(new URL("../data/order.json", import.meta.url), "utf8"));

test("исходная заявка: 9 подобранных позиций, 1 ожидает, итог 131 786 ₽", () => {
  const scenario = getScenario(order, "matching");
  assert.equal(scenario.matchedCount, 9);
  assert.equal(scenario.pendingCount, 1);
  assert.equal(scenario.total, 13178600);
  assert.equal(scenario.total, order.totalKopecks);
  assert.equal(scenario.items[9].unitPriceKopecks, null);
  assert.equal(money(null), "—");
  for (const item of scenario.items.filter(item => item.status === "matched")) {
    assert.equal(item.quantity * item.unitPriceKopecks, item.lineTotalKopecks);
  }
});

test("при получении заявки предложения и счёт ещё недоступны", () => {
  const scenario = getScenario(order, "received");
  assert.equal(scenario.items.length, 10);
  assert.equal(scenario.pendingCount, 10);
  assert.equal(scenario.matchedCount, 0);
  assert.equal(scenario.total, 0);
  assert.equal(scenario.invoiceAvailable, false);
  assert.equal(scenario.items[0].supplierName, null);
  assert.equal(order.items[0].status, "matched");
});

test("счёт доступен, оплата меняется отдельно при подготовке отгрузки", () => {
  const invoice = getScenario(order, "invoice");
  const shipping = getScenario(order, "shipping");
  assert.equal(invoice.paymentLabel, "Не оплачен");
  assert.equal(shipping.paymentLabel, "Оплачен");
  assert.equal(invoice.total, shipping.total);
  assert.equal(invoice.invoiceAvailable, true);
  assert.equal(shipping.pendingCount, 1);
});

test("фильтр ожидающих и поиск по артикулу", () => {
  assert.deepEqual(filterItems(order.items, "pending", "").map(item => item.id), [10]);
  assert.deepEqual(filterItems(order.items, "matched", "demo-008").map(item => item.id), [8]);
  assert.equal(filterItems(order.items, "pending", "demo-008").length, 0);
  assert.equal(filterItems(order.items, "all", "отвод").length, 2);
});

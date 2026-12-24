import test from "node:test"
import assert from "node:assert/strict"
import { groupProducts, pickOffer, savingOf, searchProducts } from "./martProducts.js"

const food = (id, name, price, seller, extra = {}) => ({ _id: id, name, price, packSize: "1 L", restaurantId: seller, restaurantName: seller, categoryName: "Dairy & Eggs", ...extra })
const products = groupProducts([
  food("a1", "Milk", 60, "A", { mrp: 80 }),
  food("b1", "milk ", 55, "B"),
  food("c1", "Eggs Tray", 90, "C"),
  food("d1", "Curd", 40, "A", { isAvailable: false }),
])
const [milk, eggs] = products

test("the same product in two stores is one entry, cheapest first; unavailable ones are left out", () => {
  assert.equal(products.length, 2)
  assert.deepEqual(milk.offers.map((o) => o.id), ["b1", "a1"])
})
test("a store already in the cart wins over a cheaper one, and the line in the cart wins over both", () => {
  assert.equal(pickOffer(milk).id, "b1")
  assert.equal(pickOffer(milk, [{ id: "x", sellerId: "A" }]).id, "a1")
  assert.equal(pickOffer(milk, [{ id: "x", sellerId: "A" }, { id: "b1", sellerId: "B" }]).id, "b1")
  assert.equal(pickOffer(eggs, [{ id: "x", sellerId: "A" }]).id, "c1")
})
test("savings need a higher MRP", () => {
  assert.equal(savingOf({ price: 60, mrp: 80 }), 25)
  assert.equal(savingOf({ price: 60, mrp: 0 }), 0)
})
test("search matches every word, across name, category and plurals", () => {
  assert.deepEqual(searchProducts(products, "MILK").map((p) => p.name), ["Milk"])
  assert.equal(searchProducts(products, "dairy tray")[0], eggs)
  assert.equal(searchProducts(products, "milks")[0], milk)
  assert.deepEqual(searchProducts(products, "  "), [])
})

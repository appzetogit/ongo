import test from "node:test"
import assert from "node:assert/strict"
import { shellTitle } from "./pageTitle.js"

test("fixed pages have names, with or without a trailing slash", () => {
  assert.equal(shellTitle("/wallet"), "Wallet")
  assert.equal(shellTitle("/wallet/"), "Wallet")
  assert.equal(shellTitle("/"), "Order food online")
})

test("pages with an id get a general name", () => {
  assert.equal(shellTitle("/orders/FOD-1"), "Order details")
  assert.equal(shellTitle("/help/orders/FOD-1"), "Order help")
  assert.equal(shellTitle("/addresses/abc/edit"), "Edit address")
})

test("restaurants, products and Mart lists name themselves", () => {
  for (const path of ["/restaurants/poha-junction", "/product/1", "/in-mart/products/dairy", "/in-mart/section/deals"]) {
    assert.equal(shellTitle(path), null)
  }
  assert.equal(shellTitle("/restaurants"), "Restaurants")
})

test("an unknown page shows just the brand", () => {
  assert.equal(shellTitle("/nope"), "")
  assert.equal(shellTitle("/constructor"), "")
})

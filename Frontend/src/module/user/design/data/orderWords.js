/** Order texts are written for food; a Mart order comes from a store and is packed, not cooked. */
export const isMartOrder = (order) => order?.vertical === "quick"
export const orderWords = (order, text) =>
  isMartOrder(order)
    ? String(text)
        .replace("Preparing your food", "Packing your order")
        .replace("Food is ready", "Order is packed")
        .replace(/restaurant/g, "store")
        .replace(/your food\b/g, "your items")
        .replace(/the food\b/g, "the items")
    : text

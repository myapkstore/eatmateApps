# Add-to-Cart popup + size cart list update

- `src/client/Home.tsx`: new `AddSheet` popup (size chips with prices, quantity, "Add More Items" multi-select of other sizes, total, Add to Cart). Add button on dish cards now opens it.
- `src/client/Checkout.tsx`: cart list shows size tag, price each, line total; stepper min 1; trash removes the line; subtotal shows item count.
- `src/admin/MenuSets.tsx`: new size set defaults now include Extra Large.

No database, order, payment or scheduling logic changed. Prices per size are set in Admin > Menu > dish with sizes.

- `src/admin/MenuPage.tsx` + `MenuSets.tsx`: single dishes now have an "Add sizes (Small / Medium / Large…)" button in Edit dish. It opens the size sheet pre-filled with the dish; the dish becomes the first size (same id, so its recipe/costing is kept) and the other sizes are added.

- `src/admin/MenuPage.tsx`: Admin Menu list shows ONE card per dish with sizes (a list of Small/Medium/Large… with price and pax). Pencil opens the size sheet; trash deletes all sizes (with confirm); ON/SOLD OUT toggles all sizes. Single dishes and packages keep their own cards.

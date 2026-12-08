---
# Words on the Payment details section of the registration details page
# (payment-details-list.njk): the fee table and the offline payment form.
# The fee groups and lines (Application fee, Subsidiary fee and the lines
# under them) come from the submission's data.
section: Fee table
# Read out by screen readers only
caption: Payment details
# The table's column headings
columns:
  items: Items
  description: Description
  units: Units
  amount: Amount
# The last two rows
subTotal: Sub-total
totalOutstanding: Total outstanding
# Older submissions with no fee groups show a list in place of the table,
# with this row first
applicationFee: Application fee

offlinePayment:
  section: Offline payment form
  label: Offline payment details
  hint: Include details of any offline payments, for example, £600.00 or £193.54. Adjustments can also be added, including for negative amounts.
  button: Submit offline payment
---

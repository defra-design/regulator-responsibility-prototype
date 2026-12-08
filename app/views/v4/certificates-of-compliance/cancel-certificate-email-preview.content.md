---
# Words on the cancellation email preview (cancel-certificate-email-preview.njk),
# a standalone page that shows the email itself.
# Text in curly brackets, such as {name}, marks where data goes.
section: Cancellation email
subject: You need to resubmit your certificate of compliance
ariaLabel: Cancellation email preview
meta:
  from: "From:"
  fromName: Extended Producer Responsibility for Packaging (pEPR)
  fromAddress: noreply@notifications.service.gov.uk
  to: "To:"
  subject: "Subject:"
department: Department for Environment, Food & Rural Affairs
greeting: "Dear {name}"
whatToDo: What you need to do
needHelp: Need help?
help: "Contact {email}."
helpEmail: packagingproducers@environment-agency.gov.uk
# The two paragraphs for each cancel reason, read by the route: the first
# under the greeting, the second under "What you need to do". The first is
# also kept with the cancelled submission. {signerName} is the name the
# declaration should have been signed with.
reasons:
  incorrect-signer:
    note: The name you typed into the certificate of compliance declaration does not match the name on your account.
    note2: "Resubmit your certificate of compliance before 31 January 2027 making sure that the name you type into the declaration exactly matches: {signerName}"
  obligations-changed:
    note: Your recycling obligations have changed since you submitted your certificate of compliance.
    note2: Meet your new recyling obligations and resubmit your certificate of compliance before 31 January 2027.
  submitted-early:
    note: You have time to buy enough packaging recycling notes (PRNs) or packaging export recycling notes (PERNs) to meet your recycling obligations.
    note2: Buy enough PRNs or PERNs to meet the recycling obligations detailed in the report packaging data service and resubmit your certificate of compliance before 31 January 2027.
  producer-request:
    note: You have asked us to cancel your certificate of compliance.
    note2: Resubmit your certificate of compliance before 31 January 2027.
---

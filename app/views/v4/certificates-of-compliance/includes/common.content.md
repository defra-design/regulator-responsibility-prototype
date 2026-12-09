---
# WORDS SHARED BY THE CERTIFICATE AND STATEMENT PAGES (v4)
# Words that the same kind of element repeats on several pages. Change one
# here and every page that shows it changes. Each page's own words file says
# at the top that it also uses this file.
#
# Words that only look the same but mean something different (such as
# "Completed" as a tab and as a status) are not here: they stay in each
# page's own file, so changing one never changes the other.
#
# Text in curly brackets marks where data goes. Do not change it:
#   {date}, {time}  a date and a time
section: Shared words
# Before the browser tab title when a page shows an error: the accept,
# cancel and details pages and both lists
errorPrefix: "Error: "
# Before the browser tab title on both lists: the open tab's name, and from
# page 2 its page number, so each tab and page has its own title
listTitle:
  tab: "{tab} – "
  paged: "{tab} (page {page} of {pages}) – "
# The title of the error box at the top of the accept, cancel and details
# pages and the list search
errorSummaryTitle: There is a problem
# The back link on the accept, cancel, check and email pages
back: Back
# The button on the accept and cancel pages
continue: Continue
# The back link on both lists
backToHome: Back to home
# Above both lists once the deadline has passed
deadlineNotice: The submission deadline of 31 January 2027 has passed.
# Where a value will come but has not yet: rows on the details page, cells
# in the lists, the Previous years table and the cancelled list
noData: No data
# Where there is no value to give: the Current year and Previous years
# tables and the list search
notApplicable: Not applicable
# A date with its time: the details page's status rows and Current year table
dateAt: "{date} at {time}"
# After a link that opens in a new tab: the Current year and Previous years
# tables (a space comes first)
opensInNewTab: " (opens in new tab)"
# The words that go into {document}, {Document}, {producer} and {Producer}
# on every page, by who submitted
producer:
  document: certificate
  Document: Certificate
  producer: producer
  Producer: Producer
complianceScheme:
  document: statement
  Document: Statement
  producer: compliance scheme
  Producer: Compliance scheme
---

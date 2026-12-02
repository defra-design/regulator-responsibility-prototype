# Decision record: why this prototype is not built from markdown files

<!-- date: 2026-12-02 -->

<!-- description: Why the regulator prototype keeps its pages as templates instead of building each page from a content designer's markdown file, as the content-driven-prototype does. -->

**Decision:** keep the prototype's pages as they are. Don't rebuild them so that each page comes from a markdown file.

**Decided by:** the prototype owner, 2 December 2026.

## What we looked at

Another prototype, `content-driven-prototype`, builds every screen from one plain text file (markdown). A content designer opens the file for a page, changes the words and saves it. The page changes straight away. They never need to touch code.

We wanted to know if that could work here. The problem it would solve is a real one: content designers find it hard to find the right page, version or state in GitHub.

## Why it doesn't fit this prototype

That approach works well when every page shows the same thing each time. This prototype isn't like that.

1. **Pages are built from data.** Many pages are lists of records, such as hundreds of registration submissions. They have tabs, counts, search, sorting and pages of results. A markdown page is fixed text, so it has no way to show a row for each record.
2. **The same page changes with who is looking.** An admin user and a basic user see different tabs and actions. Each regulator also sees only their own nation's work. One fixed file per page can't show those differences.
3. **The same page changes with the state of the case.** A submission can be Pending, Queried, Granted, Refused or Cancelled. Assigning a case, querying it or making a decision changes what the page shows. In markdown, each state would need its own copy of the page, or code to choose between them. That means we would be back to code.
4. **Much of the wording isn't on one page.** Some wording is shared by many pages, such as headers, footers, banners and lists that appear in more than one place. Some is put together from data, such as "30 unassigned submissions". A file per page can't hold wording that belongs to many pages or is made from numbers.
5. **It would mean starting again.** There are about 460 page templates across v3 and v4. Every one would have to be rebuilt. A shared content folder would also mix v3 and v4, and we keep those two separate on purpose.

In short, the markdown approach suits a simple form-style journey. This prototype is a caseworking tool full of live data, user roles and case states.

## What we tried instead

We built a link in the v4 footer that downloaded a page's wording as a markdown file. A content designer could edit it and hand it back to Claude. We removed it the same day, because it was not going to be useful in practice.

## How wording changes are made now

- A content designer gives the new wording, with the page or pages it's on.
- Claude finds every place that wording appears in that version and asks how far the change should reach. Then it makes the change exactly as written.
- A check runs before each change is saved. It blocks any wording that has not been agreed.
- Bigger changes go through a brief and can have a change record. The change record shows what changed, why, and a before and after picture.

## Sources

- The full comparison: `briefs/2026-11-17-content-doc-into-prototype/findings.md`
- The brief, with the export link that was tried and dropped: `briefs/2026-11-17-content-doc-into-prototype.md`

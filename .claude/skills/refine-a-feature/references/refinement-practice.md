# Refinement and three amigos: best practice reference

The evidence behind the `refine-a-feature` skill. Every quote is from the page itself, gathered 9 November 2026. Cite these, not memory.

**How this was gathered (9 November 2026).** GOV.UK Service Manual pages were read as plain text through the GOV.UK Content API (`https://www.gov.uk/api/content/<path>`), so those quotes are character-exact. Blog posts, Cucumber, Mountain Goat Software, the Scrum Guide, Agile Alliance, Dinwiddie and Jeffries were downloaded with curl and converted to text, so those quotes are also exact. xp123.com (INVEST), humanizingwork.com and jpattonassociates.com blocked curl, so they were read with WebFetch, which returns a model's extraction. Those quotes are marked *(via WebFetch)*. Check them against the page before treating them as character-exact.

**What failed or does not exist:**
- `service-manual/agile-delivery/agile-methods-an-introduction` and `.../working-in-sprints` returned nothing usable from the Content API.
- No Service Manual page on "scenarios and edge cases" exists.
- The Service Manual has no page on story mapping, definition of ready, definition of done, three amigos or Given/When/Then. Those come from the blogs and outside sources below.
- `cucumber.io/blog/bdd/3-amigos/` and `cucumber.io/docs/bdd/discovery/` return 404. The live pages are `/docs/bdd/discovery-workshop/` and `/docs/bdd/who-does-what/`.
- `scrum.org/resources/blog/walking-through-definition-ready` was blocked (CloudFront 403). Mike Cohn's post is used for the definition of ready caveats instead.
- A gov.uk blog search for "example mapping" and "definition of ready" found **no** post that actually uses either phrase. Every candidate was checked by downloading it.

Labels: **Use as** is how the skill should use the source. **Synthesis** marks my own conclusions, not something a source says.

---

## 1. GOV.UK Service Manual and Service Standard

### 1.1 Writing user stories
https://www.gov.uk/service-manual/agile-delivery/writing-user-stories

- "You must use user stories when building your service - they’re essential to building and running a service that meets user needs."
- "They should always include: the person using the service (the actor); what the user needs the service for (the narrative); why the user needs it (the goal)" *(list items joined with semicolons)*
- "As a… [who is the user?] / I need/want/expect to… [what does the user want to do?] / So that… [why does the user want to do this?]"
- "The most important part of a user story is the goal. … If you’re struggling to write the goal then you should reconsider why you think you need that feature."
- "Acceptance criteria are a list of outcomes that you use as a checklist to confirm that your service has done its job and is meeting that user need. They’re often written as a list that begins with ‘it’s done when…’."
- "Large user stories (ones that would take more than a few weeks to develop and test) are typically called epics. If possible, split a large story or epic into smaller stories that can be completed within an iteration."
- "Your product manager and relevant team members can have a more in-depth discussion about the story when they’re ready to start work on it. You should record more detail from these discussions in the user story."

**Use as:** the story template, and a check to run on every story. Actor, narrative and goal must all be present. If the goal is missing, question whether the feature is needed. Acceptance criteria can use the "it's done when…" form. Split anything bigger than one iteration.

### 1.2 Learning about users and their needs
https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs

- "User needs are usually written in the format: I need/want/expect to… [what does the user want to do?] So that… [why does the user want to do this?] If it’s helpful, you can add: As a… [which type of user has this need?] When… [what triggers the user’s need?] Because… [is the user constrained by any circumstances?]"
- "Good user needs should: sound like something a real user might say; be based on evidence from user research, not assumptions; focus on the user’s problem rather than possible solutions (for example, needing a reminder rather than needing an email or letter)"
- "Treat any opinions or suggestions that do not come from users as assumptions that have to be proven by doing research."
- "You also have to consider the needs of people who provide the service or support other users (for example, caseworkers, call centre agents, inspectors, lawyers and charity workers)."
- "User needs tend to be high-level, broad in scope and stable over time. … User stories are normally written in a more constrained format than user needs and include additional information like acceptance criteria, level of complexity and dependencies."
- "When writing a user story, you should keep track of the user needs it relates to. This traceability allows you to track related activities and determine how well you’re meeting a particular user need."

**Use as:** the needs-versus-stories distinction. Use the optional **When** (trigger) and **Because** (constraint) lines to bring out scenarios and edge cases. Check that each need is about the problem, not a solution. Tag anything that does not come from users as an **Assumption**. Every story must trace back to a need ID.

Note: the Service Manual allows "need/want/expect". It does **not** require "need" over "want". Preferring "I need" is house style, not guidance (**synthesis**).

### 1.3 Agile tools and techniques
https://www.gov.uk/service-manual/agile-delivery/agile-tools-techniques

- "User stories are a way for your team to briefly record the things you need to do to build the service. You can use them to prompt discussions about features when you’re ready to start work on them."
- "Your team will have a product backlog where you’ll store the user stories you have not started work on yet in order of priority."
- "At a sprint planning meeting, the team decides what to work on next and how they’ll do it."
- "[The standup is used] to discuss what you’re working on and whether there are any problems or dependencies you need to resolve"

**Use as:** framing. A story is a prompt for a conversation, not a specification. The page does not cover refinement, story mapping, definition of ready or definition of done.

### 1.4 Core principles of agile
https://www.gov.uk/service-manual/agile-delivery/core-principles-agile

- "Agile is about constantly putting your users first. You must prioritise their needs over everyone else’s, including those of your senior stakeholders."
- "Build something that meets the need that’s most important to your users. Show it to your users, listen to their feedback and improve it. Repeat this process to meet the next most important user need."
- "make sure everything you build is accessible and secure"
- "using processes like test-driven development and automated testing (writing tests before you develop the features to be tested) to highlight issues with quality early on"
- "Your team should plan together and review these plans regularly based on: your progress; any new facts and requirements"

**Use as:** the rationale for thin slices ordered by user need. Accessibility and security belong in every story, not in a later phase. Tests are written before the build.

### 1.5 Quality assurance: testing your service regularly
https://www.gov.uk/service-manual/technology/quality-assurance-testing-your-service-regularly

- "You should test the usability of your service as well as the technical parts."
- "You should make sure all members of your team know how to: set goals for quality and measure your service’s performance against them; identify problems or risks with any aspect of your service; take action to fix any issues and improve quality"
- "You will not know how good your product is until you test it in simulations of both normal and unusual conditions (for example, when your service has lots of visitors or is attacked)."
- "From discovery, you should think about the quality of your service."
- Types to consider: "capacity and performance testing", "vulnerability and penetration testing", "exploratory testing", "accessibility testing", "functional testing".

**Use as:** the test lens. Ask for normal **and** unusual conditions (load, attack). Use the five test types as a prompt list for non-functional acceptance criteria.

### 1.6 Exploratory testing
https://www.gov.uk/service-manual/technology/exploratory-testing

- "The goal of exploratory testing is to explore a system as a user would, without a script to test a predetermined outcome."
- "[Other people good at exploratory tests include] business analysts; product managers; subject matter experts. These people tend to know what a system should be able to do, and are therefore well suited to testing it."
- "An exploratory test that discovers a bug can be developed into a test scenario and automated."
- "Test charters give exploratory testing sessions a mission without being prescriptive."

**Use as:** an optional output. Draft a test charter (scope, goal, test data) for the parts that are hard to pin down as examples.

### 1.7 Making your service accessible: an introduction
https://www.gov.uk/service-manual/helping-people-to-use-your-service/making-your-service-accessible-an-introduction

- "Before you design or build anything, you need to think about how users might access and use your service."
- "meet level AA of the Web Content Accessibility Guidelines (WCAG) 2.2 as a minimum"
- "work on the most commonly used assistive technologies - including screen magnifiers, screen readers and speech recognition tools"
- "Accessibility is not the responsibility of one person. Everyone on your team is responsible for making your service accessible."
- "Someone’s ability to use a service could be affected by their: location …; health …; equipment …"
- "Running a combination of manual and automated tests each time you develop a new feature means you can sort out issues that could be costly to fix later."

**Use as:** the accessibility lens. Every story gets WCAG 2.2 AA plus assistive-technology criteria. Prompt for situational and temporary impairments (location, health, equipment) as well as permanent ones.

### 1.8 Service Standard points relevant to refinement
| Point | URL | Quotes | Use as |
|---|---|---|---|
| 1 Understand users and their needs | https://www.gov.uk/service-manual/service-standard/point-1-understand-user-needs | "Look at the full context to understand what the user is trying to achieve, not just the part where they have to interact with government." · "The real problem might not be the one you originally thought needed solving. Testing your assumptions early and often reduces the risk of building the wrong thing." | Problem lens. Ask what the user is really trying to do. Flag the riskiest assumptions. |
| 2 Solve a whole problem | https://www.gov.uk/service-manual/service-standard/point-2-solve-a-whole-problem | "understand any genuine constraints that affect the service - for example, legislative constraints - and work with policy professionals to solve any problems those constraints are causing" · "make sure services are scoped according to how users think and what they need to do - not too narrow or too broad" · "work towards minimising the number of times users have to provide the same information to government" | Scope, dependencies and legal-rule lens. Ask what comes before and after this story in the journey. |
| 4 Make it simple | https://www.gov.uk/service-manual/service-standard/point-4-make-the-service-simple-to-use | "make sure the service helps the user to do the thing they need to do as simply as possible - so that people succeed first time, with the minimum of help" · "test all the parts of the service that the user interacts with - online parts and offline parts (like letters)" · "following the GOV.UK style guide for all text, online and offline" | Design and content lens. Ask about offline touchpoints such as letters and emails. |
| 5 Everyone can use it | https://www.gov.uk/service-manual/service-standard/point-5-make-sure-everyone-can-use-the-service | "meet accessibility standards, including both online and offline parts" · "make sure that people are not excluded from being able to use the service because they lack digital skills or internet access, providing appropriate assisted digital support to cover any gaps" | Accessibility and assisted-digital lens. |
| 6 Multidisciplinary team | https://www.gov.uk/service-manual/service-standard/point-6-have-a-multidisciplinary-team | "It’s important that people who are involved in decision making are part of the team" · "provide the team with access to the specialist expertise it needs (for example legal, policy or industry-specific analysis …)" · "If your service uses artificial intelligence (AI), you must have someone on or available to the team who fully understands how it works and the impact of using it." | Who to invite beyond the three amigos. Who can answer the open questions. |
| 8 Iterate and improve | https://www.gov.uk/service-manual/service-standard/point-8-iterate-and-improve-frequently | "Services are never ‘finished’." · "Iteration is not just for the early stages of a service’s development." | Justifies deferring rules to later stories. |
| 9 Secure, protects privacy | https://www.gov.uk/service-manual/service-standard/point-9-create-a-secure-service | "collect, process and store data securely and in a way which respects users’ privacy" · "maintain an assessment of security risks and mitigate threats with appropriate protections" | Security and privacy lens. |
| 10 Define success | https://www.gov.uk/service-manual/service-standard/point-10-define-success-publish-performance-data | "identify metrics which will indicate how well the service is solving the problem it’s meant to solve, and track performance against them" | Ask how we will know it worked. |
| 14 Operate reliably | https://www.gov.uk/service-manual/service-standard/point-14-operate-a-reliable-service | "have appropriate monitoring in place, together with a proportionate, sustainable plan to respond to problems identified by monitoring" · "monitor outcomes for users and ethical issues such as bias, not just technical faults" | Operations and support lens. |

### 1.9 Roles: business analyst and QA (Service Manual and DDaT framework)
- Service Manual, *What each role does in a service team* (https://www.gov.uk/service-manual/the-team/what-each-role-does-in-service-team):
  - "[A business analyst will] elaborate user needs, business needs and constraints into user stories to enable effective design, development, testing and adoption of services"
  - "The quality of any digital service is the responsibility of the entire team, and the final responsibility lies with the service owner."
  - "[Your product manager works with the delivery team to] prioritise user stories for each work sprint"
- DDaT Capability Framework, business analyst (https://ddat-capability-framework.service.gov.uk/role/business-analyst):
  - "identify and elaborate user and business needs to enable effective design, development and testing of services and business change"
  - "understand any business and policy constraints that need to be considered, and assess the implications"
  - Senior business analyst, Practitioner level: "define and assure artefacts, such as problem statements, epics, features, user stories, acceptance criteria and non-functional requirements, to communicate business and user needs" · "lead and define the approach to manage artefacts and ensure traceability"
- DDaT Capability Framework, quality assurance test analyst (https://ddat-capability-framework.service.gov.uk/role/quality-assurance-test-analyst): "interprets testing needs, creating and executing appropriate tests to ensure quality and alignment with requirements" · "analyse artefacts and prototypes"

**Use as:** the list of artefacts the skill produces is the DDaT BA list: problem statement, epic, feature, user stories, acceptance criteria, non-functional requirements and traceability. QA "analyses artefacts and prototypes", so give the tester the prototype.

---

## 2. Government blog posts (each checked to contain the phrase)

### 2.1 Creating better acceptance criteria for user stories (GDS Technology blog, GOV.UK Verify, 4 March 2015)
https://technology.blog.gov.uk/2015/03/04/creating-better-acceptance-criteria-for-user-stories/
- "They set the boundaries of what should be achieved - telling the developer when to stop, the QA how to test, and the product owner what to expect. Because they’re used by technical and non-technical people, ACs must use simple language and be non-implementation specific."
- "Given - the conditions assumed true at the start of this scenario / When - the event that triggers this scenario / Then - the outcome of this scenario"
- "Smoother QA process - edge cases are now bettered considered in ACs as they focus on user behaviour and the possible outcomes."
- "Technical details - leave them for the technical notes section of the card. If technical details appear in ACs, your story may be too technical to begin with."
- "The solution - don’t specify the solution up front - decide as late as possible!"

**Use as:** checks to run on acceptance criteria. Plain language. No implementation detail, which goes in technical notes. No solution. Written in Given/When/Then from the user's point of view.

### 2.2 How GOV.UK Pay used Behaviour Driven Development to improve delivery times (GDS Technology blog, 29 July 2019)
https://technology.blog.gov.uk/2019/07/29/how-gov-uk-pay-used-behaviour-driven-development-to-improve-delivery-times/
- "The root of the problem seemed to be stories which left too much room for interpretation. We committed to doing more upfront analysis, running story breakdown sessions, and creating smaller stories with clearly defined tasks and acceptance criteria."
- A "bad" AC "leaves lots of unanswered questions as we do not know what: language codes are supported; formats are supported for the language codes; the error message is for an unsupported language code; happens if a service does not send a language code at all"
- "BDD focuses on using concrete examples to illustrate different scenarios in a user story."
- "[BDD] made it easier to spot scenarios we had not previously identified; forced us to answer difficult questions early on …; quickly showed if stories were too large and needed breaking down; acceptance criteria act as concrete test cases"
- "BDD requires teams to spend time on collaborating and reviewing acceptance criteria before coding begins."

**Use as:** a worked example of the default-value, valid-value and invalid-value pattern (Scenario 1, 2, 3), plus the error message. Use the four "we do not know what" questions as a template for probing any input.

### 2.3 Improving accessibility with accessibility acceptance criteria (Inside GOV.UK, 24 January 2018)
https://insidegovuk.blog.gov.uk/2018/01/24/improving-accessibility-with-accessibility-acceptance-criteria/
- "They are a list of conditions that a user interface must meet to be considered accessible. They help us raise awareness of access needs and maintain accessibility as we iterate."
- "By drafting the criteria upfront, we are forced to think about accessibility and the range of users from the start."
- "Identify where there is a high risk of introducing an accessibility barrier and include criteria that prevent it."
- "Criteria are useful if they are specific and testable."
- "Like acceptance criteria in user stories, accessibility acceptance criteria describe an outcome rather than the solution."
- "When accessibility bugs are found … add further criteria and treat them like a failing unit test."

**Use as:** a dedicated accessibility AC block per story. Make it specific to the component's high-risk barriers, not a copy of WCAG. Example: the autocomplete list ("be focusable with a keyboard", "indicate when it has keyboard focus", …).

### 2.4 Three amigos in DWP and GDS posts
- *My first week as a Business Analyst in Digital DWP* (DWP Digital, 9 October 2015), https://dwpdigital.blog.gov.uk/2015/10/09/my-first-week-as-a-business-analyst-in-digital-dwp/ : "the ‘three amigos’ process, which is a discussion between the BA, developer and quality assurer to ensure the user stories are well formed, provide context and also give the opportunity to clarify any points ready for sprint planning." · "After working on the user stories we identified our acceptance criteria using “Given, When, Then.”"
- *So what does a Delivery Manager actually do…?* (DWP Digital, 29 July 2015), https://dwpdigital.blog.gov.uk/2015/07/29/so-what-does-a-delivery-manager-actually-do/ : "Our business analyst, developer and quality assurer get together regularly throughout a sprint as a “3 Amigos” session to flesh out the next set of user stories, so our backlog is sufficiently refined to take into sprint planning for it to run like clockwork."
- *What the private beta means to the PIP digital claim team* (DWP Digital, 4 November 2015), https://dwpdigital.blog.gov.uk/2015/11/04/what-the-private-beta-means-to-the-personal-independence-payment-pip-digital-claim-team/ : "[BAs] work closely with the developers to understand the impacts of different ways we might build each feature. Based on this we can make sure there are no ‘gaps’ in our service, and develop acceptance criteria for each story so that we ‘build the right thing’ for the user and also that we ‘build it right’." · "Our regular 3 amigos session supports this – when we bring quality assurance, business analysis and development together."
- *Documenting how you work* (GDS, 1 December 2015), https://gds.blog.gov.uk/2015/12/01/documenting-how-you-work/ : "the user stories put together by the PIP team’s business analysts were influenced by insights from user research sessions." · "the three amigos sessions between the business analysts, the technologists and the product owner really drove the whole process"
- *An experience in business analysis* (DWP Digital, 20 May 2019), https://dwpdigital.blog.gov.uk/2019/05/20/an-experience-in-business-analysis/ : lists "Three Amigos, use cases, writing user stories using Gherkin, Scenarios, MoSCoW, personas" among BA techniques.

**Use as:** government precedent for the session format. Three amigos runs regularly through the sprint, ahead of planning. In government the business perspective is usually held by the BA, with the product owner. Its output is well-formed stories with Given/When/Then acceptance criteria. User research feeds the stories.

### 2.5 Other relevant government posts
- *How we use Kanban on the GOV.UK Publishing Platform team* (Inside GOV.UK, 15 February 2017), https://insidegovuk.blog.gov.uk/2017/02/15/how-we-use-kanban-on-the-gov-uk-publishing-platform-team/ : "Definitions of done are criteria all pieces of work must meet before they can be considered done, or to move from one stage to another. Acceptance criteria are similar, except that they are unique to each story." **Use as:** keep team-wide definition of done items, such as accessibility testing, out of each story's acceptance criteria. Reference the definition of done instead.
- *How to improve user needs* (Defra digital, 22 January 2016), https://defradigital.blog.gov.uk/2016/01/22/how-to-improve-user-needs/ : "if you've got more than 10, doublecheck you haven't got a new user need lurking. Just because it's related, it doesn't mean it's part of the same need." · "It's rare that a good user need is 'everything-I-need-to-know-about-x'. (It's often a giveaway for needs that are retro-fitted to regulations.)" · "The goal for the user is 'so I can comply with the law’. All content we publish is about following the law, that's a given." **Use as:** checks. More than about 10 acceptance criteria suggests a split. Reject "so that I comply with the law" as a goal. This applies directly to regulatory work.
- *Securing development in an agile environment* (GDS Technology blog, 26 August 2016), https://technology.blog.gov.uk/2016/08/26/securing-development-in-an-agile-environment/ : "Security teams can address this debt by putting stories into the product teams’ development pipeline, or adding acceptance criteria to current development stories. This requires close collaboration between the product team and security experts." **Use as:** security as acceptance criteria and stories.
- *Testing is overrated, let’s talk quality instead* (Defra digital, 26 October 2017), https://defradigital.blog.gov.uk/2017/10/26/testing-is-overrated-lets-talk-quality-instead/ : "[from] having a play with the service and talking to the developer next to you, as they write code to pass the team’s scenarios" · "from not considering usability and inclusion, to considering usability and inclusion"
- *Giving nature a digital hand* (Defra digital, 22 June 2021), https://defradigital.blog.gov.uk/2021/06/22/giving-nature-a-digital-hand/ : "During Discovery we identified around 200 user stories and 50 non-functional requirements. … we have a project vision and a minimum viable product (MVP) to guide refining this backlog" · "Collaboration between NE and DDTS colleagues during backlog refinement and sprint planning will be essential." **Use as:** non-functional requirements are a backlog type of their own. Refinement is guided by an MVP or vision.

---

## 3. Three amigos: origin and practice

### 3.1 George Dinwiddie, "If you don’t automate acceptance tests?" (17 June 2009)
https://blog.gdinwiddie.com/2009/06/17/if-you-dont-automate-acceptance-tests/
- "So, a Product Owner, a Developer, and a Tester walk into a bar sit down to talk about something that the system under development should do. The Product Owner describes the user story. The Developer and Tester ask questions (and make suggestions) until they think they can answer the basic question, “How will I know that this story has been accomplished?”"
- "No matter how or when it’s done, these three amigos (to borrow a term from my friends at Nationwide) must agree on this basic criteria or things will go wrong."
- "Turning this agreement into an automated acceptance test (or three) gives it a precision that often tests the agreement and uncovers fuzziness or conflicting definitions in the words we use."

Attribution: Dinwiddie popularised the term and Agile Alliance credits him, but he says he borrowed it from colleagues at Nationwide. Write "popularised by George Dinwiddie", not "coined by".

**Use as:** the exit question for each story is "How will I know that this story has been accomplished?"

### 3.2 Agile Alliance glossary: Three Amigos
https://www.agilealliance.org/glossary/three-amigos/
- "Business – What problem are we trying to solve? / Development – How might we build a solution to solve that problem? / Testing – What about this, what could possibly happen?"
- "People holding these different perspectives should collaborate to define what to do, and agree on how they know when it is done correctly. The end result … results in a clearer description of an increment of work often in the form of examples"
- Also known as "Story Kick-Off huddles or the Triad"
- Common pitfalls: "Limiting three amigo discussions to only three people." · "Expanding the three amigos discussion to the team. The intent of this practice is to include each necessary perspective in as small a group as possible." · "Three amigo discussions become regularly scheduled meetings and are treated as another ceremony … instead of as a handy guide of what perspectives should be included"

**Use as:** the three lead questions, one per perspective. It is about perspectives, not headcount: add design, content, data or policy when the story needs them.

### 3.3 Cucumber: BDD, discovery workshop, who does what
- https://cucumber.io/docs/bdd/ : "First, take a small upcoming change to the system -- a User Story -- and talk about concrete examples of the new functionality to explore, discover and agree on the details of what's expected to be done." · "We call these practices Discovery, Formulation, and Automation." · "The scrutiny of a discovery session often reveals low-priority functionality that can be deferred from the scope of a user story" · "If you're new to BDD, discovery is the right place to start."
- https://cucumber.io/docs/bdd/discovery-workshop/ : "As late as possible before development on a new User Story begins, in order to prevent details from being lost." · "A good rule-of-thumb is 3-6 people, but at a bare minimum your Three Amigos should be present" · "about 25-30 minutes per story. If you need any more time than this, it's likely the story is far too large and should be broken down, or some of the specifics are missing." · Names three models: Example Mapping, OOPSI Mapping, Feature Mapping.
- https://cucumber.io/docs/bdd/who-does-what/ : "As the tester comes up with edge cases, the product owner is responsible for deciding what is within scope." · Tester: "How will the application break? What user stories have we not accounted for within these Features?" · Developer: "What are some of the roadblocks or requirements behind the scenes?" · "there is no reason to limit these meetings to three people—or to hold only one such meeting at the beginning of the project." · "If you can’t describe your scenario in a single sentence (and not a run-on sentence), then it’s probably trying to cover too much"
- https://cucumber.io/docs/bdd/examples/ : "Good BDD examples are concrete rather than abstract. They mention names of people and places, exact dates and amounts, and anything that is relevant to the problem domain of the software. Good examples don't mention technical details."

**Use as:** session timing (just in time), size (3 to 6 people, 25 to 30 minutes a story) and a scope rule: the product person decides whether an edge case is in scope. Examples use concrete, domain-real data.

---

## 4. Example Mapping: Matt Wynne, "Introducing Example Mapping" (Cucumber blog, 8 December 2015)
https://cucumber.io/blog/bdd/example-mapping-introduction/
- "Before you pull a user story into development, it’s crucial to have a conversation to clarify and confirm the acceptance criteria. Some people do this during their backlog refinement or planning poker sessions. Other teams have a specific three amigos meeting, specification workshop or discovery workshop."
- Cards: "story under discussion on a yellow card" · "acceptance criteria, or rules that we already know, on a blue card" · "examples … on a green card and place them under the relevant rule" · "questions that nobody in the room can answer … on a red card"
- Reading the map: "A table covered in red (question) cards tells us that we still have a lot to learn about this story. A table covered in blue (rule) cards tells us that this story is big and complicated. Perhaps we can slice it? … A rule with many examples might be over-complex."
- "A small group of amigos should be able to map out a well-understood, well-sized story in about 25 minutes." · "we use a quick thumb-vote after 25 minutes to determine whether we think the story is ready to pull into development. Even if there are some questions remaining, you might think they’re minor enough that you can resolve them as you go. Let the group decide."
- "just try to capture a list of rough examples, using the friends episode naming convention … The one where the customer forgot his receipt" · "When the outcome (Then) is unclear, you don’t have an example, you have a question."
- "Instead of letting everyone share their opinion about what they think the outcome should be, simply capture the question and move on."
- "my preference is for the product person to spend their time and energy in the example mapping session, and leave the actual writing of Gherkin to their other two amigos."
- "You’ll find that rules make natural fault lines for slicing your story."

**Use as:** the core session format and the shape of the skill's output: story, then rules, then examples under each rule, then questions. The readiness signal is a thumb vote and a map without many red cards. The skill should pre-fill the map and leave Gherkin until after the session. Any example with an unknown outcome becomes a question.

---

## 5. Specification by example and Gherkin
- Writing better Gherkin, https://cucumber.io/docs/bdd/better-gherkin/ : "Your scenarios should describe the intended behaviour of the system, not the implementation. In other words, it should describe what, not how." · "a good question to ask yourself when writing a feature clause is: “Will this wording need to change if the implementation does?”. If the answer is “Yes”, then you should rework it avoiding implementation specific details." · "A declarative style helps you focus on the value that the customer is getting, rather than the keystrokes they will use."
- Who does what (above): "any Given step line should describe only one thing. If you have words like “and” in the middle of a step, you are probably describing more than one step" · "Don't say the same thing in different ways — say it the same way every time."
- Ron Jeffries, *Essential XP: Card, Conversation, Confirmation* (2001), https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/ : "The card is a token representing the requirement." · "The conversation is largely verbal, but can be supplemented with documents. The best supplements are examples; the best examples are executable" · "I’d suggest starting with card, conversation, confirmation, and adding in other documents only if they are clearly needed."

**Use as:** a lint for drafted scenarios. Declarative, no UI mechanics (clicks, field names, URLs), one idea per step, the same wording for the same thing, and passes the "would this change if the implementation did?" test. The 3Cs keep the skill's output to the minimum needed to start the conversation.

---

## 6. INVEST, splitting and definition of ready

### 6.1 Bill Wake, "INVEST in Good Stories, and SMART Tasks" (xp123.com, 17 August 2003) *(via WebFetch)*
https://xp123.com/invest-in-good-stories-and-smart-tasks/
- "Stories are easiest to work with if they are _independent_. That is, we’d like them to not overlap in concept, and we’d like to be able to schedule and implement them in any order."
- Negotiable: "It is not an explicit contract for features; rather, details will be co-created by the customer and programmer during development." · "A good story captures the essence, not the details."
- Valuable: "We want to give the customer the essence of the whole cake, and the best way is to slice vertically through the layers."
- Estimable: "We don’t need an exact estimate, but just enough to help the customer rank and schedule the story’s implementation."
- Small: "Stories typically represent at most a few person-weeks worth of work."
- Testable: "Writing a story card carries an implicit promise: “I understand what I want well enough that I could write a test for it.”" · "If a customer doesn't know how to test something, this may indicate that the story isn't clear enough, or that it doesn't reflect something valuable to them, or that the customer just needs help in testing."

**Use as:** a check on each output story, with one line per letter and a pass, query or fail.

### 6.2 Richard Lawrence and Peter Green, "The Humanizing Work Guide to Splitting User Stories" *(via WebFetch; no date on the page)*
https://www.humanizingwork.com/the-humanizing-work-guide-to-splitting-user-stories/
- "Start by making sure that the story (or feature) you are trying to split satisfies the INVEST criteria (other than small)."
- "stories should cut across architectural layers as necessary to deliver value."
- Patterns: "Workflow Steps", "Operations (e.g. CRUD)", "Business Rule Variations", "Variations in Data", "Data Entry Methods", "Major Effort", "Simple/Complex", "Defer Performance", "Break Out a Spike".
- "The spike split is last because it should be your last resort."
- Choosing a split: "Choose the split that lets you deprioritize or throw away a story." · "Choose the split that gets you more equally sized small stories."
- "Most of the story splitting patterns are just examples of identifying a source of variation and reducing it to one."

### 6.3 Mike Cohn, "SPIDR: Five Simple but Powerful Ways to Split User Stories" (Mountain Goat Software, last updated 6 August 2026)
https://www.mountaingoatsoftware.com/blog/five-simple-but-powerful-ways-to-split-user-stories
- "almost every story can be split with one of five techniques" (Spike, Path, Interfaces, Data, Rules)
- "P is for Path. If a user can do something in multiple ways … that’s a great area for splitting."
- "To split a story by data, consider whether you can deliver value in an iteration by simplifying or restricting the data that's supported."
- "R is for Rules. Temporarily relaxing support for the rules that a story will ultimately need to support can make large stories smaller."
- "Extracting a spike makes the original story smaller … But normally it won’t be the first technique you’ll reach for."

**Use as (6.2 and 6.3):** the splitting step. Pick the source of variation (path, rule, data, interface, workflow step, operation). Reduce it to one for the first story and defer the rest. Prefer splits that let a story be dropped. Use a spike last. In a regulatory service, relaxing a rule must not ship a non-compliant release: a slice that relaxes a rule can be built first but released only once the rule is in (**synthesis**; Cohn: "You probably can’t release the simpler version but you can still build it in that order").

### 6.4 Definition of ready caveats: Mike Cohn, "Definition of Ready: What It Is and Why It's Dangerous"
https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready
- "You can think of a definition of ready as a big, burly bouncer standing at the door of the iteration."
- "If these rules include saying that something must be 100 percent finished before a story can be brought into an iteration, the definition of ready becomes a huge step towards a sequential, stage-gate approach. This will prevent the team from being agile."
- "for most development teams, I do not recommend using a definition of ready. It’s often unnecessary process overhead."
- "Avoid including rules that require something be 100 percent done before a story is allowed into the iteration—with the possible exception of dependencies on certain teams or vendors." · "Favor guidelines rather than rules on your Definition of Ready"
- Rewrite example: "If the story involves significant new screens, rough mock ups of the new screens have been started and are just far enough along that the team can resolve remaining open issues during the iteration."

**Use as:** the skill's readiness output is a set of **guidelines with a judgement**, not a gate. Only unresolved external dependencies should block.

---

## 7. Scrum Guide 2020: Product Backlog refinement
https://scrumguides.org/scrum-guide.html
- "Product Backlog items that can be Done by the Scrum Team within one Sprint are deemed ready for selection in a Sprint Planning event. They usually acquire this degree of transparency after refining activities."
- "Product Backlog refinement is the act of breaking down and further defining Product Backlog items into smaller more precise items. This is an ongoing activity to add details, such as a description, order, and size. Attributes often vary with the domain of work."
- "The Developers who will be doing the work are responsible for the sizing. The Product Owner may influence the Developers by helping them understand and select trade-offs."
- "The Definition of Done is a formal description of the state of the Increment when it meets the quality measures required for the product."

**Use as:** the only "ready" test in Scrum is "can be Done within one Sprint". Refinement is ongoing, not a single meeting. The skill must not produce estimates, because sizing belongs to the developers.

## 8. GDS user-need framing
Covered in 1.1, 1.2 and 2.5 (Defra). Summary for the skill:
- Needs: "I need/want/expect to… so that…", optionally with "As a…", "When…" and "Because…". Use the user's own words. Base them on evidence. Keep them solution-free.
- Stories: actor, narrative and goal, with acceptance criteria, complexity and dependencies, traced to a need.
- **Synthesis:** many GDS teams write "I need" rather than "I want" so the story reads as a need, not a feature wish. The Service Manual allows either.

Supplementary, for story maps: Jeff Patton, *The New User Story Backlog is a Map* (8 October 2008, updated 12 April 2023) *(via WebFetch)*, https://jpattonassociates.com/the-new-backlog/ : "I simply arrange the small things under the big things in a bit of a grid form." · "Those big things on the top are often the essential capabilities the system needs to have." · "Arranging user stories in the order you’ll build them doesn’t help me explain to others what the system does."

---

## 9. Synthesis

### (a) Recommended workflow: prepare, run, follow up

**Before the session (the skill does this)**
1. **Frame the problem and the users.** State the problem, who has it (including caseworkers and support staff), the evidence, and what success looks like. Sources: Point 1 ("full context"); Learning about users ("caseworkers… inspectors"); Point 10 (metrics); DDaT BA ("analyse and understand a business problem").
2. **Trace to user needs.** Link each need ID, written as "I need… so that…", with When/Because where they help. Mark anything that does not come from users as an **Assumption**. Sources: 1.2 ("Treat any opinions… as assumptions"; "traceability").
3. **Place it in the journey.** Say what comes before and after, which channels (letters, emails, offline) it touches, and which legal or policy constraints apply. Sources: Point 2; Point 4 (offline parts); Patton (story map).
4. **Draft the stories.** Actor, narrative and goal for each, with the goal tested ("struggling to write the goal" means challenge the feature). Sources: 1.1.
5. **Pre-fill an example map.** For each story, list rules (blue), friends-episode examples (green) and open questions (red). Any example with an unknown outcome becomes a question. Sources: Wynne (4); Cucumber examples (concrete, domain-real data).
6. **Generate the unhappy paths.** For each input and rule, cover the valid, default or missing, and invalid values, plus the error message. Add permissions, empty states, concurrency and timing. Sources: GOV.UK Pay (2.2); QA page ("normal and unusual conditions"); Agile Alliance tester question ("What could possibly happen?").
7. **Add non-functional criteria.** Accessibility (specific, high-risk barriers), security and privacy, performance and operations. Sources: 1.7, 2.3, Point 9, Point 14, Security blog (2.5).
8. **Run the checks.** INVEST per story, acceptance criteria lint (plain language, no implementation, no solution, declarative, one idea per step), more than about 10 acceptance criteria or many rules means split. Sources: Wake; Verify blog; Better Gherkin; Defra user needs; Wynne ("covered in blue").
9. **Propose splits.** Name the source of variation and reduce it to one. Prefer splits that let a story be dropped. Use a spike last. Sources: Lawrence/Green; Cohn SPIDR; Service Manual epics.
10. **List open questions, assumptions and dependencies**, each with an owner who can answer it (policy, legal, data, another team). Sources: Point 6 (specialist expertise); Wynne ("Probably someone is missing from the conversation").

**In the session**
11. **Invite by perspective, not headcount.** At minimum business (product manager or BA), development and test. Add design, content, data or policy if the story needs them. 3 to 6 people. Sources: Agile Alliance pitfalls; Cucumber discovery workshop; Point 6.
12. **Hold it just in time and time-box it.** About 25 minutes a story, one story at a time, often (Wynne: "every other day"). Overrunning means split the story or send it back for homework. Sources: Wynne; Cucumber discovery workshop.
13. **Walk the map.** Confirm or correct the rules, add examples, capture questions and move on rather than debate. The product person decides scope when the tester raises an edge case. Sources: Wynne; Cucumber who-does-what.
14. **Readiness judgement.** Thumb vote. Ask "How will I know that this story has been accomplished?" Treat it as a guideline, not a gate; only unresolved external dependencies block. Sources: Wynne; Dinwiddie; Cohn DoR; Scrum Guide ("can be Done … within one Sprint").

**After the session**
15. **Formulate.** Developer and tester (or BA) turn the examples into declarative Given/When/Then. The product person reviews them ("Is that how I would have written it?"). Record the detail in the story. Sources: Wynne; Cucumber who-does-what; Service Manual 1.1 ("record more detail… in the user story").
16. **Chase the questions and re-refine.** Refinement is ongoing. Sources: Scrum Guide; Core principles ("any new facts and requirements").

### (b) Questions to interrogate a feature, by lens
Each question is tied to its source. Where a question is my own extrapolation it is marked **(synthesis)**.

**Product and business**
- What problem are we trying to solve, and for whom? (Agile Alliance; Point 1)
- Which user need IDs does this meet? What is the evidence, and what is an assumption? (1.2)
- What is the goal ("so that…")? If we cannot state it, do we need this? (1.1)
- How will we know it worked: which metric moves? (Point 10)
- What is the smallest slice that delivers value, and what can we defer or throw away? (Wynne; Lawrence/Green)
- Which legal or policy rules apply, and who can confirm them? (Point 2; DDaT BA "business and policy constraints")
- Is any decision here one with legal effect, and who makes it? (**synthesis**, from the project's AI-playbook rule; Point 6 AI expertise)

**Design and user**
- Who are all the actors, including caseworkers, admins and support staff? (1.2)
- What triggers the need (When), and what constrains the user (Because)? (1.2)
- What comes before and after in the journey, and what offline parts (letters, emails) does it touch? (Points 2 and 4)
- Can people succeed first time with minimum help? (Point 4)
- What paths are there (different ways to do the same thing)? (SPIDR Path)

**Development**
- How might we build a solution? What are the roadblocks or behind-the-scenes requirements? (Agile Alliance; Cucumber who-does-what)
- Which systems, APIs or other teams does it depend on? (Point 6 "back end systems"; Point 2)
- Is any part poorly understood, so it needs a spike? (Lawrence/Green; SPIDR)
- Is there a performance-heavy part that could be deferred? (Lawrence/Green "Defer Performance")

**Test and QA**
- What about this, what could possibly happen? How will it break? (Agile Alliance; Cucumber who-does-what)
- For each input: what is valid, what is the default if it is missing, what is invalid, and what is the error message? (GOV.UK Pay)
- What happens under unusual conditions such as high load or attack? (QA page)
- How will I know this story has been accomplished? (Dinwiddie)
- Is each acceptance criterion specific and testable? (Inside GOV.UK; Wake "Testable")

**Data**
- What data does it read or write, where does it come from, and which subset can the first slice support? (SPIDR Data; Lawrence/Green "Variations in Data")
- What realistic, concrete example records (names, dates, amounts) illustrate each rule? (Cucumber examples)
- Does the user have to give the same information twice? (Point 2)
- What states can the record be in, and which rules must always hold? (**synthesis**)

**Accessibility**
- Where is the high risk of an accessibility barrier, and what specific criteria prevent it? (Inside GOV.UK 2018)
- Does it meet WCAG 2.2 AA and work with screen readers, magnifiers and speech recognition? (1.7)
- What about situational impairments (location, health, equipment), and people who need assisted digital support? (1.7; Point 5)

**Content**
- What wording does this add or change, and does it follow the GOV.UK style guide online and offline? (Point 4)
- Are error messages defined for every invalid example? (GOV.UK Pay)
- Who owns the wording? (**synthesis**: route to the content designer, never draft in the session)

**Security and privacy**
- What personal or sensitive data is involved, and how is it collected, stored and retained? (Point 9)
- Who is allowed to see or do this, and what happens if someone without permission tries? (Point 9; **synthesis** for permission-state examples)
- Are there security acceptance criteria or security stories to add? (Security blog 2.5)

**Operations and support**
- What monitoring tells us it is failing, and who responds? (Point 14)
- How do we watch outcomes for users and bias, not just technical faults? (Point 14)
- What will support or caseworking teams need to handle queries about it? (Point 6 offline channels; **synthesis**)

### (c) Artefacts that make the conversation productive
| Artefact | What it holds | Source |
|---|---|---|
| Problem statement and context | Problem, users, evidence, success measure | DDaT BA ("problem statements"); Point 1; Point 10 |
| User need trace | Need IDs, "I need… so that…", When/Because, evidence or **Assumption** | Service Manual 1.2 (traceability) |
| Story map slice | Where the story sits in the journey backbone, and what is in the first slice | Patton; Point 2 |
| User stories | Actor, narrative, goal, with links to evidence | Service Manual 1.1 |
| Example map | Story, then rules, then friends-episode examples, then questions | Wynne; Cucumber discovery workshop |
| Question log | Open questions, each with an owner and a due point. Assumptions logged separately | Wynne (red cards); 1.2 (assumptions) |
| Unhappy path list | Valid, default, invalid and error message per input. Permissions, empty, unusual conditions | GOV.UK Pay; QA page |
| Acceptance criteria | Declarative Given/When/Then, or "it's done when…" | Verify blog; Better Gherkin; Service Manual 1.1 |
| Accessibility acceptance criteria | Component-specific, testable, outcome not solution | Inside GOV.UK 2018 |
| Non-functional requirements | Performance, security, privacy, monitoring, availability | DDaT BA (NFRs); Points 9 and 14; Defra 2021 |
| Dependencies list | Other teams, systems, vendors (the only acceptable "gate") | Cohn DoR; Point 2 |
| Split proposal | Source of variation, the split chosen, deferred stories | Lawrence/Green; SPIDR |
| INVEST check | Per-story pass, query or fail | Wake |
| Readiness guideline | Guidelines plus a group judgement (thumb vote), not a gate | Cohn DoR; Wynne; Scrum Guide |
| Test charter (optional) | Scope, goal, test data for exploratory testing | Service Manual exploratory testing |

**Synthesis: what the skill should not produce.** Estimates (sizing belongs to the developers, per the Scrum Guide), final Gherkin before the session (Wynne), solution or implementation detail in acceptance criteria (Verify blog), or new user-facing wording (project rule).

# Refinement and three amigos: sources

The evidence behind the `refine-a-feature` skill. Quotes were gathered on 9 November 2026 and are exact unless marked otherwise. Cite these, not memory.

GDS has no guidance on refinement sessions, three amigos, example mapping or a definition of ready. Those come from outside sources, marked **not GDS** below. **Use as** says how the skill uses each source. **Synthesis** marks a conclusion of ours, not something a source says.

The skill never writes stories, acceptance criteria, Given/When/Then or estimates. That is the team's job.

## 1. Service Standard

The skill links each coverage area to its Service Standard point (SKILL.md, step 2).
<!-- repo-only -->
The full points, with what each means at alpha, beta and live, are in `.claude/skills/service-assessment-check/references/service-standard.md`.
<!-- /repo-only -->
If that file is not installed, use the [Service Standard](https://www.gov.uk/service-manual/service-standard) itself.

## 2. GOV.UK Service Manual

### 2.1 Learning about users and their needs

https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs

- "User needs are usually written in the format: I need/want/expect to… [what does the user want to do?] So that… [why does the user want to do this?] If it’s helpful, you can add: As a… [which type of user has this need?] When… [what triggers the user’s need?] Because… [is the user constrained by any circumstances?]"
- "Good user needs should: sound like something a real user might say; be based on evidence from user research, not assumptions; focus on the user’s problem rather than possible solutions (for example, needing a reminder rather than needing an email or letter)"
- "Treat any opinions or suggestions that do not come from users as assumptions that have to be proven by doing research."
- "You also have to consider the needs of people who provide the service or support other users (for example, caseworkers, call centre agents, inspectors, lawyers and charity workers)."
- "User needs tend to be high-level, broad in scope and stable over time. … User stories are normally written in a more constrained format than user needs and include additional information like acceptance criteria, level of complexity and dependencies."
- "When writing a user story, you should keep track of the user needs it relates to. This traceability allows you to track related activities and determine how well you’re meeting a particular user need."

**Use as:** evidence for the Users and needs area. Anything that does not come from users is an `assumption`. Use the **When** (trigger) and **Because** (constraint) lines to find unhappy paths. Include the people who provide the service, such as caseworkers.

### 2.2 Agile tools and techniques

https://www.gov.uk/service-manual/agile-delivery/agile-tools-techniques

- "User stories are a way for your team to briefly record the things you need to do to build the service. You can use them to prompt discussions about features when you’re ready to start work on them."
- "Your team will have a product backlog where you’ll store the user stories you have not started work on yet in order of priority."
- "At a sprint planning meeting, the team decides what to work on next and how they’ll do it."
- "[The standup is used] to discuss what you’re working on and whether there are any problems or dependencies you need to resolve"

**Use as:** framing. A story prompts a conversation; the pack gives that conversation something to point at.

### 2.3 Quality assurance

https://www.gov.uk/service-manual/technology/quality-assurance-testing-your-service-regularly

- "You should test the usability of your service as well as the technical parts."
- "You should make sure all members of your team know how to: set goals for quality and measure your service’s performance against them; identify problems or risks with any aspect of your service; take action to fix any issues and improve quality"
- "You will not know how good your product is until you test it in simulations of both normal and unusual conditions (for example, when your service has lots of visitors or is attacked)."
- "From discovery, you should think about the quality of your service."
- Types to consider: "capacity and performance testing", "vulnerability and penetration testing", "exploratory testing", "accessibility testing", "functional testing".

**Use as:** the Operations area and the unhappy paths. Ask about normal and unusual conditions, such as high load or attack.

### 2.4 Making your service accessible

https://www.gov.uk/service-manual/helping-people-to-use-your-service/making-your-service-accessible-an-introduction

- "Before you design or build anything, you need to think about how users might access and use your service."
- "meet level AA of the Web Content Accessibility Guidelines (WCAG) 2.2 as a minimum"
- "work on the most commonly used assistive technologies - including screen magnifiers, screen readers and speech recognition tools"
- "Accessibility is not the responsibility of one person. Everyone on your team is responsible for making your service accessible."
- "Someone’s ability to use a service could be affected by their: location …; health …; equipment …"
- "Running a combination of manual and automated tests each time you develop a new feature means you can sort out issues that could be costly to fix later."

**Use as:** the Accessibility area. Without an accessibility review, list the riskiest interactions as questions. Include situational impairments (location, health, equipment).

## 3. Three amigos (not GDS)

### 3.1 George Dinwiddie

https://blog.gdinwiddie.com/2009/06/17/if-you-dont-automate-acceptance-tests/
- "So, a Product Owner, a Developer, and a Tester walk into a bar sit down to talk about something that the system under development should do. The Product Owner describes the user story. The Developer and Tester ask questions (and make suggestions) until they think they can answer the basic question, “How will I know that this story has been accomplished?”"
- "No matter how or when it’s done, these three amigos (to borrow a term from my friends at Nationwide) must agree on this basic criteria or things will go wrong."
- "Turning this agreement into an automated acceptance test (or three) gives it a precision that often tests the agreement and uncovers fuzziness or conflicting definitions in the words we use."

Attribution: Dinwiddie popularised the term and Agile Alliance credits him, but he says he borrowed it from colleagues at Nationwide. Write "popularised by George Dinwiddie", not "coined by".

**Use as:** the question each item ends on: how will we know it has been done?

### 3.2 Agile Alliance

https://www.agilealliance.org/glossary/three-amigos/
- "Business – What problem are we trying to solve? / Development – How might we build a solution to solve that problem? / Testing – What about this, what could possibly happen?"
- "People holding these different perspectives should collaborate to define what to do, and agree on how they know when it is done correctly. The end result … results in a clearer description of an increment of work often in the form of examples"
- Also known as "Story Kick-Off huddles or the Triad"
- Common pitfalls: "Limiting three amigo discussions to only three people." · "Expanding the three amigos discussion to the team. The intent of this practice is to include each necessary perspective in as small a group as possible." · "Three amigo discussions become regularly scheduled meetings and are treated as another ceremony … instead of as a handy guide of what perspectives should be included"

**Use as:** route questions by perspective. Add design, content, data or policy when the work needs them, but keep the group small.

### 3.3 Cucumber

- https://cucumber.io/docs/bdd/ : "First, take a small upcoming change to the system -- a User Story -- and talk about concrete examples of the new functionality to explore, discover and agree on the details of what's expected to be done." · "We call these practices Discovery, Formulation, and Automation." · "The scrutiny of a discovery session often reveals low-priority functionality that can be deferred from the scope of a user story" · "If you're new to BDD, discovery is the right place to start."
- https://cucumber.io/docs/bdd/discovery-workshop/ : "As late as possible before development on a new User Story begins, in order to prevent details from being lost." · "A good rule-of-thumb is 3-6 people, but at a bare minimum your Three Amigos should be present" · "about 25-30 minutes per story. If you need any more time than this, it's likely the story is far too large and should be broken down, or some of the specifics are missing." · Names three models: Example Mapping, OOPSI Mapping, Feature Mapping.
- https://cucumber.io/docs/bdd/who-does-what/ : "As the tester comes up with edge cases, the product owner is responsible for deciding what is within scope." · Tester: "How will the application break? What user stories have we not accounted for within these Features?" · Developer: "What are some of the roadblocks or requirements behind the scenes?" · "there is no reason to limit these meetings to three people—or to hold only one such meeting at the beginning of the project." · "If you can’t describe your scenario in a single sentence (and not a run-on sentence), then it’s probably trying to cover too much"
- https://cucumber.io/docs/bdd/examples/ : "Good BDD examples are concrete rather than abstract. They mention names of people and places, exact dates and amounts, and anything that is relevant to the problem domain of the software. Good examples don't mention technical details."

**Use as:** the 25-minute time-box, holding the session just before the work starts, and that the business perspective decides whether an edge case is in scope.

## 4. Example mapping (not GDS)

https://cucumber.io/blog/bdd/example-mapping-introduction/
- "Before you pull a user story into development, it’s crucial to have a conversation to clarify and confirm the acceptance criteria. Some people do this during their backlog refinement or planning poker sessions. Other teams have a specific three amigos meeting, specification workshop or discovery workshop."
- Cards: "story under discussion on a yellow card" · "acceptance criteria, or rules that we already know, on a blue card" · "examples … on a green card and place them under the relevant rule" · "questions that nobody in the room can answer … on a red card"
- Reading the map: "A table covered in red (question) cards tells us that we still have a lot to learn about this story. A table covered in blue (rule) cards tells us that this story is big and complicated. Perhaps we can slice it? … A rule with many examples might be over-complex."
- "A small group of amigos should be able to map out a well-understood, well-sized story in about 25 minutes." · "we use a quick thumb-vote after 25 minutes to determine whether we think the story is ready to pull into development. Even if there are some questions remaining, you might think they’re minor enough that you can resolve them as you go. Let the group decide."
- "just try to capture a list of rough examples, using the friends episode naming convention … The one where the customer forgot his receipt" · "When the outcome (Then) is unclear, you don’t have an example, you have a question."
- "Instead of letting everyone share their opinion about what they think the outcome should be, simply capture the question and move on."
- "my preference is for the product person to spend their time and energy in the example mapping session, and leave the actual writing of Gherkin to their other two amigos."
- "You’ll find that rules make natural fault lines for slicing your story."

**Use as:** the pack's shape: rules, then questions. An outcome nobody knows is a question, not a rule. The readiness signals: many questions means still learning; many rules means split; one rule with many examples means split the rule.

## 5. Varying the givens (not GDS)

Dan North, "What's in a story?": https://dannorth.net/whats-in-a-story/

**Use as:** the unhappy-path list in SKILL.md step 2. Keep the event the same and vary what is true before it. *(Paraphrase, not a quote.)*

## 6. Definition of ready (not GDS)

https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready
- "You can think of a definition of ready as a big, burly bouncer standing at the door of the iteration."
- "If these rules include saying that something must be 100 percent finished before a story can be brought into an iteration, the definition of ready becomes a huge step towards a sequential, stage-gate approach. This will prevent the team from being agile."
- "for most development teams, I do not recommend using a definition of ready. It’s often unnecessary process overhead."
- "Avoid including rules that require something be 100 percent done before a story is allowed into the iteration—with the possible exception of dependencies on certain teams or vendors." · "Favor guidelines rather than rules on your Definition of Ready"
- Rewrite example: "If the story involves significant new screens, rough mock ups of the new screens have been started and are just far enough along that the team can resolve remaining open issues during the iteration."

**Use as:** readiness is a judgement, not a gate. Only an unanswered dependency on another team or supplier should block.

## 7. Questions by perspective

Each question is tied to its source. A question marked **(synthesis)** is ours.

Each question is tied to its source. Where a question is my own extrapolation it is marked **(synthesis)**.

**Product and business**
- What problem are we trying to solve, and for whom? (Agile Alliance; Point 1)
- Which user need IDs does this meet? What is the evidence, and what is an assumption? (Service Manual, user needs)
- How will we know it worked: which metric moves? (Point 10)
- What is the smallest slice that delivers value, and what can we defer or throw away? (Wynne)
- Which legal or policy rules apply, and who can confirm them? (Point 2)
- Is any decision here one with legal effect, and who makes it? (**synthesis**, from the project's AI-playbook rule; Point 6)

**Design and user**
- Who are all the actors, including caseworkers, admins and support staff? (Service Manual, user needs)
- What triggers the need (When), and what constrains the user (Because)? (Service Manual, user needs)
- What comes before and after in the journey, and what offline parts (letters, emails) does it touch? (Points 2 and 4)
- Can people succeed first time with minimum help? (Point 4)

**Development**
- How might we build a solution? What are the roadblocks or behind-the-scenes requirements? (Agile Alliance; Cucumber who-does-what)
- Which systems, APIs or other teams does it depend on? (Point 2)

**Test and QA**
- What about this, what could possibly happen? How will it break? (Agile Alliance; Cucumber who-does-what)
- For each input: what is valid, what is the default if it is missing, what is invalid, and what is the error message? (Design System, error message)
- What happens under unusual conditions such as high load or attack? (Service Manual, quality assurance)
- How will I know this story has been accomplished? (Dinwiddie)

**Data**
- What data does it read or write, where does it come from, and which subset can the first slice support? (**synthesis**)
- What realistic, concrete example records (names, dates, amounts) illustrate each rule? (Cucumber examples)
- Does the user have to give the same information twice? (Point 2)
- What states can the record be in, and which rules must always hold? (**synthesis**)

**Accessibility**
- Where is the high risk of an accessibility barrier, and what specific criteria prevent it? (Service Manual, accessibility)
- Does it meet WCAG 2.2 AA and work with screen readers, magnifiers and speech recognition? (Service Manual, accessibility)
- What about situational impairments (location, health, equipment), and people who need assisted digital support? (Service Manual, accessibility; Point 5)

**Content**
- What wording does this add or change, and does it follow the GOV.UK style guide online and offline? (Point 4)
- Are error messages defined for every invalid example? (Design System, error message)
- Who owns the wording? (**synthesis**: route to the content designer, never draft in the session)

**Security and privacy**
- What personal or sensitive data is involved, and how is it collected, stored and retained? (Point 9)
- Who is allowed to see or do this, and what happens if someone without permission tries? (Point 9; **synthesis** for permission-state examples)

**Operations and support**
- What monitoring tells us it is failing, and who responds? (Point 14)
- How do we watch outcomes for users and bias, not just technical faults? (Point 14)
- What will support or caseworking teams need to handle queries about it? (Point 3; **synthesis**)

# AI Playbook for the UK Government: summary

<!-- date: 2026-11-05 -->

<!-- description: The rules from GDS's AI Playbook (February 2025) that apply when a design proposes AI or automation: the 10 principles, use cases to avoid, human oversight, transparency and security. -->

Source: [Artificial Intelligence Playbook for the UK Government][pdf], Government Digital Service, February 2025 (118 pages). Page numbers below link to the page in the PDF. It is a summary of the parts of the artificial intelligence (AI) playbook that bear on this prototype, not the full text. Page numbers are PDF page numbers, and a link to a range goes to its first page. Read the PDF for anything not covered here.

## The 10 principles ([p.9][p9])

| # | Principle | What it asks for |
|---|---|---|
| 1 | You know what AI is and what its limitations are | AI lacks reasoning and contextual awareness and is not guaranteed to be accurate. Have a process to test outputs ([p.10][p10]). |
| 2 | You use AI lawfully, ethically and responsibly | Get legal, data protection and equalities advice early. Consider bias in data and deployment. Use AI only when relevant, appropriate and proportionate ([p.10–11][p10]). |
| 3 | You know how to use AI securely | Secure by Design and the Cyber Security Standard apply. Know the AI-specific threats: data poisoning, prompt injection, hallucination ([p.11][p11]). |
| 4 | You have meaningful human control at the right stages | Humans validate any high-risk decision influenced by AI. Users can report issues and prompt a human review ([p.11–12][p11]). |
| 5 | You understand how to manage the full AI life cycle | Plan for set-up, maintenance, monitoring for drift, bias and hallucination, and secure close-down. Use the Service Standard ([p.12][p12]). |
| 6 | You use the right tool for the job | Be open to finding that AI is not the best solution, and that an established technology would do the job ([p.12–13][p12]). |
| 7 | You are open and collaborative | Reuse work across government. Be open with the public about where AI is used, through the Algorithmic Transparency Recording Standard (ATRS). Label any automated response ([p.13][p13]). |
| 8 | You work with commercial colleagues from the start | Hold AI you buy and AI you build to the same standard of responsible use ([p.14][p14]). |
| 9 | You have the skills and expertise needed | Build the technical and ethical skills in the team ([p.14][p14]). |
| 10 | You use these principles alongside your organisation's policies and have the right assurance in place | Follow your own security and data policies. Engage assurance early. Have review and escalation processes ([p.14–15][p14]). |

## Start from the need, not the technology

- AI is "a means to an end – not an objective in itself". Be clear on the goals, the users' needs, and where AI should be avoided entirely ([p.33][p33]).
- Use cases "must be led by business and user needs, pain points and inefficiencies, not what the technology can do". Focus on problems AI alone can solve or where it offers a significant advantage, such as volume, complexity, real-time demand or pattern detection in large data sets ([p.36][p36]).
- Use cases to avoid: fully automated decision making on significant decisions, and using AI on its own in high-risk areas that could harm someone's health, safety, fundamental rights or the environment ([p.37][p37]).
- Ask whether a non-AI solution, or a traditional machine learning model trained for one purpose, would work just as well ([p.96][p96]).

## User research for AI ([p.33–36][p33])

User research should establish:

- whether AI is the right tool at all
- the baseline metrics the change will be measured against
- what level of accuracy users need
- any biases in the existing human process
- whether users can complete their task confidently with the AI's output
- how far users trust the output. Model metrics can look good while service metrics do not. Users may misread a highly accurate output, or ignore it because they do not trust it ([p.34–35][p34])
- whether anyone is excluded
- whether the system is being used in ways nobody intended ([p.35][p35])

## Human oversight and accuracy ([p.73–74][p73])

- The playbook says UK GDPR Article 22 "currently prohibits" decisions "based solely on automated processing" that have legal or similarly significant effects. Services that affect a person's legal status or rights "must only use AI to support decisions that must be made by a human decision maker" ([p.73][p73]).
- Human input must be meaningful. How much is needed depends on the complexity of the output, its potential impact, and the specialist knowledge required ([p.73][p73]).
- Design and document the stages where a human reviews the output, and what other information they weigh before the final decision ([p.73][p73]).
- Treat AI outputs as "a statistically informed guess", not fact. Say so where the output is shown, and give the source of the data and how the inference was generated ([p.73–74][p73]).
- Generative AI responses must not automatically trigger destructive or irreversible actions such as sending emails or changing records. A human must review the action first ([p.96][p96]).

## Transparency, fairness and redress

- Tell people clearly when AI has been used to create content or is used in decisions that affect the public. Record algorithmic tools used in decision making in the ATRS ([p.51][p51]).
- Keep audit trails of data provenance and design decisions. Avoid less explainable methods where explainability is essential ([p.51][p51]).
- Measure outcomes for different groups and give people a way to report unfair decisions or harmful outputs ([p.53][p53]).
- Tell people how to report risk or harm at the point where they meet the AI system. Plan how the service carries on if the AI has to be switched off ([p.57][p57]).

## Data and security

- Use the minimum personal data. Use de-identification such as redaction and pseudonymisation ([p.72][p72]).
- Never enter official information into public AI applications or APIs unless it is already public or cleared for publication ([p.95][p95]).
- Treat all large language model (LLM) generated code as insecure and review it before it reaches production. Check every package dependency: attackers register packages under names that LLMs hallucinate ([p.94][p94], [p.96][p96]).
- Do not send user input straight to an LLM. Filter external links out of LLM responses that people will read ([p.95–96][p95]).

## What this means for this prototype (inferred)

This section is inferred. It is our reading of the playbook, not its own words.

- Registration, packaging data and certificate decisions (grant, refuse, accept, reject, cancel) change a producer's legal position under the packaging extended producer responsibility (pEPR) Regulations. Any automated check, flag or auto-accept exploration should therefore support a caseworker's decision, not make it ([p.73][p73]). Whether Article 22 applies to these decisions is a legal question: check with legal before it goes into requirements.
- Automated flags and suggestions (the `MON` needs in the [regulator user needs log](/docs/caseworking/research/regulator-user-needs)) should show why they fired and what data they used, so a caseworker can check them and override them.
- Label automated output so a caseworker can tell a system judgement from a colleague's ([p.13][p13], [p.51][p51]).
- Prototype data stays synthetic. Don't paste real producer or regulator data into public AI tools while building ([p.95][p95]).

[pdf]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf
[p9]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=9
[p10]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=10
[p11]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=11
[p12]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=12
[p13]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=13
[p14]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=14
[p33]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=33
[p34]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=34
[p35]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=35
[p36]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=36
[p37]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=37
[p51]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=51
[p53]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=53
[p57]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=57
[p72]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=72
[p73]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=73
[p94]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=94
[p95]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=95
[p96]: https://assets.publishing.service.gov.uk/media/67aca2f7e400ae62338324bd/AI_Playbook_for_the_UK_Government__12_02_.pdf#page=96

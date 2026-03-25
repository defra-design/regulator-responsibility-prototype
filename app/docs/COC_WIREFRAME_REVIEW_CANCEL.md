# Flow: Review and cancel a submission

Scenario: **Before 31 January deadline**. A regulator cancels a submitted certificate or statement, notifying the organisation to resubmit.

```mermaid
flowchart LR
    A[Certificate list] --> B[Certificate details]
    B --> C[Cancel form]
    C --> D[Details + cancellation card]
    D -.-> E[Email preview]
    D -.-> F[Resubmission arrives]
```

---

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 1 — Certificate list</div>
<div style="padding: 16px; font-size: 13px;">
Same as the Submitted tab in the <a href="/docs/COC_WIREFRAME_REVIEW_ACCEPT">review and accept flow</a>. The user clicks an organisation name to view the certificate details.
</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 2 — Certificate details (Pending)</div>
<div style="padding: 16px; font-size: 13px;">
Same as the Pending state in the <a href="/docs/COC_WIREFRAME_REVIEW_ACCEPT">review and accept flow</a>. The user clicks <strong>"Cancel submission"</strong> instead of "Accept certificate".
</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 3 — Cancel form</div>
<div style="padding: 16px;">

**Cancel submission for Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">CANCELLATION REASON</div>

<div style="font-size: 13px; margin-bottom: 4px; font-weight: bold;">Why are you cancelling this certificate?</div>

<div style="font-size: 13px; margin-left: 8px;">
&#9675; Data issue<br>
&#9675; Incorrect signer<br>
&#9675; Other
</div>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">NOTE TO ORGANISATION</div>

<div style="font-size: 13px; margin-bottom: 4px; font-weight: bold;">Note to the organisation</div>
<div style="font-size: 12px; color: #666; margin-bottom: 4px;">Explain why the certificate is being cancelled and what the organisation needs to do next.</div>

<div style="border: 1px solid #999; padding: 8px; min-height: 60px; font-size: 13px; color: #999; background: #fafafa;">
Free text, max 1,000 characters
</div>

<div style="margin: 16px 0; font-size: 13px;">
&#9888; <strong>Warning:</strong> Cancelling this submission will send a notification to the organisation explaining the reason.
</div>

<span style="border: 2px solid #333; padding: 4px 12px; font-size: 13px; font-weight: bold; background: #f5f5f5;">Cancel submission</span>
&nbsp;&nbsp;
<span style="font-size: 13px;"><u>Back</u></span>

<div style="background: #f0f0f0; padding: 8px 12px; margin-top: 16px; font-size: 12px; color: #666;">
On submit: status → Cancelled, reason + note stored, actioned by → current user. Redirects to details with cancellation banner.
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 4 — Certificate details (Cancelled)</div>
<div style="padding: 16px;">

<div style="background: #f0f0f0; border: 1px solid #bbb; padding: 8px 12px; margin-bottom: 12px; font-size: 13px;">
<strong>Cancelled:</strong> Submission cancelled. A cancellation email has been sent to Hildon Limited with the reason and your note. <u>View the email</u> <span style="color: #888; font-size: 12px;"> — shown once</span>
</div>

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">CANCELLATION REASON</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Reason</td><td style="padding: 4px 0;">Data issue</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Note to organisation</td><td style="padding: 4px 0;">Missing Q4 data for plastic materials</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Cancelled by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Action date</td><td style="padding: 4px 0;">20 January 2027</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Cancelled]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Actioned by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Action date</td><td style="padding: 4px 0;">20 January 2027</td></tr>
</table>

<div style="font-size: 13px; color: #888; margin-top: 4px;">Rest of summary, declaration, and materials same as Pending state</div>

<div style="margin-top: 12px; font-size: 13px;">
Action buttons: <strong>removed</strong> (no further actions on a cancelled submission)<br>
<u>View the email sent to Hildon Limited</u>
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 5 — Cancellation email preview</div>
<div style="padding: 16px;">

<div style="margin: 8px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">EMAIL HEADER</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 2px 0; width: 80px; color: #555; font-weight: bold;">From</td><td style="padding: 2px 0;">Extended Producer Responsibility for Packaging (pEPR)</td></tr>
<tr><td style="padding: 2px 0; color: #555; font-weight: bold;">To</td><td style="padding: 2px 0;">a.sklut@hildon.co.uk</td></tr>
<tr><td style="padding: 2px 0; color: #555; font-weight: bold;">Subject</td><td style="padding: 2px 0;">Your certificate of compliance submission has been cancelled</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">EMAIL BODY</div>

<div style="font-size: 13px; line-height: 1.6;">
Dear Avi Sklut,<br><br>
Your certificate of compliance for <strong>Hildon Limited</strong> (100382) for the 2026 compliance year has been cancelled by your regulator.<br><br>
<strong>Reason for cancellation:</strong> Data issue<br><br>
<strong>Note from your regulator:</strong> Missing Q4 data for plastic materials<br><br>
<strong>What you need to do:</strong> Review the reason for cancellation and resubmit your certificate of compliance before the deadline of <strong>31 January 2027</strong>.<br><br>
Sign-in link to pEPR service to resubmit<br>
If you have any questions, contact your regulator.
</div>

<div style="font-size: 12px; color: #888; margin-top: 8px;">
Footer: "Sent by GOV.UK Notify on behalf of the Environment Agency"
</div>

</div>
</div>

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 6 — Certificate details (Resubmission)</div>
<div style="padding: 16px;">

When the organisation resubmits after cancellation, the certificate returns to the Submitted tab with additional context.

<div style="color: #666; font-size: 13px;">Certificate of compliance 2026</div>

**Hildon Limited**

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">PREVIOUS CANCELLATION</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Reason</td><td style="padding: 4px 0;">Data issue</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Note to organisation</td><td style="padding: 4px 0;">Missing Q4 data for plastic materials</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Cancelled by</td><td style="padding: 4px 0;">Jane Smith</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Date</td><td style="padding: 4px 0;">20 January 2027</td></tr>
</table>

<div style="margin: 16px 0; font-size: 13px; font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 4px;">SUMMARY (changes from standard Pending)</div>

<table style="width: 100%; font-size: 13px; border-collapse: collapse;">
<tr><td style="padding: 4px 0; width: 180px; color: #555; font-weight: bold;">Task status</td><td style="padding: 4px 0;">[Submitted] [Resubmission]</td></tr>
<tr><td style="padding: 4px 0; color: #555; font-weight: bold;">Submission status</td><td style="padding: 4px 0;">Submitted 28 January 2027 <span style="color: #888; font-size: 12px;">(new date)</span></td></tr>
</table>

<div style="font-size: 13px; color: #888; margin-top: 8px;">Rest of page same as Pending state. Reviewer can check whether the cancelled issue has been resolved.</div>

</div>
</div>

# Post-deadline: Enforcement referrals

Scenario: **After 31 January deadline**. Regulators export the list of organisations that have not submitted their certificate of compliance and share it with the enforcement team.

```mermaid
flowchart LR
    A[Certificate list: Not submitted tab] --> B[Export CSV]
    B --> C[Share with enforcement team]
```

---

<div style="border: 2px solid #333; border-radius: 4px; margin-bottom: 32px; font-family: sans-serif; font-size: 14px;">
<div style="background: #333; color: #fff; padding: 8px 16px; font-weight: bold;">Screen 1 — Certificate list: Not submitted tab (post-deadline)</div>
<div style="padding: 16px;">

<div style="color: #666; font-size: 13px;">Compliance year 2026</div>

**Certificates and statements of compliance**

<div style="background: #f0f0f0; border: 1px solid #bbb; padding: 8px 12px; margin: 12px 0; font-size: 13px;">
The submission deadline of 31 January 2027 has passed.
</div>

<div style="background: #eee; padding: 8px 12px; margin: 12px 0;">
Search: [ organisation name or ID ] &nbsp; [Search]
</div>

<div style="margin: 12px 0; font-size: 13px;">
<span style="color: #666;">Submitted (58)</span> &nbsp;&nbsp;
<span style="border-bottom: 2px solid #333; padding-bottom: 4px; font-weight: bold;">Not submitted (237)</span> &nbsp;&nbsp;
<span style="color: #666;">Completed (47)</span>
</div>

<div style="font-size: 13px; margin-bottom: 8px;">237 organisations have not submitted. &nbsp; <span style="border: 2px solid #333; padding: 2px 8px; font-weight: bold;">Export list (CSV)</span></div>

<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
<tr style="border-bottom: 2px solid #333; text-align: left;">
<th style="padding: 6px 8px;">Organisation</th>
<th style="padding: 6px 8px;">Type</th>
<th style="padding: 6px 8px;">Status</th>
<th style="padding: 6px 8px;">Obligations met</th>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>Green Waste Solutions</u><br><span style="color: #888; font-size: 12px;">400291</span></td>
<td style="padding: 6px 8px;">Direct producer</td>
<td style="padding: 6px 8px;">[Late]</td>
<td style="padding: 6px 8px;">[0%]</td>
</tr>
<tr style="border-bottom: 1px solid #ccc;">
<td style="padding: 6px 8px;"><u>BritPack Holdings</u><br><span style="color: #888; font-size: 12px;">400558</span></td>
<td style="padding: 6px 8px;">Compliance scheme</td>
<td style="padding: 6px 8px;">[Late]</td>
<td style="padding: 6px 8px;">[42%]</td>
</tr>
<tr><td colspan="4" style="padding: 6px 8px; color: #888; font-size: 12px;">Sorted by obligations met %, lowest first</td></tr>
</table>

</div>
</div>

---

## What happens with the export

The regulator exports the "Not submitted" list as a CSV and shares it with the enforcement team. The CSV contains:

| Column | Description |
|---|---|
| Organisation name | Legal name of the organisation |
| Organisation ID | pEPR organisation identifier |
| Type | Direct producer or Compliance scheme |
| Company number | Companies House number |
| Approved person | Name and role |
| Contact email | Approved person email |
| Contact phone | Approved person phone |
| Obligation status | Met or Not met |
| Obligations met (%) | Percentage of obligations met |

The enforcement team uses this data to prioritise and initiate enforcement action outside this tool. The CoC review tool is not involved in the enforcement process itself.

# Google Ads and GA4 conversion tracking

## Google Ads contact enquiries

The root layout loads the existing Google tag `GTM-WW359GXF` on every page.
Its published configuration includes the Google Ads destination
`AW-18607012445`. Keep this single loader; do not install another Google tag
or a second conversion trigger for the same contact enquiry.

On `/contact`, `ContactPageContent` calls `trackContactConversion` only after
Web3Forms returns both a successful HTTP response and `success: true`. It sends:

```js
gtag("event", "conversion", {
  send_to: "AW-18607012445/D3orCPaztsMdEN30wahF",
  transaction_id: submissionId,
});
```

Each form submission gets an opaque UUID, also included as `submission_id` in
the Web3Forms enquiry. The same ID goes to Google Ads for deduplication; it does
not contain the visitor's name, phone number, or message. Duplicate invocations
with that ID are suppressed for the current document. The form also prevents
overlapping submissions. A new message gets a new ID. No conversion is emitted
on a page visit, failed submission, phone/WhatsApp click, or another form.

This Ads event works without `NEXT_PUBLIC_GA_ID`. When GA4 is configured, the
existing `generate_lead` event is sent separately to that GA4 property. A missing
or failing analytics tag does not change a successful enquiry into a form error.
No purchase amount or customer-status claim is sent by this contact conversion.

The supplied Ads action is currently named **Purchase**. Since this label now
measures contact enquiries, rename it to **Contact enquiry** and change its
category to the appropriate lead category in Google Ads. Actual app payments
remain separate from this website event.

After deployment, use Google Tag Assistant on `/contact` to confirm the tag and
Ads destination are present. A page visit should not emit this conversion label.
For an authorized test enquiry, confirm one conversion with a nonempty UUID
matching the enquiry's `submission_id`. Automated tests mock Web3Forms and the
Google tag; they never send a live enquiry or conversion.

References: [Google tag setup](https://developers.google.com/tag-platform/gtagjs),
[Google Ads conversion tracking](https://support.google.com/google-ads/answer/7548399),
and [transaction ID deduplication](https://support.google.com/google-ads/answer/6386790).

## Campaign links (required)

Every link published outside the website must include a lowercase, consistent
`utm_source`, `utm_medium`, and `utm_campaign`. The admin panel includes a
copy-ready builder at **Marketing Links**. For the `anm-gnm-2027-admission` campaign:

| Channel   | URL parameters                                                                 |
| --------- | ------------------------------------------------------------------------------ |
| Instagram | `utm_source=instagram&utm_medium=social&utm_campaign=anm-gnm-2027-admission`   |
| Facebook  | `utm_source=facebook&utm_medium=social&utm_campaign=anm-gnm-2027-admission`    |
| WhatsApp  | `utm_source=whatsapp&utm_medium=messaging&utm_campaign=anm-gnm-2027-admission` |
| YouTube   | `utm_source=youtube&utm_medium=social&utm_campaign=anm-gnm-2027-admission`     |

Use `utm_content` to distinguish placements within a channel, such as `bio`,
`reel-01`, or `video-description`. Do not put UTMs on internal website links:
that would replace the visitor's real acquisition source.

The site retains the latest tagged visit for 90 days and does not overwrite it
with later direct visits. Admission and contact submissions include the UTM
fields in Web3Forms, and GA4 custom funnel events include the same values. A
lead with `attribution_status=direct_or_untagged` arrived without usable tags.

The website emits these funnel events when `NEXT_PUBLIC_GA_ID` is configured:

| Event                | Trigger                                                             |
| -------------------- | ------------------------------------------------------------------- |
| `whatsapp_click`     | A visitor opens a WhatsApp chat or channel link                     |
| `phone_click`        | A visitor taps a `tel:` link                                        |
| `enroll_click`       | A visitor clicks an internal link to `/admission`                   |
| `app_download_click` | A visitor opens a real Google Play or Apple App Store listing       |
| `generate_lead`      | An admission, contact or NORCET enrolment enquiry form is accepted successfully |
| `begin_checkout`     | A visitor starts a product order through WhatsApp                   |
| `purchase`           | Available through `trackPurchase`; call only after verified payment |

## GA4 setup required after deployment

Receiving an event does not automatically make every event a GA4 Key Event. In
Google Analytics, first verify the events in Realtime/DebugView. Then open
**Admin → Data display → Key events** and add the exact event names. They can be
registered before the first event arrives.

Use `generate_lead` and `purchase` as primary Key Events. If calls and WhatsApp
chats are treated as leads operationally, also mark `phone_click` and
`whatsapp_click`. Keep `enroll_click`, `app_download_click`, and `begin_checkout`
as funnel steps unless the business intentionally wants those intent signals in
its headline Key Event total.

Checkout and payment for course admission happen inside the medhaup app, outside
this website. The app must use the same GA4/Firebase property and emit
`begin_checkout` when its checkout starts and `purchase` only after payment is
confirmed. A purchase should include a unique `transaction_id`, `currency`,
`value`, and `items` so revenue is deduplicated and reported correctly.

NORCET enrolment enquiry submissions on `/norcet` send `generate_lead` with
`lead_type=norcet_enrolment`, `course=norcet` and the selected `qualification`.
Tag NORCET campaign links with `utm_campaign=norcet-enrolment` so enrolment enquiry
leads can be separated from ANM/GNM admission leads in Explorations.

To analyze the custom parameters (`placement`, `lead_type`, `app_store`,
`checkout_type`, `utm_source`, `utm_medium`, `utm_campaign`, and `utm_content`)
in standard GA4 reports, register them as event-scoped custom dimensions in the
GA4 property. Build an Exploration with `utm_source` or `utm_campaign` as the
dimension and `generate_lead` as the event to compare admission enquiries.

UTMs measure web leads and preserve the source in callback emails. Confirmed
in-app admissions still require the app/payment flow to emit `purchase` into the
same GA4/Firebase property; a website cannot infer a completed in-app payment.
